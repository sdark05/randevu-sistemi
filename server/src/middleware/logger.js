import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

// Logger middleware: her API isteğinin method, endpoint, durum kodu, süre ve
// zaman damgasını konsola ve logs/requests.log dosyasına yazar.

let fileStream = null;

if (config.logToFile) {
  try {
    fs.mkdirSync(config.logDir, { recursive: true });
    fileStream = fs.createWriteStream(path.join(config.logDir, 'requests.log'), { flags: 'a' });
    fileStream.on('error', () => {
      fileStream = null; // Dosyaya yazılamazsa yalnızca konsola yazmaya devam et.
    });
  } catch {
    fileStream = null;
  }
}

export function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();
  const timestamp = new Date().toISOString();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const userTag = req.user ? ` user=${req.user.id}` : '';
    const line =
      `[${timestamp}] ${req.method} ${req.originalUrl} ` +
      `${res.statusCode} ${durationMs.toFixed(1)}ms${userTag}`;

    if (!config.logQuiet) console.log(line);
    fileStream?.write(`${line}\n`);
  });

  next();
}
