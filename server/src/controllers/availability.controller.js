import { queryOne } from '../db/client.js';
import { isAdmin } from '../middleware/auth.js';
import { getDaySlots, getDaysOverview } from '../services/availability.js';
import { notFound } from '../utils/httpError.js';

// Pasif hizmetlerin saatlerini yalnızca yönetici görebilir.
async function findService(req, id) {
  const service = await queryOne('SELECT id, name, duration_min, is_active FROM services WHERE id = ?', [id]);
  if (!service || (!service.is_active && !isAdmin(req))) throw notFound('SERVICE_NOT_FOUND', 'Hizmet bulunamadı.');
  return service;
}

// GET /api/availability?serviceId=1&date=2026-12-05
export async function getAvailability(req, res) {
  const { serviceId, date, excludeId } = req.valid.query;
  const service = await findService(req, serviceId);
  const day = await getDaySlots({ date, durationMin: service.duration_min, excludeId: excludeId ?? 0 });
  res.json({
    data: { serviceId: service.id, durationMin: service.duration_min, ...day },
  });
}

// GET /api/availability/days?serviceId=1&days=14
export async function getAvailabilityDays(req, res) {
  const { serviceId, from, days } = req.valid.query;
  const service = await findService(req, serviceId);
  const list = await getDaysOverview({ from, days: days ?? 14, durationMin: service.duration_min });
  res.json({ data: { serviceId: service.id, durationMin: service.duration_min, days: list } });
}
