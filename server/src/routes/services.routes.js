import { Router } from 'express';
import {
  createService,
  deleteService,
  getService,
  listServices,
  updateService,
} from '../controllers/services.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { idParam, validate } from '../middleware/validate.js';

const router = Router();

const serviceBody = {
  name: { type: 'string', required: true, minLength: 2, maxLength: 80, label: 'Hizmet adı' },
  description: { type: 'string', maxLength: 300, label: 'Açıklama' },
  durationMin: { type: 'integer', required: true, min: 5, max: 480, label: 'Süre (dk)' },
  price: { type: 'number', min: 0, max: 1000000, label: 'Fiyat' },
  isActive: { type: 'boolean', label: 'Aktif' },
};

router.get(
  '/',
  optionalAuth,
  validate({ query: { includeInactive: { type: 'boolean' } } }),
  listServices
);
router.get('/:id', optionalAuth, validate({ params: idParam }), getService);

router.post('/', requireAuth, requireRole('admin'), validate({ body: serviceBody }), createService);

const updateValidator = validate({ params: idParam, body: serviceBody }, { partial: true, atLeastOne: true });
router.patch('/:id', requireAuth, requireRole('admin'), updateValidator, updateService);
router.put('/:id', requireAuth, requireRole('admin'), updateValidator, updateService);

router.delete('/:id', requireAuth, requireRole('admin'), validate({ params: idParam }), deleteService);

export default router;
