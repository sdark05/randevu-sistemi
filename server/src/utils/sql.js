/**
 * Kısmi güncelleme (PATCH) için "SET kolon = ?" kısmını üretir.
 * Yalnızca gönderilen alanlar güncellenir.
 *
 * @param {object} fields    Doğrulanmış gövde, ör. { name: 'X', price: 10 }
 * @param {object} columnMap API alanı -> veritabanı kolonu, ör. { durationMin: 'duration_min' }
 * @param {object} transform İsteğe bağlı dönüştürücüler, ör. { isActive: (v) => (v ? 1 : 0) }
 */
export function buildUpdate(fields, columnMap, transform = {}) {
  const sets = [];
  const args = [];
  for (const [key, column] of Object.entries(columnMap)) {
    if (fields[key] === undefined) continue;
    sets.push(`${column} = ?`);
    args.push(transform[key] ? transform[key](fields[key]) : fields[key]);
  }
  return { sets, args };
}
