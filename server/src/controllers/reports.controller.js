import { config } from '../config.js';
import { queryAll, queryOne } from '../db/client.js';
import { addDays, fromMinutes, nowInTz } from '../utils/time.js';

function monthRange(today) {
  const [y, m] = today.split('-').map(Number);
  const start = `${y}-${String(m).padStart(2, '0')}-01`;
  const nextY = m === 12 ? y + 1 : y;
  const nextM = m === 12 ? 1 : m + 1;
  const next = `${nextY}-${String(nextM).padStart(2, '0')}-01`;
  return { start, next };
}

// GET /api/reports/completed
export async function completedReport(req, res) {
  const row = await queryOne(
    `SELECT COUNT(*) AS count, COALESCE(SUM(price), 0) AS revenue FROM appointments WHERE status = 'completed'`
  );
  res.json({ data: { status: 'completed', count: row.count, revenue: row.revenue } });
}

// GET /api/reports/pending
export async function pendingReport(req, res) {
  const row = await queryOne(`SELECT COUNT(*) AS count FROM appointments WHERE status = 'pending'`);
  res.json({ data: { status: 'pending', count: row.count } });
}

// GET /api/reports/summary
export async function summaryReport(req, res) {
  const now = nowInTz(config.timezone);
  const today = now.date;
  const nowTime = fromMinutes(now.minutes);
  const month = monthRange(today);
  const weekEnd = addDays(today, 6);

  const [statusRows, todayRow, upcomingRow, revenueRow, monthRow, topServices, weekRows] = await Promise.all([
    queryAll('SELECT status, COUNT(*) AS count FROM appointments GROUP BY status'),
    queryOne(`SELECT COUNT(*) AS count FROM appointments WHERE date = ? AND status != 'cancelled'`, [today]),
    queryOne(
      `SELECT COUNT(*) AS count FROM appointments
       WHERE status IN ('pending', 'confirmed') AND (date > ? OR (date = ? AND start_time > ?))`,
      [today, today, nowTime]
    ),
    queryOne(`SELECT COALESCE(SUM(price), 0) AS total FROM appointments WHERE status = 'completed'`),
    queryOne(
      `SELECT COUNT(*) AS completed, COALESCE(SUM(price), 0) AS revenue FROM appointments
       WHERE status = 'completed' AND date >= ? AND date < ?`,
      [month.start, month.next]
    ),
    queryAll(
      `SELECT s.id, s.name, COUNT(a.id) AS count, COALESCE(SUM(CASE WHEN a.status = 'completed' THEN a.price END), 0) AS revenue
       FROM appointments a JOIN services s ON s.id = a.service_id
       WHERE a.status != 'cancelled'
       GROUP BY s.id ORDER BY count DESC, s.name LIMIT 5`
    ),
    queryAll(
      `SELECT date, COUNT(*) AS count FROM appointments
       WHERE date BETWEEN ? AND ? AND status IN ('pending', 'confirmed', 'completed')
       GROUP BY date`,
      [today, weekEnd]
    ),
  ]);

  const byStatus = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
  for (const row of statusRows) byStatus[row.status] = row.count;
  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  const weekMap = Object.fromEntries(weekRows.map((r) => [r.date, r.count]));
  const next7Days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i);
    return { date, count: weekMap[date] ?? 0 };
  });

  res.json({
    data: {
      generatedAt: new Date().toISOString(),
      today,
      totals: { all: total, ...byStatus },
      todayCount: todayRow.count,
      upcomingCount: upcomingRow.count,
      revenue: { total: revenueRow.total, thisMonth: monthRow.revenue },
      thisMonthCompleted: monthRow.completed,
      cancellationRate: total ? Math.round((byStatus.cancelled / total) * 100) : 0,
      topServices,
      next7Days,
    },
  });
}
