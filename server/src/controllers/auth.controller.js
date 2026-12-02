import { queryOne, run } from '../db/client.js';
import { signToken } from '../middleware/auth.js';
import { conflict, unauthorized } from '../utils/httpError.js';
import { toUser } from '../utils/mappers.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const USER_COLUMNS = 'id, name, email, phone, role, created_at';

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, phone, password } = req.valid.body;

  const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    throw conflict('EMAIL_TAKEN', 'Bu e-posta adresiyle kayıtlı bir hesap zaten var.');
  }

  const passwordHash = await hashPassword(password);
  const { lastId } = await run(
    `INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'customer')`,
    [name, email, phone ?? null, passwordHash]
  );

  const user = toUser(await queryOne(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [lastId]));
  res.status(201).json({
    message: 'Hesabınız oluşturuldu.',
    data: { token: signToken(user), user },
  });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.valid.body;

  const row = await queryOne(`SELECT ${USER_COLUMNS}, password_hash FROM users WHERE email = ?`, [email]);
  const ok = row ? await verifyPassword(password, row.password_hash) : false;
  if (!ok) {
    throw unauthorized('INVALID_CREDENTIALS', 'E-posta veya şifre hatalı.');
  }

  const user = toUser(row);
  res.json({
    message: 'Giriş başarılı.',
    data: { token: signToken(user), user },
  });
}

// GET /api/auth/me
export async function me(req, res) {
  res.json({ data: req.user });
}
