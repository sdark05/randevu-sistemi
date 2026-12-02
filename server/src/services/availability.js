import { config } from '../config.js';
import { db, queryAll } from '../db/client.js';
import { badRequest, conflict } from '../utils/httpError.js';
import { addDays, dayOfWeek, fromMinutes, isPast, nowInTz, toMinutes } from '../utils/time.js';

// Randevu kurallarının (çalışma saatleri, çakışma, geçmiş tarih) tek merkezi.

/** Saati dolu sayılan durumlar */
export const ACTIVE_STATUSES = ['pending', 'confirmed'];
export const isActiveStatus = (status) => ACTIVE_STATUSES.includes(status);

/** { 0: { isOpen, openTime, closeTime, openMin, closeMin }, 1: ... } */
export async function getHoursMap(exec = db) {
  const rows = await queryAll(
    'SELECT day_of_week, is_open, open_time, close_time FROM business_hours',
    [],
    exec
  );
  const map = {};
  for (const row of rows) {
    map[row.day_of_week] = {
      isOpen: Boolean(row.is_open),
      openTime: row.open_time,
      closeTime: row.close_time,
      openMin: toMinutes(row.open_time),
      closeMin: toMinutes(row.close_time),
    };
  }
  return map;
}

/** İki tarih arasındaki aktif (dolu) randevular, tarih bazında gruplanmış. */
export async function getBusyByDate(fromDate, toDate, { excludeId = 0, exec = db } = {}) {
  const rows = await queryAll(
    `SELECT id, date, start_time, end_time FROM appointments
     WHERE date BETWEEN ? AND ? AND status IN ('pending', 'confirmed') AND id != ?`,
    [fromDate, toDate, excludeId],
    exec
  );
  const byDate = {};
  for (const row of rows) {
    (byDate[row.date] ||= []).push({
      id: row.id,
      start: toMinutes(row.start_time),
      end: toMinutes(row.end_time),
    });
  }
  return byDate;
}

/** Bir gün için seçilebilir saatleri hesaplar (saf fonksiyon, veritabanına gitmez). */
export function buildSlots({ date, hours, durationMin, busy = [], now, stepMin = config.slotStepMin }) {
  if (!hours?.isOpen) return [];
  const slots = [];
  for (let start = hours.openMin; start + durationMin <= hours.closeMin; start += stepMin) {
    const end = start + durationMin;
    const time = fromMinutes(start);
    if (isPast(date, time, now)) continue; // Geçmiş saatler listelenmez
    const taken = busy.some((b) => start < b.end && end > b.start);
    slots.push({ time, endTime: fromMinutes(end), available: !taken });
  }
  return slots;
}

export async function getDaySlots({ date, durationMin, excludeId = 0 }) {
  const now = nowInTz(config.timezone);
  const [hoursMap, busyByDate] = await Promise.all([
    getHoursMap(),
    getBusyByDate(date, date, { excludeId }),
  ]);
  const hours = hoursMap[dayOfWeek(date)];
  return {
    date,
    isOpen: Boolean(hours?.isOpen),
    openTime: hours?.isOpen ? hours.openTime : null,
    closeTime: hours?.isOpen ? hours.closeTime : null,
    slots: buildSlots({ date, hours, durationMin, busy: busyByDate[date], now }),
  };
}

/** Birden çok gün için özet: her gün açık mı, kaç boş saat var? */
export async function getDaysOverview({ from, days, durationMin }) {
  const now = nowInTz(config.timezone);
  const start = from && from > now.date ? from : now.date;
  const end = addDays(start, days - 1);
  const [hoursMap, busyByDate] = await Promise.all([getHoursMap(), getBusyByDate(start, end)]);

  const result = [];
  for (let i = 0; i < days; i += 1) {
    const date = addDays(start, i);
    const hours = hoursMap[dayOfWeek(date)];
    const slots = buildSlots({ date, hours, durationMin, busy: busyByDate[date], now });
    result.push({
      date,
      isOpen: Boolean(hours?.isOpen),
      availableCount: slots.filter((s) => s.available).length,
      firstAvailable: slots.find((s) => s.available)?.time ?? null,
    });
  }
  return result;
}

/**
 * Randevunun alınabilir olduğunu doğrular; değilse açıklayıcı bir hata fırlatır.
 * Yöneticiler geçmiş tarihli veya ileri tarihli randevu girebilir; çalışma
 * saatleri ve çakışma kontrolü herkes için geçerlidir.
 * @returns {{ endTime: string }}
 */
export async function assertBookable({ date, startTime, durationMin, excludeId = 0, isAdmin = false, exec = db }) {
  const now = nowInTz(config.timezone);
  const startMin = toMinutes(startTime);
  const endMin = startMin + durationMin;

  if (!isAdmin) {
    if (isPast(date, startTime, now)) {
      throw badRequest('PAST_TIME', 'Geçmiş bir tarih veya saat için randevu alınamaz.');
    }
    if (date > addDays(now.date, config.maxDaysAhead)) {
      throw badRequest('TOO_FAR', `En fazla ${config.maxDaysAhead} gün sonrası için randevu alınabilir.`);
    }
  }

  const hours = (await getHoursMap(exec))[dayOfWeek(date)];
  if (!hours?.isOpen) {
    throw badRequest('CLOSED_DAY', 'İşletme bu gün kapalı. Lütfen başka bir gün seçin.');
  }
  if (startMin < hours.openMin || endMin > hours.closeMin) {
    throw badRequest(
      'OUTSIDE_HOURS',
      `Randevu, çalışma saatleri (${hours.openTime}-${hours.closeTime}) içinde başlayıp bitmelidir.`
    );
  }

  const busy = (await getBusyByDate(date, date, { excludeId, exec }))[date] || [];
  if (busy.some((b) => startMin < b.end && endMin > b.start)) {
    throw conflict('SLOT_TAKEN', 'Seçilen saat dolu. Lütfen başka bir saat seçin.');
  }

  return { endTime: fromMinutes(endMin) };
}
