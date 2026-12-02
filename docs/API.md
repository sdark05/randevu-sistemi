# API Dokümantasyonu

Temel adres: `http://localhost:3000/api`

- İstek ve yanıt gövdeleri JSON'dur (`Content-Type: application/json`).
- Giriş gerektiren uçlarda başlık: `Authorization: Bearer <token>`
- Tarihler `YYYY-AA-GG` (ör. `2026-12-09`), saatler `SS:DD` (ör. `14:00`) biçimindedir ve işletmenin
  saat dilimine (`BUSINESS_TIMEZONE`, varsayılan `Europe/Istanbul`) göredir.

## İçindekiler

1. [Yanıt biçimi ve hata kodları](#1-yanıt-biçimi-ve-hata-kodları)
2. [Kimlik doğrulama](#2-kimlik-doğrulama)
3. [Randevular](#3-randevular)
4. [Hizmetler](#4-hizmetler)
5. [Boş saatler](#5-boş-saatler)
6. [Çalışma saatleri](#6-çalışma-saatleri)
7. [Raporlar](#7-raporlar)
8. [Sistem](#8-sistem)

---

## 1. Yanıt biçimi ve hata kodları

Başarılı yanıtlar `data` alanı içinde döner. Ekleme, güncelleme ve silme işlemlerinde ayrıca bir
`message` bulunur. Listeler `pagination` bilgisi de içerir.

Hatalar her zaman şu biçimdedir:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Gönderilen bilgiler geçersiz.",
    "details": [
      { "field": "serviceId", "message": "Hizmet sayı olmalıdır." },
      { "field": "date", "message": "Tarih YYYY-AA-GG biçiminde olmalıdır." },
      { "field": "startTime", "message": "Saat zorunludur." }
    ]
  }
}
```

| HTTP | `code` | Ne zaman |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Eksik veya hatalı alan (`details` alan bazlı açıklama içerir) |
| 400 | `INVALID_JSON` | Gövde geçerli JSON değil |
| 400 | `EMPTY_UPDATE` | Güncellemede hiç alan gönderilmedi |
| 400 | `PAST_TIME` | Geçmiş tarih/saat için randevu |
| 400 | `TOO_FAR` | `MAX_DAYS_AHEAD` günden ileri tarih |
| 400 | `CLOSED_DAY` | İşletmenin kapalı olduğu gün |
| 400 | `OUTSIDE_HOURS` | Randevu çalışma saatleri dışına taşıyor |
| 400 | `TOO_MANY_ACTIVE` | Müşterinin aktif randevu sınırı doldu |
| 400 | `NOT_EDITABLE` | Geçmiş/tamamlanmış/iptal randevuyu müşteri değiştirmeye çalışıyor |
| 400 | `SERVICE_INACTIVE` | Pasif hizmete müşteri randevusu |
| 401 | `UNAUTHORIZED` | Token gönderilmedi |
| 401 | `INVALID_TOKEN` | Token geçersiz veya süresi dolmuş |
| 401 | `INVALID_CREDENTIALS` | E-posta veya şifre hatalı |
| 403 | `FORBIDDEN` | Rol yetkisi yok (ör. müşteri hizmet eklemeye çalışıyor) |
| 403 | `CUSTOMER_UPDATE_LIMITED` | Müşteri iptal ve not dışında bir alanı değiştirmeye çalışıyor |
| 404 | `NOT_FOUND` / `APPOINTMENT_NOT_FOUND` / `SERVICE_NOT_FOUND` | Kayıt veya endpoint yok |
| 409 | `SLOT_TAKEN` | Seçilen saat başka bir randevuyla çakışıyor |
| 409 | `EMAIL_TAKEN` | E-posta ile kayıtlı hesap var |
| 409 | `SERVICE_IN_USE` | Randevusu olan hizmet silinmek isteniyor |
| 429 | `RATE_LIMITED` | Giriş/kayıt uçlarına 15 dakikada 20'den fazla istek |
| 500 | `INTERNAL_ERROR` | Beklenmeyen sunucu hatası |

---

## 2. Kimlik doğrulama

### POST /auth/register — Müşteri kaydı

```json
{
  "name": "Ayşe Yılmaz",
  "email": "ayse@ornek.com",
  "phone": "0532 111 22 33",
  "password": "gizli123"
}
```

| Alan | Kural |
| --- | --- |
| `name` | zorunlu, 2–60 karakter |
| `email` | zorunlu, geçerli e-posta (küçük harfe çevrilir) |
| `phone` | isteğe bağlı, 7–20 karakter; rakam, boşluk, `+ ( ) -` |
| `password` | zorunlu, 6–72 karakter |

Yanıt `201`:

```json
{
  "message": "Hesabınız oluşturuldu.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": 3, "name": "Ayşe Yılmaz", "email": "ayse@ornek.com", "phone": "0532 111 22 33", "role": "customer", "createdAt": "2026-12-02T11:58:54Z" }
  }
}
```

### POST /auth/login — Giriş

```json
{ "email": "admin@demo.com", "password": "admin123" }
```

Yanıt `200`: kayıttaki gibi `token` ve `user`. Hatalı bilgide `401 INVALID_CREDENTIALS`.

### GET /auth/me — Oturumdaki kullanıcı 🔒

Yanıt `200`: `{ "data": { "id": 1, "name": "Yönetici", "role": "admin", ... } }`

---

## 3. Randevular

Tüm randevu uçları giriş gerektirir 🔒. **Müşteri** yalnızca kendi randevularını görür;
**yönetici** tüm randevuları görür ve yönetir.

Randevu nesnesi:

```json
{
  "id": 12,
  "userId": 2,
  "service": { "id": 1, "name": "Saç Kesimi", "durationMin": 30 },
  "customer": { "name": "Ayşe Yılmaz", "phone": "0532 111 22 33", "email": "demo@demo.com" },
  "date": "2026-12-09",
  "startTime": "14:00",
  "endTime": "14:30",
  "price": 350,
  "status": "pending",
  "note": "Kısa kesim lütfen",
  "createdAt": "2026-12-02T11:58:54Z",
  "updatedAt": "2026-12-02T11:58:54Z"
}
```

Durumlar: `pending` (onay bekliyor) · `confirmed` (onaylandı) · `completed` (tamamlandı) · `cancelled` (iptal).
`pending` ve `confirmed` randevular saati doldurur; `completed` ve `cancelled` doldurmaz.

### POST /appointments — Randevu ekle

Müşteri isteği:

```json
{
  "serviceId": 1,
  "date": "2026-12-09",
  "startTime": "14:00",
  "note": "Kısa kesim lütfen"
}
```

| Alan | Kural |
| --- | --- |
| `serviceId` | zorunlu, var olan hizmet |
| `date` | zorunlu, `YYYY-AA-GG` |
| `startTime` | zorunlu, `SS:DD` |
| `note` | isteğe bağlı, en fazla 500 karakter |
| `customerPhone` | isteğe bağlı; boşsa profildeki telefon kullanılır |
| `customerName`, `customerEmail` | **yalnızca yönetici:** kayıtsız (telefonla gelen) müşteri için |
| `status`, `price` | **yalnızca yönetici:** varsayılan `confirmed` ve hizmet fiyatı |

- Bitiş saati hizmet süresinden hesaplanır, fiyat randevu anındaki hizmet fiyatıdır.
- Müşteri randevuları `pending` olarak açılır (`AUTO_CONFIRM=true` ise `confirmed`).
- Çakışma kontrolü ve kayıt aynı transaction içinde yapılır.

Yanıt `201`:

```json
{
  "message": "Randevu oluşturuldu.",
  "data": { "id": 12, "status": "pending", "date": "2026-12-09", "startTime": "14:00", "endTime": "14:30", "...": "..." }
}
```

Olası hatalar: `400 VALIDATION_ERROR`, `400 PAST_TIME`, `400 CLOSED_DAY`, `400 OUTSIDE_HOURS`,
`400 TOO_FAR`, `400 TOO_MANY_ACTIVE`, `404 SERVICE_NOT_FOUND`, `409 SLOT_TAKEN`.

### GET /appointments — Randevuları listele

| Sorgu parametresi | Açıklama | Örnek |
| --- | --- | --- |
| `status` | Duruma göre filtre | `?status=pending` |
| `date` | Belirli bir gün | `?date=2026-12-09` |
| `from`, `to` | Tarih aralığı | `?from=2026-12-01&to=2026-12-31` |
| `serviceId` | Hizmete göre | `?serviceId=3` |
| `userId` | Müşteriye göre (yönetici) | `?userId=2` |
| `search` | Müşteri adı, telefon, e-posta, hizmet adı veya notta arar | `?search=ayşe` |
| `page`, `limit` | Sayfalama (varsayılan 1 ve 10, en fazla 100) | `?page=2&limit=20` |
| `sort` | `date`, `-date` (varsayılan), `createdAt`, `-createdAt` | `?sort=date` |

Yanıt `200`:

```json
{
  "data": [ { "id": 12, "status": "pending", "...": "..." } ],
  "pagination": { "page": 1, "limit": 1, "total": 3, "totalPages": 3 }
}
```

### GET /appointments/search?keyword=... — Anahtar kelimeyle arama

Listeleme ile aynı yanıtı döner; `keyword` zorunludur. Diğer filtrelerle birlikte kullanılabilir.

### GET /appointments/:id — Randevu detayı

Yanıt `200`: `{ "data": { ...randevu } }`. Bulunamazsa veya müşteriye ait değilse `404`.

### PATCH /appointments/:id — Randevu güncelle

`PUT` de aynı şekilde çalışır. Yalnızca gönderilen alanlar değişir.

**Yönetici** tüm alanları değiştirebilir:

```json
{ "status": "confirmed", "startTime": "16:00", "note": "Saat 16:00'ya alındı" }
```

Tarih, saat veya hizmet değişirse ya da iptal edilmiş bir randevu yeniden aktif yapılırsa çakışma
ve çalışma saati kontrolü tekrar yapılır.

**Müşteri** yalnızca randevusunu iptal edebilir veya notunu değiştirebilir (ileri tarihli,
aktif randevularda):

```json
{ "status": "cancelled" }
```

Yanıt `200`: `{ "message": "Randevu güncellendi.", "data": { ...randevu } }`

### DELETE /appointments/:id — Randevu sil (yönetici)

Yanıt `200`: `{ "message": "Randevu silindi.", "data": { "id": 12 } }`. Müşteri isteğinde `403`.

---

## 4. Hizmetler

| Method | Endpoint | Yetki |
| --- | --- | --- |
| GET | `/services` | Herkes (yalnızca aktifler). Yönetici `?includeInactive=true` ile hepsini görür |
| GET | `/services/:id` | Herkes |
| POST | `/services` | Yönetici |
| PATCH / PUT | `/services/:id` | Yönetici |
| DELETE | `/services/:id` | Yönetici — randevusu varsa `409 SERVICE_IN_USE` |

Hizmet gövdesi:

```json
{
  "name": "Saç Kesimi",
  "description": "Yıkama ve fön dahil.",
  "durationMin": 30,
  "price": 350,
  "isActive": true
}
```

| Alan | Kural |
| --- | --- |
| `name` | zorunlu, 2–80 karakter |
| `description` | isteğe bağlı, en fazla 300 karakter |
| `durationMin` | zorunlu, 5–480 arası tam sayı |
| `price` | isteğe bağlı, 0 veya üzeri |
| `isActive` | isteğe bağlı, varsayılan `true` |

---

## 5. Boş saatler

### GET /availability?serviceId=1&date=2026-12-09

Seçilen hizmetin süresine göre o günün saatlerini döner. Geçmiş saatler listelenmez; dolu saatler
`available: false` olarak gelir.

```json
{
  "data": {
    "serviceId": 1,
    "durationMin": 30,
    "date": "2026-12-09",
    "isOpen": true,
    "openTime": "09:00",
    "closeTime": "19:00",
    "slots": [
      { "time": "09:00", "endTime": "09:30", "available": true },
      { "time": "09:30", "endTime": "10:00", "available": true },
      { "time": "14:00", "endTime": "14:30", "available": false }
    ]
  }
}
```

Yönetici düzenleme ekranında `&excludeId=12` ile randevunun kendi saati boş sayılır.

### GET /availability/days?serviceId=1&days=14

Bugünden itibaren her gün için açık mı, kaç boş saat var:

```json
{
  "data": {
    "serviceId": 1,
    "durationMin": 30,
    "days": [
      { "date": "2026-12-05", "isOpen": true, "availableCount": 14, "firstAvailable": "10:00" },
      { "date": "2026-12-06", "isOpen": false, "availableCount": 0, "firstAvailable": null }
    ]
  }
}
```

---

## 6. Çalışma saatleri

### GET /business-hours

```json
{
  "data": [
    { "dayOfWeek": 0, "isOpen": false, "openTime": "10:00", "closeTime": "16:00" },
    { "dayOfWeek": 1, "isOpen": true, "openTime": "09:00", "closeTime": "19:00" }
  ]
}
```

`dayOfWeek`: 0 = Pazar, 1 = Pazartesi … 6 = Cumartesi.

### PUT /business-hours (yönetici)

Bir veya birden çok günü günceller:

```json
{
  "hours": [
    { "dayOfWeek": 6, "isOpen": true, "openTime": "10:00", "closeTime": "17:00" },
    { "dayOfWeek": 0, "isOpen": false, "openTime": "10:00", "closeTime": "16:00" }
  ]
}
```

Açık günlerde kapanış saati açılıştan sonra olmalıdır; aksi halde `400`.

---

## 7. Raporlar

Yönetici yetkisi gerekir 🔒.

| Endpoint | Yanıt |
| --- | --- |
| `GET /reports/completed` | `{ "data": { "status": "completed", "count": 3, "revenue": 1050 } }` |
| `GET /reports/pending` | `{ "data": { "status": "pending", "count": 3 } }` |
| `GET /reports/summary` | Aşağıda |

```json
{
  "data": {
    "today": "2026-12-02",
    "totals": { "all": 10, "pending": 3, "confirmed": 3, "completed": 3, "cancelled": 1 },
    "todayCount": 0,
    "upcomingCount": 6,
    "revenue": { "total": 1050, "thisMonth": 200 },
    "thisMonthCompleted": 1,
    "cancellationRate": 10,
    "topServices": [ { "id": 1, "name": "Saç Kesimi", "count": 3, "revenue": 350 } ],
    "next7Days": [ { "date": "2026-12-02", "count": 0 }, { "date": "2026-12-03", "count": 3 } ]
  }
}
```

---

## 8. Sistem

| Endpoint | Açıklama |
| --- | --- |
| `GET /health` | `{ "status": "ok", "database": "ok", "uptimeSec": 42, "time": "..." }` |
| `GET /config` | İşletme adı, saat dilimi, para birimi, slot aralığı; demo modunda demo hesaplar |

## Loglama

Logger middleware her API isteğini konsola ve `logs/requests.log` dosyasına yazar:

```
[2026-12-02T11:56:43.463Z] POST /api/auth/login 401 37.6ms
[2026-12-02T11:56:43.514Z] GET /api/olmayan-adres 404 0.6ms
[2026-12-02T11:56:43.529Z] DELETE /api/services/8 200 3.2ms user=1
```

Biçim: `[zaman damgası] METHOD endpoint durum-kodu süre user=<kullanıcı id>`
