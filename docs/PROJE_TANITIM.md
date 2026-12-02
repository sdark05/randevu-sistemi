# Proje Tanıtım Dokümanı — Randevu Sistemi

**Geliştiren:** İrfan Erdoğan
**Eğitim:** Node.js ile Backend Programlama — Bitirme Projesi (TaskFlow yönergesi)
**Teknolojiler:** Node.js, Express.js, REST API, SQLite/Turso, JWT, React

---

## 1. Amaç

Kuaför, güzellik salonu, klinik ve danışmanlık gibi randevuyla çalışan küçük işletmelerin
randevularını telefon ve mesaj trafiği olmadan yönetebileceği bir **REST API** ve buna bağlı bir
web arayüzü geliştirmek.

Sistem sektörden bağımsızdır; işletme adı, hizmetler ve çalışma saatleri ayarlardan ve yönetim
panelinden belirlenir. Demo için kuaför, diş kliniği, spor stüdyosu, fizyoterapi ve diyetisyen olmak üzere 5 hazır
örnek veri profili bulunur (`SEED_PROFILE`).

Yönergedeki görev yönetimi senaryosu, aynı mantıkla **randevu yönetimine** uyarlanmıştır:

| TaskFlow (yönerge) | Randevu Sistemi |
| --- | --- |
| Görev | Randevu |
| Görevin çalışana atanması | Randevunun müşteriye ve hizmete bağlanması |
| Görev durumu | Randevu durumu: beklemede → onaylandı → tamamlandı / iptal |
| Öncelik ve filtreleme | Tarih, durum, hizmet ve müşteriye göre filtreleme |
| Raporlama | Tamamlanan, bekleyen randevular ve genel özet |

## 2. Senaryo

"Mavi Makas" adlı bir kuaför, randevularını defter ve telefonla tutmaktadır. Aynı saate iki müşteri
yazılması, unutulan randevular ve gün içinde sürekli çalan telefon işletmeyi yormaktadır.

Geliştirilen sistemde:

1. **Müşteri** web sitesinden hizmeti (ör. Saç Kesimi, 30 dk) seçer, takvimden günü seçer ve yalnızca
   **boş olan saatleri** görür. Hesap açıp randevusunu alır; randevu "Onay bekliyor" durumuna düşer.
2. **İşletme sahibi** yönetim panelinde yeni randevuyu görür ve onaylar. Telefonla arayan müşteri için
   de panelden randevu oluşturabilir.
3. Hizmet verildikten sonra randevu "Tamamlandı" yapılır; gelir raporlarına yansır.
4. Müşteri randevusuna gelemeyecekse kendi hesabından iptal eder; saat tekrar boşa çıkar.

## 3. Kullanıcı rolleri

| Rol | Yapabildikleri |
| --- | --- |
| Ziyaretçi | Hizmetleri, fiyatları, çalışma saatlerini ve boş saatleri görür; kayıt olur |
| Müşteri | Randevu alır, kendi randevularını listeler, iptal eder veya notunu değiştirir |
| Yönetici | Tüm randevuları yönetir (CRUD), hizmetleri ve çalışma saatlerini düzenler, raporları görür |

## 4. Sistem özellikleri

- Randevu ekleme, listeleme, detay görüntüleme, güncelleme ve silme (CRUD)
- Hizmet ekleme, listeleme, güncelleme, silme (CRUD)
- Boş saat hesaplama: çalışma saatleri, hizmet süresi ve mevcut randevular dikkate alınır
- **Çakışma kontrolü:** aynı saat aralığına ikinci bir aktif randevu verilmez (veritabanı transaction'ı içinde)
- Kurallar: kapalı güne, çalışma saati dışına, geçmiş saate ve 60 günden ileriye randevu alınamaz
- JWT ile kimlik doğrulama ve rol bazlı yetkilendirme (müşteri / yönetici)
- Filtreleme, arama, sayfalama ve sıralama
- Raporlar: tamamlanan, bekleyen randevular ve genel özet (gelir, iptal oranı, 7 günlük yoğunluk)
- Middleware'ler: **logger**, validation, kimlik doğrulama, istek sınırlama, merkezi hata yönetimi

## 5. Veri modeli

```
users                         services
-----                         --------
id (PK)                       id (PK)
name                          name
email (benzersiz)             description
phone                         duration_min   (dakika)
password_hash (scrypt)        price
role: customer | admin        is_active
created_at                    created_at, updated_at

appointments                                  business_hours
------------                                  --------------
id (PK)                                       day_of_week (PK, 0=Pazar ... 6=Cumartesi)
user_id (FK -> users, kayıtsız müşteride boş) is_open
service_id (FK -> services)                   open_time   ("09:00")
customer_name, customer_phone, customer_email close_time  ("19:00")
date        ("2026-12-05")
start_time  ("14:00"), end_time ("14:30")
price       (randevu anındaki fiyat)
status: pending | confirmed | completed | cancelled
note
created_at, updated_at
```

- Bir müşterinin birden çok randevusu olabilir (users 1 — N appointments).
- Bir hizmetin birden çok randevusu olabilir (services 1 — N appointments).
- `end_time`, hizmet süresinden otomatik hesaplanır; `price` randevu anında kopyalanır, böylece
  hizmet fiyatı sonradan değişse de geçmiş kayıtlar bozulmaz.

## 6. API mimarisi

```
İstek ──► securityHeaders ──► logger ──► express.json ──► router
                                                           │
                         ┌─────────────────────────────────┤
                         ▼                                 ▼
               requireAuth / requireRole              validate (şema)
                         │                                 │
                         └──────────────► controller ◄─────┘
                                              │
                                   services/availability.js
                                     (kurallar, çakışma)
                                              │
                                        veritabanı (libsql)
                                              │
Yanıt ◄── errorHandler (tek tip hata JSON'u) ◄┘
```

- **routes/**: hangi URL'nin hangi middleware ve controller'a gideceğini tanımlar.
- **controllers/**: isteği alır, veritabanı işlemini yapar, JSON yanıt döner.
- **services/availability.js**: randevu kurallarının tek merkezi.
- **middleware/**: logger, validation, auth, güvenlik ve hata yönetimi.

## 7. Endpoint listesi (özet)

| Kaynak | Uçlar |
| --- | --- |
| Kimlik | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Randevular | `GET/POST /api/appointments`, `GET/PATCH/PUT/DELETE /api/appointments/:id`, `GET /api/appointments/search` |
| Hizmetler | `GET/POST /api/services`, `GET/PATCH/PUT/DELETE /api/services/:id` |
| Boş saatler | `GET /api/availability`, `GET /api/availability/days` |
| Çalışma saatleri | `GET/PUT /api/business-hours` |
| Raporlar | `GET /api/reports/summary`, `/completed`, `/pending` |
| Sistem | `GET /api/health`, `GET /api/config` |

Ayrıntılı istek/yanıt örnekleri: [API.md](API.md)

## 8. Test

- **Postman:** `docs/postman/Randevu-Sistemi.postman_collection.json` — 33 istek, 47 otomatik kontrol.
  CRUD testlerinin ekran görüntüleri `docs/screenshots/postman/` klasöründedir.
- **Otomatik testler:** `npm test` — 42 test, geçici bir veritabanında çalışır.
