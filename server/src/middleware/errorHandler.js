import { config } from '../config.js';
import { HttpError } from '../utils/httpError.js';

export function notFoundHandler(req, res, next) {
  next(new HttpError(404, 'NOT_FOUND', `Endpoint bulunamadı: ${req.method} ${req.originalUrl}`));
}

// Tüm hatalar burada tek tip JSON yanıtına çevrilir:
// { "error": { "code": "...", "message": "...", "details": [...] } }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let error = err;

  if (err?.type === 'entity.parse.failed') {
    error = new HttpError(400, 'INVALID_JSON', 'İstek gövdesi geçerli bir JSON değil.');
  } else if (err?.type === 'entity.too.large') {
    error = new HttpError(413, 'PAYLOAD_TOO_LARGE', 'İstek gövdesi çok büyük.');
  } else if (String(err?.message).includes('UNIQUE constraint failed')) {
    error = new HttpError(409, 'DUPLICATE', 'Bu kayıt zaten mevcut.');
  }

  if (!(error instanceof HttpError)) {
    console.error('[hata]', err);
    error = new HttpError(500, 'INTERNAL_ERROR', 'Sunucuda beklenmeyen bir hata oluştu.');
  }

  const body = { error: { code: error.code, message: error.message } };
  if (error.details) body.error.details = error.details;
  if (!config.isProd && error.status === 500 && err?.stack) body.error.stack = err.stack;

  res.status(error.status).json(body);
}
