import { badRequest } from '../utils/httpError.js';
import { isValidDate, isValidTime } from '../utils/time.js';

// Validation middleware
// ---------------------
// Basit, paketsiz bir şema doğrulayıcı. Örnek kullanım:
//
//   validate({ body: { name: { type: 'string', required: true, maxLength: 80 } } })
//
// Doğrulanan ve dönüştürülen değerler req.valid.body / req.valid.query içine
// yazılır; şemada olmayan alanlar atılır. Hata varsa 400 döner.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const isEmpty = (value) => value === undefined || value === null || value === '';

function checkValue(field, raw, rule, options) {
  if (isEmpty(raw)) {
    if (rule.nullable && raw === null) return { value: null };
    if (rule.required && !options.partial) {
      return { error: { field, message: `${rule.label || field} zorunludur.` } };
    }
    return { skip: true };
  }

  const label = rule.label || field;
  let value = raw;

  switch (rule.type) {
    case 'string':
    case 'email': {
      if (typeof value !== 'string') return { error: { field, message: `${label} metin olmalıdır.` } };
      value = value.trim();
      if (rule.type === 'email') {
        value = value.toLowerCase();
        if (!EMAIL_RE.test(value)) return { error: { field, message: 'Geçerli bir e-posta adresi girin.' } };
      }
      if (rule.minLength && value.length < rule.minLength) {
        return { error: { field, message: `${label} en az ${rule.minLength} karakter olmalıdır.` } };
      }
      if (rule.maxLength && value.length > rule.maxLength) {
        return { error: { field, message: `${label} en fazla ${rule.maxLength} karakter olabilir.` } };
      }
      if (rule.pattern && !rule.pattern.test(value)) {
        return { error: { field, message: rule.patternMessage || `${label} biçimi geçersiz.` } };
      }
      if (value === '' && rule.required && !options.partial) {
        return { error: { field, message: `${label} zorunludur.` } };
      }
      break;
    }
    case 'integer':
    case 'number': {
      value = typeof value === 'string' ? Number(value) : value;
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return { error: { field, message: `${label} sayı olmalıdır.` } };
      }
      if (rule.type === 'integer' && !Number.isInteger(value)) {
        return { error: { field, message: `${label} tam sayı olmalıdır.` } };
      }
      if (rule.min !== undefined && value < rule.min) {
        return { error: { field, message: `${label} en az ${rule.min} olmalıdır.` } };
      }
      if (rule.max !== undefined && value > rule.max) {
        return { error: { field, message: `${label} en fazla ${rule.max} olabilir.` } };
      }
      break;
    }
    case 'boolean': {
      if (value === 'true' || value === 1 || value === '1') value = true;
      else if (value === 'false' || value === 0 || value === '0') value = false;
      if (typeof value !== 'boolean') return { error: { field, message: `${label} true/false olmalıdır.` } };
      break;
    }
    case 'date': {
      if (!isValidDate(value)) return { error: { field, message: `${label} YYYY-AA-GG biçiminde olmalıdır.` } };
      break;
    }
    case 'time': {
      if (!isValidTime(value)) return { error: { field, message: `${label} SS:DD biçiminde olmalıdır (ör. 14:30).` } };
      break;
    }
    case 'enum': {
      if (!rule.values.includes(value)) {
        return { error: { field, message: `${label} şunlardan biri olmalıdır: ${rule.values.join(', ')}.` } };
      }
      break;
    }
    case 'array': {
      if (!Array.isArray(value)) return { error: { field, message: `${label} bir dizi olmalıdır.` } };
      if (rule.minItems && value.length < rule.minItems) {
        return { error: { field, message: `${label} en az ${rule.minItems} öğe içermelidir.` } };
      }
      if (rule.maxItems && value.length > rule.maxItems) {
        return { error: { field, message: `${label} en fazla ${rule.maxItems} öğe içerebilir.` } };
      }
      const items = [];
      const errors = [];
      value.forEach((item, index) => {
        const result = checkValue(`${field}[${index}]`, item, rule.items, { partial: false });
        if (result.error) errors.push(...[].concat(result.error));
        else if (!result.skip) items.push(result.value);
      });
      if (errors.length) return { error: errors };
      value = items;
      break;
    }
    case 'object': {
      if (typeof value !== 'object' || Array.isArray(value)) {
        return { error: { field, message: `${label} bir nesne olmalıdır.` } };
      }
      const { values, errors } = checkSchema(value, rule.schema, { partial: false }, `${field}.`);
      if (errors.length) return { error: errors };
      value = values;
      break;
    }
    default:
      throw new Error(`Bilinmeyen doğrulama tipi: ${rule.type}`);
  }

  return { value };
}

function checkSchema(source = {}, schema, options, prefix = '') {
  const values = {};
  const errors = [];
  for (const [key, rule] of Object.entries(schema)) {
    const result = checkValue(`${prefix}${key}`, source?.[key], rule, options);
    if (result.error) errors.push(...[].concat(result.error));
    else if (!result.skip) values[key] = result.value;
  }
  return { values, errors };
}

/**
 * @param {{ body?: object, query?: object, params?: object }} schemas
 * @param {{ partial?: boolean, atLeastOne?: boolean }} options
 *   partial: PATCH için zorunlu alan kontrolünü kapatır.
 *   atLeastOne: gövdede en az bir geçerli alan olmasını ister.
 */
export function validate(schemas, options = {}) {
  return (req, res, next) => {
    req.valid = req.valid || {};
    const allErrors = [];

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const { values, errors } = checkSchema(req[part], schemas[part], options);
      req.valid[part] = values;
      allErrors.push(...errors);
    }

    if (allErrors.length) {
      throw badRequest('VALIDATION_ERROR', 'Gönderilen bilgiler geçersiz.', allErrors);
    }
    if (options.atLeastOne && Object.keys(req.valid.body || {}).length === 0) {
      throw badRequest('EMPTY_UPDATE', 'Güncellenecek en az bir alan gönderin.');
    }
    next();
  };
}

/** :id gibi URL parametreleri için ortak şema */
export const idParam = { id: { type: 'integer', required: true, min: 1, label: 'id' } };
