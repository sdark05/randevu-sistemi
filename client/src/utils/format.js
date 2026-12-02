// Tarih ve para birimi biçimlendirme yardımcıları.
// Tarihler "YYYY-MM-DD" metni olarak gelir; saat dilimi kaymasını önlemek için
// UTC üzerinden biçimlendirilir.

export function parseDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDate(dateStr, locale, options = { day: 'numeric', month: 'long', weekday: 'long' }) {
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(parseDate(dateStr));
}

export function addDays(dateStr, days) {
  const date = parseDate(dateStr);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dayOfWeek(dateStr) {
  return parseDate(dateStr).getUTCDay();
}

/** 0 = Pazar ... 6 = Cumartesi için gün adı */
export function weekdayName(dow, locale, style = 'long') {
  // 2024-01-07 bir Pazar günüydü.
  return formatDate(addDays('2024-01-07', dow), locale, { weekday: style });
}

export function formatPrice(value, currency, locale) {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

/** İşletmenin saat dilimine göre şu anki tarih ve "SS:DD" saat. */
export function nowInTz(timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}

/** Randevu hâlâ ileride mi? (aktif durum + başlangıç saati gelmemiş) */
export function isUpcoming(appointment, now) {
  if (!['pending', 'confirmed'].includes(appointment.status)) return false;
  if (appointment.date !== now.date) return appointment.date > now.date;
  return appointment.startTime > now.time;
}
