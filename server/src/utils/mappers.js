// Veritabanı satırlarını (snake_case) API yanıtlarına (camelCase) çevirir.

/** SQLite "2026-12-02 10:15:00" (UTC) -> ISO "2026-12-02T10:15:00Z" */
const toIso = (value) => {
  if (!value) return null;
  return value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
};

export function toUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? null,
    role: row.role,
    createdAt: toIso(row.created_at),
  };
}

export function toService(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    durationMin: row.duration_min,
    price: row.price,
    isActive: Boolean(row.is_active),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export function toBusinessHours(row) {
  return {
    dayOfWeek: row.day_of_week,
    isOpen: Boolean(row.is_open),
    openTime: row.open_time,
    closeTime: row.close_time,
  };
}

export function toAppointment(row) {
  return {
    id: row.id,
    userId: row.user_id ?? null,
    service: {
      id: row.service_id,
      name: row.service_name ?? null,
      durationMin: row.service_duration ?? null,
    },
    customer: {
      name: row.customer_name,
      phone: row.customer_phone ?? null,
      email: row.customer_email ?? null,
    },
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    price: row.price,
    status: row.status,
    note: row.note ?? '',
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}
