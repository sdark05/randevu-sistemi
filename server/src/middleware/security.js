import { HttpError } from '../utils/httpError.js';

/** Temel güvenlik başlıkları (helmet paketinin sade bir karşılığı). */
export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
}

/**
 * Bellek içi basit istek sınırlayıcı. Giriş ve kayıt uçlarında kaba kuvvet
 * denemelerini yavaşlatmak için kullanılır.
 */
export function rateLimit({ windowMs, max }) {
  const hits = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      throw new HttpError(429, 'RATE_LIMITED', 'Çok fazla deneme yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.');
    }
    next();
  };
}
