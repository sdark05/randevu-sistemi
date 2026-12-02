import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PROFILES, resolveProfile } from './db/profiles.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..', '..');

// .env dosyası varsa yüklenir (Node 20.12+). Ortamda zaten tanımlı olan
// değişkenlerin üzerine yazmaz; dosya yoksa sessizce devam edilir.
try {
  process.loadEnvFile(path.join(ROOT_DIR, '.env'));
} catch {
  /* .env yok: ortam değişkenleri kullanılır */
}

const env = process.env;
const isProd = env.NODE_ENV === 'production';
const seedLang = env.SEED_LANG === 'en' ? 'en' : 'tr';
const seedProfile = resolveProfile(env.SEED_PROFILE);

function toInt(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

function resolveJwtSecret() {
  if (env.JWT_SECRET) return env.JWT_SECRET;
  if (isProd) {
    console.warn(
      '[config] UYARI: JWT_SECRET tanımlı değil. Geçici bir anahtar üretildi; ' +
        'sunucu her yeniden başladığında kullanıcıların tekrar giriş yapması gerekir.'
    );
    return crypto.randomBytes(32).toString('hex');
  }
  return 'dev-secret-degistirin';
}

export const config = {
  port: toInt(env.PORT, 3000, 1, 65535),
  isProd,

  // DATABASE_URL > TURSO_DATABASE_URL > yerel SQLite dosyası
  databaseUrl: env.DATABASE_URL || env.TURSO_DATABASE_URL || 'file:./data/randevu.db',
  databaseAuthToken: env.TURSO_AUTH_TOKEN || undefined,

  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: env.JWT_EXPIRES_IN || '7d',

  businessName: env.BUSINESS_NAME || PROFILES[seedProfile][seedLang].businessName,
  timezone: env.BUSINESS_TIMEZONE || 'Europe/Istanbul',
  currency: env.CURRENCY || (seedLang === 'en' ? 'USD' : 'TRY'),
  slotStepMin: toInt(env.SLOT_STEP_MIN, 30, 5, 120),
  maxDaysAhead: toInt(env.MAX_DAYS_AHEAD, 60, 1, 365),
  maxActivePerCustomer: toInt(env.MAX_ACTIVE_PER_CUSTOMER, 5, 1, 100),
  autoConfirm: env.AUTO_CONFIRM === 'true',

  // Demo modunda giriş ekranında demo hesap bilgileri gösterilir.
  demoMode: env.DEMO_MODE ? env.DEMO_MODE === 'true' : !isProd,
  seedLang,
  seedProfile,
  // Arayüzün varsayılan dili. Ziyaretçi TR/EN düğmesiyle değiştirebilir.
  defaultLang: ['tr', 'en'].includes(env.DEFAULT_LANG) ? env.DEFAULT_LANG : seedLang,

  admin: {
    name: env.ADMIN_NAME || (seedLang === 'en' ? 'Admin' : 'Yönetici'),
    email: (env.ADMIN_EMAIL || 'admin@demo.com').toLowerCase(),
    password: env.ADMIN_PASSWORD || 'admin123',
  },
  demoCustomer: {
    email: 'demo@demo.com',
    password: 'demo123',
  },

  logToFile: env.LOG_TO_FILE !== 'false',
  logQuiet: env.LOG_QUIET === 'true',
  logDir: path.join(ROOT_DIR, 'logs'),
  clientDist: path.join(ROOT_DIR, 'client', 'dist'),
};
