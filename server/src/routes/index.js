import { Router } from 'express';
import { getAvailability, getAvailabilityDays } from '../controllers/availability.controller.js';
import { getHours, updateHours } from '../controllers/hours.controller.js';
import { completedReport, pendingReport, summaryReport } from '../controllers/reports.controller.js';
import { health, publicConfig } from '../controllers/system.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import appointmentsRoutes from './appointments.routes.js';
import authRoutes from './auth.routes.js';
import servicesRoutes from './services.routes.js';

const router = Router();

// Sistem
router.get('/health', health);
router.get('/config', publicConfig);

// Kaynaklar
router.use('/auth', authRoutes);
router.use('/services', servicesRoutes);
router.use('/appointments', appointmentsRoutes);

// Boş saatler (herkese açık)
router.get(
  '/availability',
  optionalAuth,
  validate({
    query: {
      serviceId: { type: 'integer', required: true, min: 1, label: 'serviceId' },
      date: { type: 'date', required: true, label: 'date' },
      excludeId: { type: 'integer', min: 1, label: 'excludeId' },
    },
  }),
  getAvailability
);
router.get(
  '/availability/days',
  optionalAuth,
  validate({
    query: {
      serviceId: { type: 'integer', required: true, min: 1, label: 'serviceId' },
      from: { type: 'date', label: 'from' },
      days: { type: 'integer', min: 1, max: 62, label: 'days' },
    },
  }),
  getAvailabilityDays
);

// Çalışma saatleri
router.get('/business-hours', getHours);
router.put(
  '/business-hours',
  requireAuth,
  requireRole('admin'),
  validate({
    body: {
      hours: {
        type: 'array',
        required: true,
        minItems: 1,
        maxItems: 7,
        label: 'hours',
        items: {
          type: 'object',
          schema: {
            dayOfWeek: { type: 'integer', required: true, min: 0, max: 6, label: 'dayOfWeek' },
            isOpen: { type: 'boolean', required: true, label: 'isOpen' },
            openTime: { type: 'time', required: true, label: 'openTime' },
            closeTime: { type: 'time', required: true, label: 'closeTime' },
          },
        },
      },
    },
  }),
  updateHours
);

// Raporlar (yalnızca yönetici)
router.get('/reports/summary', requireAuth, requireRole('admin'), summaryReport);
router.get('/reports/completed', requireAuth, requireRole('admin'), completedReport);
router.get('/reports/pending', requireAuth, requireRole('admin'), pendingReport);

export default router;
