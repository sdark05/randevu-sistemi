import { Router } from 'express';
import { login, me, register } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

router.post(
  '/register',
  authLimiter,
  validate({
    body: {
      name: { type: 'string', required: true, minLength: 2, maxLength: 60, label: 'Ad soyad' },
      email: { type: 'email', required: true, maxLength: 120, label: 'E-posta' },
      phone: {
        type: 'string',
        maxLength: 20,
        pattern: /^[0-9+()\s-]{7,20}$/,
        patternMessage: 'Telefon yalnızca rakam, boşluk ve + ( ) - içerebilir.',
        label: 'Telefon',
      },
      password: { type: 'string', required: true, minLength: 6, maxLength: 72, label: 'Şifre' },
    },
  }),
  register
);

router.post(
  '/login',
  authLimiter,
  validate({
    body: {
      email: { type: 'email', required: true, label: 'E-posta' },
      password: { type: 'string', required: true, label: 'Şifre' },
    },
  }),
  login
);

router.get('/me', requireAuth, me);

export default router;
