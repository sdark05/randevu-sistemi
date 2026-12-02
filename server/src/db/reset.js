// Veritabanını sıfırlar ve örnek verileri yeniden yükler.
// Kullanım: npm run seed:reset
import { config } from '../config.js';
import { dropSchema, initSchema } from './schema.js';
import { seedIfEmpty } from './seed.js';

console.log(`[reset] Veritabanı sıfırlanıyor: ${config.databaseUrl}`);
await dropSchema();
await initSchema();
await seedIfEmpty();
console.log('[reset] Tamamlandı.');
process.exit(0);
