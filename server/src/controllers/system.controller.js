import { config } from '../config.js';
import { db } from '../db/client.js';
import { nowInTz } from '../utils/time.js';

// GET /api/health
export async function health(req, res) {
  let database = 'ok';
  try {
    await db.execute('SELECT 1');
  } catch {
    database = 'error';
  }
  res.status(database === 'ok' ? 200 : 503).json({
    status: database === 'ok' ? 'ok' : 'degraded',
    database,
    uptimeSec: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
}

// GET /api/config  — arayüzün ihtiyaç duyduğu genel ayarlar
export function publicConfig(req, res) {
  const data = {
    businessName: config.businessName,
    defaultLang: config.defaultLang,
    timezone: config.timezone,
    today: nowInTz(config.timezone).date,
    currency: config.currency,
    slotStepMin: config.slotStepMin,
    maxDaysAhead: config.maxDaysAhead,
    autoConfirm: config.autoConfirm,
    demoMode: config.demoMode,
  };
  if (config.demoMode) {
    data.demoAccounts = [
      { role: 'admin', email: config.admin.email, password: config.admin.password },
      { role: 'customer', email: config.demoCustomer.email, password: config.demoCustomer.password },
    ];
  }
  res.json({ data });
}
