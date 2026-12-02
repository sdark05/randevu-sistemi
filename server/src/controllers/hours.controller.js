import { db, queryAll } from '../db/client.js';
import { badRequest } from '../utils/httpError.js';
import { toBusinessHours } from '../utils/mappers.js';
import { toMinutes } from '../utils/time.js';

async function listHours() {
  const rows = await queryAll('SELECT * FROM business_hours ORDER BY day_of_week');
  return rows.map(toBusinessHours);
}

// GET /api/business-hours
export async function getHours(req, res) {
  res.json({ data: await listHours() });
}

// PUT /api/business-hours
// Gövde: { "hours": [ { "dayOfWeek": 1, "isOpen": true, "openTime": "09:00", "closeTime": "18:00" }, ... ] }
export async function updateHours(req, res) {
  const { hours } = req.valid.body;

  const errors = [];
  const seen = new Set();
  hours.forEach((h, i) => {
    if (seen.has(h.dayOfWeek)) {
      errors.push({ field: `hours[${i}].dayOfWeek`, message: 'Aynı gün birden fazla kez gönderildi.' });
    }
    seen.add(h.dayOfWeek);
    if (h.isOpen && toMinutes(h.openTime) >= toMinutes(h.closeTime)) {
      errors.push({ field: `hours[${i}]`, message: 'Kapanış saati açılış saatinden sonra olmalıdır.' });
    }
  });
  if (errors.length) throw badRequest('VALIDATION_ERROR', 'Gönderilen bilgiler geçersiz.', errors);

  await db.batch(
    hours.map((h) => ({
      sql: `INSERT INTO business_hours (day_of_week, is_open, open_time, close_time)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(day_of_week) DO UPDATE SET
              is_open = excluded.is_open,
              open_time = excluded.open_time,
              close_time = excluded.close_time`,
      args: [h.dayOfWeek, h.isOpen ? 1 : 0, h.openTime, h.closeTime],
    })),
    'write'
  );

  res.json({ message: 'Çalışma saatleri güncellendi.', data: await listHours() });
}
