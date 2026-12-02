// Uçtan uca API testleri (Node.js'in yerleşik test aracı ile).
// Çalıştırma: npm test
// Her çalıştırmada geçici bir SQLite dosyası kullanılır; gerçek veriye dokunmaz.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Göreli yol kullanılır (Windows'ta da sorunsuz çalışsın diye); test sonunda silinir.
const dbFile = `./data/randevu-test-${process.pid}-${Date.now()}.db`;
process.env.DATABASE_URL = `file:${dbFile}`;
process.env.JWT_SECRET = 'test-secret';
process.env.LOG_TO_FILE = 'false';
process.env.LOG_QUIET = 'true';
process.env.SEED_LANG = 'tr';
process.env.AUTO_CONFIRM = 'false';

const { initSchema } = await import('../src/db/schema.js');
const { seedIfEmpty } = await import('../src/db/seed.js');
const { createApp } = await import('../src/app.js');
const { db } = await import('../src/db/client.js');
const { addDays, dayOfWeek, nowInTz, toMinutes } = await import('../src/utils/time.js');
const { PROFILES, resolveProfile } = await import('../src/db/profiles.js');

let server;
let base;
let adminToken;
let customerToken;
let serviceId;
let appointmentId;

// Pazartesi-Cuma arasında, en az 2 gün sonrası bir tarih
function nextWeekday() {
  let date = addDays(nowInTz('Europe/Istanbul').date, 2);
  while ([0, 6].includes(dayOfWeek(date))) date = addDays(date, 1);
  return date;
}
const bookingDate = nextWeekday();

async function api(method, url, { token, body } = {}) {
  const res = await fetch(`${base}${url}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

before(async () => {
  await initSchema();
  await seedIfEmpty();
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server?.close();
  db.close();
  fs.rmSync(dbFile, { force: true });
});

describe('Sistem', () => {
  test('GET /health çalışıyor', async () => {
    const res = await api('GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  test('GET /config varsayılan dili döner', async () => {
    const res = await api('GET', '/config');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.defaultLang, 'tr');
  });

  test('bilinmeyen endpoint 404 döner', async () => {
    const res = await api('GET', '/yok-boyle-bir-sey');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });

  test('bozuk JSON 400 döner', async () => {
    const res = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ bozuk',
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error.code, 'INVALID_JSON');
  });
});

describe('Kimlik doğrulama', () => {
  test('yönetici giriş yapabilir', async () => {
    const res = await api('POST', '/auth/login', { body: { email: 'admin@demo.com', password: 'admin123' } });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.role, 'admin');
    adminToken = res.body.data.token;
  });

  test('yanlış şifre 401 döner', async () => {
    const res = await api('POST', '/auth/login', { body: { email: 'admin@demo.com', password: 'yanlis' } });
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
  });

  test('yeni müşteri kayıt olabilir', async () => {
    const res = await api('POST', '/auth/register', {
      body: { name: 'Test Müşteri', email: 'Test@Ornek.com', phone: '0500 000 00 00', password: 'gizli123' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.email, 'test@ornek.com');
    assert.equal(res.body.data.user.role, 'customer');
    customerToken = res.body.data.token;
  });

  test('aynı e-posta ile ikinci kayıt 409 döner', async () => {
    const res = await api('POST', '/auth/register', {
      body: { name: 'Başka', email: 'test@ornek.com', password: 'gizli123' },
    });
    assert.equal(res.status, 409);
  });

  test('eksik alanlar 400 ve alan bazlı hata döner', async () => {
    const res = await api('POST', '/auth/register', { body: { email: 'gecersiz' } });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    const fields = res.body.error.details.map((d) => d.field);
    assert.ok(fields.includes('name') && fields.includes('email') && fields.includes('password'));
  });

  test('GET /auth/me token olmadan 401 döner', async () => {
    const res = await api('GET', '/auth/me');
    assert.equal(res.status, 401);
  });
});

describe('Hizmetler (CRUD)', () => {
  test('herkes aktif hizmetleri listeleyebilir', async () => {
    const res = await api('GET', '/services');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.length >= 5);
  });

  test('yönetici hizmet ekler', async () => {
    const res = await api('POST', '/services', {
      token: adminToken,
      body: { name: 'Test Hizmeti', description: 'Deneme', durationMin: 45, price: 400 },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.durationMin, 45);
    serviceId = res.body.data.id;
  });

  test('müşteri hizmet ekleyemez (403)', async () => {
    const res = await api('POST', '/services', {
      token: customerToken,
      body: { name: 'Yetkisiz', durationMin: 30 },
    });
    assert.equal(res.status, 403);
  });

  test('yönetici hizmeti kısmen günceller', async () => {
    const res = await api('PATCH', `/services/${serviceId}`, { token: adminToken, body: { price: 450 } });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.price, 450);
    assert.equal(res.body.data.name, 'Test Hizmeti');
  });
});

describe('Boş saatler', () => {
  test('seçilen gün için saatler döner', async () => {
    const res = await api('GET', `/availability?serviceId=${serviceId}&date=${bookingDate}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.isOpen, true);
    assert.ok(res.body.data.slots.some((s) => s.time === '15:00' && s.available));
  });

  test('gün özeti döner', async () => {
    const res = await api('GET', `/availability/days?serviceId=${serviceId}&days=7`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.days.length, 7);
  });
});

describe('Randevular (CRUD + kurallar)', () => {
  test('müşteri randevu oluşturur (beklemede)', async () => {
    const res = await api('POST', '/appointments', {
      token: customerToken,
      body: { serviceId, date: bookingDate, startTime: '15:00', note: 'İlk randevu' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, 'pending');
    assert.equal(res.body.data.endTime, '15:45');
    assert.equal(res.body.data.price, 450);
    appointmentId = res.body.data.id;
  });

  test('çakışan saate ikinci randevu 409 döner', async () => {
    const res = await api('POST', '/appointments', {
      token: adminToken,
      body: { serviceId, date: bookingDate, startTime: '15:30', customerName: 'Çakışan Kişi' },
    });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'SLOT_TAKEN');
  });

  test('çalışma saati dışı 400 döner', async () => {
    const res = await api('POST', '/appointments', {
      token: customerToken,
      body: { serviceId, date: bookingDate, startTime: '18:45' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'OUTSIDE_HOURS');
  });

  test('geçmiş tarih 400 döner', async () => {
    const res = await api('POST', '/appointments', {
      token: customerToken,
      body: { serviceId, date: '2020-01-06', startTime: '10:00' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'PAST_TIME');
  });

  test('randevu detayı görüntülenir', async () => {
    const res = await api('GET', `/appointments/${appointmentId}`, { token: customerToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.service.name, 'Test Hizmeti');
  });

  test('müşteri yalnızca kendi randevularını görür', async () => {
    const res = await api('GET', '/appointments', { token: customerToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.pagination.total, 1);
  });

  test('yönetici filtreleme ve sayfalama yapar', async () => {
    const res = await api('GET', '/appointments?status=pending&limit=2&page=1&sort=date', { token: adminToken });
    assert.equal(res.status, 200);
    assert.ok(res.body.data.every((a) => a.status === 'pending'));
    assert.ok(res.body.data.length <= 2);
    assert.ok(res.body.pagination.total >= 3);
  });

  test('anahtar kelime ile arama', async () => {
    const res = await api('GET', '/appointments/search?keyword=Test%20M', { token: adminToken });
    assert.equal(res.status, 200);
    assert.ok(res.body.data.some((a) => a.id === appointmentId));
  });

  test('müşteri saati değiştiremez (403)', async () => {
    const res = await api('PATCH', `/appointments/${appointmentId}`, {
      token: customerToken,
      body: { startTime: '16:00' },
    });
    assert.equal(res.status, 403);
  });

  test('yönetici randevuyu onaylar ve saatini taşır', async () => {
    const res = await api('PATCH', `/appointments/${appointmentId}`, {
      token: adminToken,
      body: { status: 'confirmed', startTime: '16:00' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'confirmed');
    assert.equal(res.body.data.endTime, '16:45');
  });

  test('müşteri randevusunu iptal eder', async () => {
    const res = await api('PATCH', `/appointments/${appointmentId}`, {
      token: customerToken,
      body: { status: 'cancelled' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'cancelled');
  });

  test('iptal edilen saat tekrar boşalır', async () => {
    const res = await api('GET', `/availability?serviceId=${serviceId}&date=${bookingDate}`);
    assert.ok(res.body.data.slots.find((s) => s.time === '16:00').available);
  });

  test('müşteri randevu silemez (403)', async () => {
    const res = await api('DELETE', `/appointments/${appointmentId}`, { token: customerToken });
    assert.equal(res.status, 403);
  });

  test('randevusu olan hizmet silinemez (409)', async () => {
    const res = await api('DELETE', `/services/${serviceId}`, { token: adminToken });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'SERVICE_IN_USE');
  });

  test('yönetici randevuyu siler', async () => {
    const res = await api('DELETE', `/appointments/${appointmentId}`, { token: adminToken });
    assert.equal(res.status, 200);
    const check = await api('GET', `/appointments/${appointmentId}`, { token: adminToken });
    assert.equal(check.status, 404);
  });

  test('randevusu kalmayan hizmet silinir', async () => {
    const res = await api('DELETE', `/services/${serviceId}`, { token: adminToken });
    assert.equal(res.status, 200);
  });
});

describe('Çalışma saatleri ve raporlar', () => {
  test('yönetici çalışma saatlerini günceller', async () => {
    const res = await api('PUT', '/business-hours', {
      token: adminToken,
      body: { hours: [{ dayOfWeek: 0, isOpen: true, openTime: '11:00', closeTime: '15:00' }] },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.find((h) => h.dayOfWeek === 0).isOpen, true);
  });

  test('kapanış açılıştan önceyse 400 döner', async () => {
    const res = await api('PUT', '/business-hours', {
      token: adminToken,
      body: { hours: [{ dayOfWeek: 1, isOpen: true, openTime: '18:00', closeTime: '09:00' }] },
    });
    assert.equal(res.status, 400);
  });

  test('özet raporu döner', async () => {
    const res = await api('GET', '/reports/summary', { token: adminToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.next7Days.length, 7);
    assert.ok(res.body.data.totals.all > 0);
  });

  test('müşteri raporlara erişemez (403)', async () => {
    const res = await api('GET', '/reports/summary', { token: customerToken });
    assert.equal(res.status, 403);
  });
});

describe('Örnek veri profilleri', () => {
  test('takma adlar doğru profile gider', () => {
    assert.equal(resolveProfile('dental'), 'dis');
    assert.equal(resolveProfile('GYM'), 'spor');
    assert.equal(resolveProfile('physio'), 'fizyo');
    assert.equal(resolveProfile('dietitian'), 'diyetisyen');
    assert.equal(resolveProfile('bilinmeyen'), 'kuafor');
  });

  for (const [name, profile] of Object.entries(PROFILES)) {
    test(`${name}: örnek randevular çalışma saatlerine uyuyor ve çakışmıyor`, () => {
      assert.equal(profile.tr.services.length, profile.en.services.length);
      const openDays = profile.hours.filter((h) => h.open);
      const activeByDay = {};
      for (const [, serviceIndex, day, start, status] of profile.samples) {
        for (const lang of ['tr', 'en']) {
          const duration = profile[lang].services[serviceIndex][2];
          for (const h of openDays) {
            assert.ok(toMinutes(start) >= toMinutes(h.from), `${name} ${start} açılıştan önce`);
            assert.ok(toMinutes(start) + duration <= toMinutes(h.to), `${name} ${start} kapanıştan sonra`);
          }
        }
        if (['pending', 'confirmed'].includes(status)) {
          const duration = profile.tr.services[serviceIndex][2];
          (activeByDay[day] ||= []).push([toMinutes(start), toMinutes(start) + duration]);
        }
      }
      for (const list of Object.values(activeByDay)) {
        list.sort((a, b) => a[0] - b[0]);
        for (let i = 1; i < list.length; i += 1) assert.ok(list[i][0] >= list[i - 1][1], `${name} çakışma`);
      }
    });
  }
});
