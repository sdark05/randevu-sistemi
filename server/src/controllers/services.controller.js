import { queryAll, queryOne, run } from '../db/client.js';
import { isAdmin } from '../middleware/auth.js';
import { conflict, notFound } from '../utils/httpError.js';
import { toService } from '../utils/mappers.js';
import { buildUpdate } from '../utils/sql.js';

const COLUMN_MAP = {
  name: 'name',
  description: 'description',
  durationMin: 'duration_min',
  price: 'price',
  isActive: 'is_active',
};
const TRANSFORM = { isActive: (v) => (v ? 1 : 0) };

async function findService(id) {
  return queryOne('SELECT * FROM services WHERE id = ?', [id]);
}

// GET /api/services
// Herkes aktif hizmetleri görür; yönetici ?includeInactive=true ile hepsini görebilir.
export async function listServices(req, res) {
  const showAll = isAdmin(req) && req.valid.query.includeInactive === true;
  const rows = await queryAll(
    `SELECT * FROM services ${showAll ? '' : 'WHERE is_active = 1'} ORDER BY id`
  );
  res.json({ data: rows.map(toService) });
}

// GET /api/services/:id
export async function getService(req, res) {
  const row = await findService(req.valid.params.id);
  if (!row || (!row.is_active && !isAdmin(req))) {
    throw notFound('SERVICE_NOT_FOUND', 'Hizmet bulunamadı.');
  }
  res.json({ data: toService(row) });
}

// POST /api/services
export async function createService(req, res) {
  const b = req.valid.body;
  const { lastId } = await run(
    'INSERT INTO services (name, description, duration_min, price, is_active) VALUES (?, ?, ?, ?, ?)',
    [b.name, b.description ?? '', b.durationMin, b.price ?? 0, b.isActive === false ? 0 : 1]
  );
  res.status(201).json({ message: 'Hizmet eklendi.', data: toService(await findService(lastId)) });
}

// PATCH /api/services/:id  (PUT de aynı şekilde çalışır)
export async function updateService(req, res) {
  const { id } = req.valid.params;
  if (!(await findService(id))) throw notFound('SERVICE_NOT_FOUND', 'Hizmet bulunamadı.');

  const { sets, args } = buildUpdate(req.valid.body, COLUMN_MAP, TRANSFORM);
  await run(`UPDATE services SET ${sets.join(', ')}, updated_at = datetime('now') WHERE id = ?`, [...args, id]);

  res.json({ message: 'Hizmet güncellendi.', data: toService(await findService(id)) });
}

// DELETE /api/services/:id
export async function deleteService(req, res) {
  const { id } = req.valid.params;
  if (!(await findService(id))) throw notFound('SERVICE_NOT_FOUND', 'Hizmet bulunamadı.');

  const used = await queryOne('SELECT COUNT(*) AS count FROM appointments WHERE service_id = ?', [id]);
  if (used.count > 0) {
    throw conflict(
      'SERVICE_IN_USE',
      `Bu hizmete ait ${used.count} randevu var. Silmek yerine hizmeti pasif yapabilirsiniz.`
    );
  }

  await run('DELETE FROM services WHERE id = ?', [id]);
  res.json({ message: 'Hizmet silindi.', data: { id } });
}
