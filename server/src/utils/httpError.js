/**
 * API'nin döndürdüğü tüm hatalar bu sınıfla oluşturulur.
 * `code` istemcinin hatayı tanıması için sabit bir anahtardır (ör. SLOT_TAKEN),
 * `message` ise kullanıcıya gösterilebilecek açıklamadır.
 */
export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (code, message, details) => new HttpError(400, code, message, details);
export const unauthorized = (code, message) => new HttpError(401, code, message);
export const forbidden = (code, message) => new HttpError(403, code, message);
export const notFound = (code, message) => new HttpError(404, code, message);
export const conflict = (code, message) => new HttpError(409, code, message);
