import { createApp } from './app.js';
import { config } from './config.js';
import { initSchema } from './db/schema.js';
import { seedIfEmpty } from './db/seed.js';

async function start() {
  try {
    await initSchema();
    await seedIfEmpty();
  } catch (err) {
    console.error('[başlangıç] Veritabanına bağlanılamadı:', err.message);
    console.error('DATABASE_URL / TURSO_DATABASE_URL ve TURSO_AUTH_TOKEN değerlerini kontrol edin.');
    process.exit(1);
  }

  const app = createApp();
  app.listen(config.port, () => {
    const dbLabel = config.databaseUrl.startsWith('file:') ? config.databaseUrl : 'Turso (uzak)';
    console.log(`Randevu Sistemi http://localhost:${config.port} adresinde çalışıyor`);
    console.log(`Veritabanı: ${dbLabel} | Saat dilimi: ${config.timezone} | Demo modu: ${config.demoMode ? 'açık' : 'kapalı'}`);
  });
}

start();
