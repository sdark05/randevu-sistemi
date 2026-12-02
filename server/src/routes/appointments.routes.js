import { Router } from 'express';
import {
  SORT_KEYS,
  createAppointment,
  deleteAppointment,
  getAppointment,
  listAppointments,
  updateAppointment,
} from '../controllers/appointments.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParam, validate } from '../middleware/validate.js';

const router = Router();
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

// Tüm randevu uçları giriş gerektirir.
router.use(requireAuth);

const listQuery = {
  status: { type: 'enum', values: STATUSES, label: 'status' },
  serviceId: { type: 'integer', min: 1, label: 'serviceId' },
  userId: { type: 'integer', min: 1, label: 'userId' },
  date: { type: 'date', label: 'date' },
  from: { type: 'date', label: 'from' },
  to: { type: 'date', label: 'to' },
  search: { type: 'string', maxLength: 100, label: 'search' },
  page: { type: 'integer', min: 1, label: 'page' },
  limit: { type: 'integer', min: 1, max: 100, label: 'limit' },
  sort: { type: 'enum', values: SORT_KEYS, label: 'sort' },
};

const appointmentBody = {
  serviceId: { type: 'integer', required: true, min: 1, label: 'Hizmet' },
  date: { type: 'date', required: true, label: 'Tarih' },
  startTime: { type: 'time', required: true, label: 'Saat' },
  note: { type: 'string', maxLength: 500, nullable: true, label: 'Not' },
  customerName: { type: 'string', minLength: 2, maxLength: 60, label: 'Müşteri adı' },
  customerPhone: {
    type: 'string',
    maxLength: 20,
    nullable: true,
    pattern: /^[0-9+()\s-]{7,20}$/,
    patternMessage: 'Telefon yalnızca rakam, boşluk ve + ( ) - içerebilir.',
    label: 'Telefon',
  },
  customerEmail: { type: 'email', maxLength: 120, nullable: true, label: 'Müşteri e-postası' },
  status: { type: 'enum', values: STATUSES, label: 'Durum' },
  price: { type: 'number', min: 0, max: 1000000, label: 'Fiyat' },
};

// Listeleme + filtreleme + arama + sayfalama + sıralama
router.get('/', validate({ query: listQuery }), listAppointments);

// Anahtar kelimeyle arama: GET /api/appointments/search?keyword=ayşe
router.get(
  '/search',
  validate({
    query: { ...listQuery, keyword: { type: 'string', required: true, minLength: 1, maxLength: 100, label: 'keyword' } },
  }),
  listAppointments
);

router.get('/:id', validate({ params: idParam }), getAppointment);

router.post('/', validate({ body: appointmentBody }), createAppointment);

const updateValidator = validate({ params: idParam, body: appointmentBody }, { partial: true, atLeastOne: true });
router.patch('/:id', updateValidator, updateAppointment);
router.put('/:id', updateValidator, updateAppointment);

router.delete('/:id', requireRole('admin'), validate({ params: idParam }), deleteAppointment);

export default router;
