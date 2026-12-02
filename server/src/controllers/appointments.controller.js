import { config } from '../config.js';
import { queryAll, queryOne, run, withTransaction } from '../db/client.js';
import { isAdmin } from '../middleware/auth.js';
import { assertBookable, isActiveStatus } from '../services/availability.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';
import { toAppointment } from '../utils/mappers.js';
import { fromMinutes, isPast, nowInTz, toMinutes } from '../utils/time.js';

const SELECT_WITH_SERVICE = `
  SELECT a.*, s.name AS service_name, s.duration_min AS service_duration
  FROM appointments a
  JOIN services s ON s.id = a.service_id`;

const SORTS = {
  date: 'a.date ASC, a.start_time ASC',
  '-date': 'a.date DESC, a.start_time DESC',
  createdAt: 'a.created_at ASC, a.id ASC',
  '-createdAt': 'a.created_at DESC, a.id DESC',
};
export const SORT_KEYS = Object.keys(SORTS);

async function findAppointment(id, exec) {
  return queryOne(`${SELECT_WITH_SERVICE} WHERE a.id = ?`, [id], exec);
}

/** Müşteri yalnızca kendi randevusunu görebilir; başkasınınkini "yok" sayarız. */
async function findAccessibleAppointment(req, id) {
  const row = await findAppointment(id);
  if (!row || (!isAdmin(req) && row.user_id !== req.user.id)) {
    throw notFound('APPOINTMENT_NOT_FOUND', 'Randevu bulunamadı.');
  }
  return row;
}

// GET /api/appointments          (filtreleme, arama, sayfalama, sıralama)
// GET /api/appointments/search   (?keyword=...)
export async function listAppointments(req, res) {
  const q = req.valid.query;
  const where = [];
  const args = [];

  if (!isAdmin(req)) {
    where.push('a.user_id = ?');
    args.push(req.user.id);
  } else if (q.userId) {
    where.push('a.user_id = ?');
    args.push(q.userId);
  }
  if (q.status) {
    where.push('a.status = ?');
    args.push(q.status);
  }
  if (q.serviceId) {
    where.push('a.service_id = ?');
    args.push(q.serviceId);
  }
  if (q.date) {
    where.push('a.date = ?');
    args.push(q.date);
  }
  if (q.from) {
    where.push('a.date >= ?');
    args.push(q.from);
  }
  if (q.to) {
    where.push('a.date <= ?');
    args.push(q.to);
  }
  const keyword = q.keyword ?? q.search;
  if (keyword) {
    const like = `%${keyword}%`;
    where.push(
      '(a.customer_name LIKE ? OR a.customer_phone LIKE ? OR a.customer_email LIKE ? OR s.name LIKE ? OR a.note LIKE ?)'
    );
    args.push(like, like, like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const page = q.page ?? 1;
  const limit = q.limit ?? 10;
  const orderBy = SORTS[q.sort ?? '-date'];

  const [{ total }] = await queryAll(
    `SELECT COUNT(*) AS total FROM appointments a JOIN services s ON s.id = a.service_id ${whereSql}`,
    args
  );
  const rows = await queryAll(
    `${SELECT_WITH_SERVICE} ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...args, limit, (page - 1) * limit]
  );

  res.json({
    data: rows.map(toAppointment),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

// GET /api/appointments/:id
export async function getAppointment(req, res) {
  const row = await findAccessibleAppointment(req, req.valid.params.id);
  res.json({ data: toAppointment(row) });
}

// POST /api/appointments
export async function createAppointment(req, res) {
  const b = req.valid.body;
  const admin = isAdmin(req);

  const service = await queryOne('SELECT * FROM services WHERE id = ?', [b.serviceId]);
  if (!service) throw notFound('SERVICE_NOT_FOUND', 'Hizmet bulunamadı.');
  if (!service.is_active && !admin) {
    throw badRequest('SERVICE_INACTIVE', 'Bu hizmet şu anda randevuya kapalı.');
  }

  // Yönetici telefonla/elden gelen müşteri için isim girerek randevu oluşturabilir.
  let customer;
  if (admin && b.customerName) {
    customer = { userId: null, name: b.customerName, phone: b.customerPhone ?? null, email: b.customerEmail ?? null };
  } else {
    customer = {
      userId: req.user.id,
      name: req.user.name,
      phone: b.customerPhone ?? req.user.phone ?? null,
      email: req.user.email,
    };
  }

  const status = admin ? (b.status ?? 'confirmed') : config.autoConfirm ? 'confirmed' : 'pending';

  if (!admin) {
    const now = nowInTz(config.timezone);
    const { count } = await queryOne(
      `SELECT COUNT(*) AS count FROM appointments
       WHERE user_id = ? AND status IN ('pending', 'confirmed')
         AND (date > ? OR (date = ? AND start_time > ?))`,
      [req.user.id, now.date, now.date, fromMinutes(now.minutes)]
    );
    if (count >= config.maxActivePerCustomer) {
      throw badRequest(
        'TOO_MANY_ACTIVE',
        `Aynı anda en fazla ${config.maxActivePerCustomer} aktif randevunuz olabilir.`
      );
    }
  }

  // Çakışma kontrolü ve kayıt aynı transaction içinde yapılır; böylece iki kişi
  // aynı anda aynı saati seçse bile yalnızca biri kaydedilir.
  const id = await withTransaction(async (tx) => {
    let endTime = fromMinutes(toMinutes(b.startTime) + service.duration_min);
    if (isActiveStatus(status)) {
      ({ endTime } = await assertBookable({
        date: b.date,
        startTime: b.startTime,
        durationMin: service.duration_min,
        isAdmin: admin,
        exec: tx,
      }));
    }
    const { lastId } = await run(
      `INSERT INTO appointments
        (user_id, service_id, customer_name, customer_phone, customer_email,
         date, start_time, end_time, price, status, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customer.userId,
        service.id,
        customer.name,
        customer.phone,
        customer.email,
        b.date,
        b.startTime,
        endTime,
        admin && b.price !== undefined ? b.price : service.price,
        status,
        b.note ?? null,
      ],
      tx
    );
    return lastId;
  });

  res.status(201).json({ message: 'Randevu oluşturuldu.', data: toAppointment(await findAppointment(id)) });
}

// PATCH /api/appointments/:id  (PUT de aynı şekilde çalışır)
export async function updateAppointment(req, res) {
  const { id } = req.valid.params;
  const b = req.valid.body;
  const existing = await findAccessibleAppointment(req, id);

  if (!isAdmin(req)) {
    await updateAsCustomer(req, res, existing, b);
    return;
  }

  // --- Yönetici: tüm alanları güncelleyebilir ---
  let service = { id: existing.service_id, duration_min: existing.service_duration, price: existing.price };
  if (b.serviceId !== undefined && b.serviceId !== existing.service_id) {
    const row = await queryOne('SELECT * FROM services WHERE id = ?', [b.serviceId]);
    if (!row) throw notFound('SERVICE_NOT_FOUND', 'Hizmet bulunamadı.');
    service = row;
  }

  const next = {
    serviceId: service.id,
    date: b.date ?? existing.date,
    startTime: b.startTime ?? existing.start_time,
    status: b.status ?? existing.status,
    note: b.note !== undefined ? b.note : existing.note,
    customerName: b.customerName ?? existing.customer_name,
    customerPhone: b.customerPhone !== undefined ? b.customerPhone : existing.customer_phone,
    customerEmail: b.customerEmail !== undefined ? b.customerEmail : existing.customer_email,
    price: b.price ?? (service.id !== existing.service_id ? service.price : existing.price),
  };

  const scheduleChanged =
    next.serviceId !== existing.service_id ||
    next.date !== existing.date ||
    next.startTime !== existing.start_time;
  const reactivated = isActiveStatus(next.status) && !isActiveStatus(existing.status);

  await withTransaction(async (tx) => {
    let endTime = existing.end_time;
    if (isActiveStatus(next.status) && (scheduleChanged || reactivated)) {
      ({ endTime } = await assertBookable({
        date: next.date,
        startTime: next.startTime,
        durationMin: service.duration_min,
        excludeId: id,
        isAdmin: true,
        exec: tx,
      }));
    } else if (scheduleChanged) {
      endTime = fromMinutes(toMinutes(next.startTime) + service.duration_min);
    }

    await run(
      `UPDATE appointments SET
         service_id = ?, date = ?, start_time = ?, end_time = ?, status = ?, note = ?,
         customer_name = ?, customer_phone = ?, customer_email = ?, price = ?,
         updated_at = datetime('now')
       WHERE id = ?`,
      [
        next.serviceId,
        next.date,
        next.startTime,
        endTime,
        next.status,
        next.note,
        next.customerName,
        next.customerPhone,
        next.customerEmail,
        next.price,
        id,
      ],
      tx
    );
  });

  res.json({ message: 'Randevu güncellendi.', data: toAppointment(await findAppointment(id)) });
}

/** Müşteri yalnızca randevusunu iptal edebilir veya notunu değiştirebilir. */
async function updateAsCustomer(req, res, existing, b) {
  const allowed = ['status', 'note'];
  const extra = Object.keys(b).filter((key) => !allowed.includes(key));
  if (extra.length || (b.status !== undefined && b.status !== 'cancelled')) {
    throw forbidden(
      'CUSTOMER_UPDATE_LIMITED',
      'Randevunuzda yalnızca notu değiştirebilir veya randevuyu iptal edebilirsiniz.'
    );
  }

  const now = nowInTz(config.timezone);
  const upcoming = isActiveStatus(existing.status) && !isPast(existing.date, existing.start_time, now);
  if (!upcoming) {
    throw badRequest('NOT_EDITABLE', 'Geçmiş, tamamlanmış veya iptal edilmiş randevular değiştirilemez.');
  }

  await run(
    `UPDATE appointments SET status = ?, note = ?, updated_at = datetime('now') WHERE id = ?`,
    [b.status ?? existing.status, b.note !== undefined ? b.note : existing.note, existing.id]
  );

  const message = b.status === 'cancelled' ? 'Randevunuz iptal edildi.' : 'Randevu güncellendi.';
  res.json({ message, data: toAppointment(await findAppointment(existing.id)) });
}

// DELETE /api/appointments/:id  (yalnızca yönetici)
export async function deleteAppointment(req, res) {
  const { id } = req.valid.params;
  const row = await findAppointment(id);
  if (!row) throw notFound('APPOINTMENT_NOT_FOUND', 'Randevu bulunamadı.');

  await run('DELETE FROM appointments WHERE id = ?', [id]);
  res.json({ message: 'Randevu silindi.', data: { id } });
}
