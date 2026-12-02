import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { queryOne } from '../db/client.js';
import { toUser } from '../utils/mappers.js';
import { forbidden, unauthorized } from '../utils/httpError.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function readBearerToken(req) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

async function loadUserFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
  const row = await queryOne(
    'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?',
    [Number(payload.sub)]
  );
  return row ? toUser(row) : null;
}

/** Giriş zorunlu: geçerli bir "Authorization: Bearer <token>" başlığı ister. */
export async function requireAuth(req, res, next) {
  const token = readBearerToken(req);
  if (!token) {
    throw unauthorized('UNAUTHORIZED', 'Bu işlem için giriş yapmalısınız.');
  }
  const user = await loadUserFromToken(token);
  if (!user) {
    throw unauthorized('INVALID_TOKEN', 'Oturumunuzun süresi dolmuş. Lütfen tekrar giriş yapın.');
  }
  req.user = user;
  next();
}

/** Giriş isteğe bağlı: token varsa ve geçerliyse req.user doldurulur. */
export async function optionalAuth(req, res, next) {
  const token = readBearerToken(req);
  req.user = token ? await loadUserFromToken(token) : null;
  next();
}

/** Belirli rollere izin verir. requireAuth'tan sonra kullanılmalıdır. */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw forbidden('FORBIDDEN', 'Bu işlem için yetkiniz yok.');
    }
    next();
  };
}

export const isAdmin = (req) => req.user?.role === 'admin';
