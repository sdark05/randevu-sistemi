import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from './config.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/logger.js';
import { securityHeaders } from './middleware/security.js';
import apiRoutes from './routes/index.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render gibi bir proxy arkasında doğru IP için

  app.use(securityHeaders);
  app.use('/api', requestLogger); // Logger, JSON hatalarını da kaydetsin diye en başta
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', apiRoutes);
  app.use('/api', notFoundHandler);

  // React arayüzünün derlenmiş hali (client/dist) varsa aynı sunucudan yayınlanır.
  const indexHtml = path.join(config.clientDist, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(
      '/assets',
      express.static(path.join(config.clientDist, 'assets'), { immutable: true, maxAge: '30d' })
    );
    app.use(express.static(config.clientDist, { index: false, maxAge: '1h' }));
    // Tek sayfa uygulaması: /api dışındaki GET istekleri index.html'e gider.
    app.use((req, res, next) => {
      if (req.method !== 'GET' || !req.accepts('html')) return next();
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  } else {
    app.get('/', (req, res) => {
      res
        .type('text/plain; charset=utf-8')
        .send(
          'Randevu Sistemi API çalışıyor.\n\n' +
            'Sağlık kontrolü: /api/health\n' +
            'Arayüz için önce "npm run build" komutunu çalıştırın.'
        );
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
