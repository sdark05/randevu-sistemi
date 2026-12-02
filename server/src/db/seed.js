import { config } from '../config.js';
import { hashPassword } from '../utils/password.js';
import { addDays, dayOfWeek, fromMinutes, nowInTz, toMinutes } from '../utils/time.js';
import { db, queryOne, run } from './client.js';
import { PROFILES } from './profiles.js';

// İlk çalıştırmada örnek veriler eklenir: çalışma saatleri, hizmetler,
// yönetici + demo müşteri ve birkaç örnek randevu.
// Hangi işletme türünün yükleneceğini SEED_PROFILE belirler (bkz. profiles.js).

const PEOPLE = {
  tr: {
    demo: { name: 'Ayşe Yılmaz', phone: '0532 111 22 33' },
    walkIns: [
      { name: 'Mehmet Kaya', phone: '0533 444 55 66' },
      { name: 'Can Demir', phone: '0542 777 88 99' },
      { name: 'Zeynep Arslan', phone: '0555 123 45 67' },
      { name: 'Emre Şahin', phone: '0505 987 65 43' },
    ],
  },
  en: {
    demo: { name: 'Jane Cooper', phone: '+1 555 010 2030' },
    walkIns: [
      { name: 'Michael Brown', phone: '+1 555 010 4455' },
      { name: 'Daniel Lee', phone: '+1 555 010 7788' },
      { name: 'Sophia Garcia', phone: '+1 555 010 1234' },
      { name: 'Liam Wilson', phone: '+1 555 010 9876' },
    ],
  },
};

/** Başlangıç tarihinden itibaren (step yönünde) açık olan n'inci günü bulur. */
function openDay(hours, fromDate, step, nth) {
  let date = fromDate;
  let found = 0;
  for (let i = 0; i < 30; i += 1) {
    date = addDays(date, step);
    if (hours[dayOfWeek(date)].open) {
      found += 1;
      if (found === nth) return date;
    }
  }
  return date;
}

export async function ensureAdmin() {
  const existing = await queryOne('SELECT id FROM users WHERE email = ?', [config.admin.email]);
  if (existing) return existing.id;
  const { lastId } = await run(
    `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')`,
    [config.admin.name, config.admin.email, await hashPassword(config.admin.password)]
  );
  console.log(`[seed] Yönetici hesabı oluşturuldu: ${config.admin.email}`);
  return lastId;
}

export async function seedIfEmpty() {
  const { count } = await queryOne('SELECT COUNT(*) AS count FROM users');
  await ensureAdmin();
  if (count > 0) return false;

  const profile = PROFILES[config.seedProfile];
  const data = profile[config.seedLang];
  const people = PEOPLE[config.seedLang];
  const hours = Object.fromEntries(profile.hours.map((h) => [h.day, h]));

  await db.batch(
    profile.hours.map((h) => ({
      sql: 'INSERT OR IGNORE INTO business_hours (day_of_week, is_open, open_time, close_time) VALUES (?, ?, ?, ?)',
      args: [h.day, h.open ? 1 : 0, h.from, h.to],
    })),
    'write'
  );

  const services = [];
  for (const [name, description, duration, price] of data.services) {
    const { lastId } = await run(
      'INSERT INTO services (name, description, duration_min, price) VALUES (?, ?, ?, ?)',
      [name, description, duration, price]
    );
    services.push({ id: lastId, duration, price });
  }

  const { lastId: demoId } = await run(
    `INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'customer')`,
    [people.demo.name, config.demoCustomer.email, people.demo.phone, await hashPassword(config.demoCustomer.password)]
  );

  const today = nowInTz(config.timezone).date;
  const days = {
    past2: openDay(hours, today, -1, 2),
    past1: openDay(hours, today, -1, 1),
    next1: openDay(hours, today, 1, 1),
    next2: openDay(hours, today, 1, 2),
    next3: openDay(hours, today, 1, 4),
  };
  const customers = {
    demo: { userId: demoId, ...people.demo, email: config.demoCustomer.email },
    ...Object.fromEntries(people.walkIns.map((w, i) => [`w${i + 1}`, { userId: null, email: null, ...w }])),
  };

  for (const [customerKey, serviceIndex, dayKey, start, status, noteKey] of profile.samples) {
    const customer = customers[customerKey];
    const service = services[serviceIndex];
    await run(
      `INSERT INTO appointments
        (user_id, service_id, customer_name, customer_phone, customer_email,
         date, start_time, end_time, price, status, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customer.userId,
        service.id,
        customer.name,
        customer.phone,
        customer.email,
        days[dayKey],
        start,
        fromMinutes(toMinutes(start) + service.duration),
        service.price,
        status,
        noteKey ? data.notes[noteKey] : null,
      ]
    );
  }

  console.log(`[seed] Örnek veriler eklendi (profil: ${config.seedProfile}, dil: ${config.seedLang}).`);
  return true;
}
