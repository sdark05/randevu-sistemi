# Randevu Sistemi

Randevuyla çalışan küçük işletmeler (kuaför, diş kliniği, diyetisyen, fizyoterapist, spor stüdyosu vb.)
için **online randevu sistemi**.
Müşteri hizmeti seçer, boş saatleri görür ve randevusunu alır; işletme sahibi yönetim panelinden
randevuları onaylar, hizmetleri ve çalışma saatlerini yönetir.

Backend **Node.js + Express** ile yazılmış bir **REST API**'dir; arayüz **React** ile geliştirilmiştir.

> Node.js ile Backend Programlama eğitimi bitirme projesi (TaskFlow yönergesi). Yönergedeki "görev"
> kaynağı bu projede **randevu** olarak uygulanmıştır. Uygunluk tablosu aşağıda.

![Ana sayfa](docs/screenshots/ui/01-ana-sayfa.png)

---

## İçindekiler

- [Özellikler](#özellikler)
- [Farklı işletmeler için kullanım](#farklı-işletmeler-için-kullanım)
- [Teknolojiler](#teknolojiler)
- [Kurulum](#kurulum)
- [Ortam değişkenleri](#ortam-değişkenleri)
- [API özeti](#api-özeti)
- [Postman ile test](#postman-ile-test)
- [Otomatik testler](#otomatik-testler)
- [Proje yapısı](#proje-yapısı)
- [Yayına alma (Render + Turso)](#yayına-alma-render--turso)
- [Yönergeye uygunluk](#yönergeye-uygunluk)
- [English summary](#english-summary)

---

## Özellikler

**Müşteri**
- Hizmetleri, süreleri ve fiyatları görme
- Gün seçince boş saatleri anında görme (dolu saatler üstü çizili)
- Kayıt olma / giriş yapma (JWT)
- Randevu alma, randevularını görme ve iptal etme
- Türkçe / İngilizce arayüz, mobil uyumlu tasarım

**Yönetici (işletme)**
- Özet ekranı: bugünkü randevular, onay bekleyenler, aylık gelir, 7 günlük yoğunluk
- Randevu listesi: filtreleme, arama, sayfalama; onaylama, tamamlama, iptal, düzenleme, silme
- Telefonla gelen müşteri için elle randevu oluşturma
- Hizmet ekleme / düzenleme / pasif yapma / silme
- Haftalık çalışma saatlerini düzenleme

**Backend kuralları**
- Aynı saate iki randevu verilmez (çakışma kontrolü transaction içinde yapılır)
- Randevu çalışma saatleri içinde başlayıp bitmelidir; kapalı günlere randevu alınamaz
- Geçmiş saate ve 60 günden ileri tarihe randevu alınamaz
- Müşteri yalnızca kendi randevularını görür; yalnızca iptal edebilir veya not değiştirebilir
- Randevusu olan hizmet silinemez (pasif yapılması önerilir)
- Tüm istekler tarih, method, endpoint, durum kodu ve süre ile loglanır

| Randevu alma | Randevu onayı | Yönetim paneli |
| --- | --- | --- |
| ![Randevu al](docs/screenshots/ui/02-randevu-al.png) | ![Onay](docs/screenshots/ui/03-randevu-onay.png) | ![Yönetim](docs/screenshots/ui/05-yonetim-ozet.png) |

## Farklı işletmeler için kullanım

Sistem belirli bir sektöre bağlı değildir: işletme adı, hizmetler, süreler, fiyatlar ve çalışma saatleri
tamamen ayarlardan ve yönetim panelinden belirlenir. Demo için 5 hazır örnek veri profili vardır;
`SEED_PROFILE` değişkeniyle seçilir (yalnızca veritabanı ilk kez oluşturulurken yüklenir):

| `SEED_PROFILE` | Örnek işletme | Örnek hizmetler |
| --- | --- | --- |
| `kuafor` (varsayılan) | Mavi Makas | Saç kesimi, sakal tıraşı, saç boyama, cilt bakımı |
| `dis` | Nova Diş Kliniği | Muayene, diş taşı temizliği, dolgu, beyazlatma, kanal tedavisi |
| `spor` | Atlas Fitness Stüdyo | Kişisel antrenman, deneme antrenmanı, pilates reformer, vücut analizi |
| `fizyo` | Denge Fizyoterapi | İlk değerlendirme, fizyoterapi seansı, manuel terapi, kinesio bantlama |
| `diyetisyen` | Yeşil Tabak Beslenme Danışmanlığı | İlk görüşme ve analiz, kontrol görüşmesi, online görüşme, vücut analizi |

İngilizce takma adlar da çalışır: `barber`, `dental`, `gym`, `physio`, `dietitian`. `SEED_LANG=en` ile örnek veriler
İngilizce yüklenir.

En kolay yol (Windows dahil): proje klasöründe `.env` dosyası oluşturup içine yazmak:

```env
SEED_PROFILE=dis
```

Ardından `npm run seed:reset` (tüm veriler silinir, seçilen profilin örnek verileri yüklenir) ve
`npm start`. Render'da ise `SEED_PROFILE` ortam değişkenini panelden girmeniz yeterlidir; aynı repodan
farklı profillerle birden çok demo yayınlayabilirsiniz.

| Diş kliniği | Spor stüdyosu |
| --- | --- |
| ![Diş kliniği](docs/screenshots/ui/10-dis-klinigi.png) | ![Spor stüdyosu](docs/screenshots/ui/11-spor-salonu.png) |
| **Fizyoterapi** | **Diyetisyen** |
| ![Fizyoterapi](docs/screenshots/ui/12-fizyoterapi.png) | ![Diyetisyen](docs/screenshots/ui/13-diyetisyen.png) |

**Kimler için uygun?** Aynı anda tek kişiye hizmet veren işletmeler: diyetisyen, psikolog,
fizyoterapist, tek hekimli diş kliniği, kişisel antrenör, özel ders, danışmanlık, fotoğrafçı vb.
Aynı saatte birden çok personelin ayrı takvimle çalıştığı işletmeler için "personel" özelliği bir
sonraki geliştirme adımıdır.

## Teknolojiler

| Katman | Kullanılanlar |
| --- | --- |
| Backend | Node.js 22, Express 5, JWT (jsonwebtoken), scrypt ile şifre hashleme |
| Veritabanı | SQLite (yerelde dosya) / Turso (bulutta) — `@libsql/client` |
| Frontend | React 19, React Router 7, Vite, Tailwind CSS 4 |
| Test | Node.js yerleşik test aracı (`node:test`), Postman koleksiyonu |
| Yayın | Render (tek servis: API + arayüz) |

Backend yalnızca 3 paket kullanır: `express`, `@libsql/client`, `jsonwebtoken`. Doğrulama (validation),
loglama ve istek sınırlama middleware'leri projede elle yazılmıştır.

## Kurulum

Gerekenler: [Node.js](https://nodejs.org) 22 (en az 20.19) ve Git.

```bash
# 1. Projeyi indirin
git clone https://github.com/sdark05/randevu-sistemi.git
cd randevu-sistemi

# 2. Backend bağımlılıklarını kurun
npm install

# 3. Arayüzü derleyin (client klasörünün bağımlılıklarını da kurar)
npm run build

# 4. Sunucuyu başlatın
npm start
```

Tarayıcıda **http://localhost:3000** adresini açın. API adresi: **http://localhost:3000/api**

İlk çalıştırmada veritabanı (`data/randevu.db`) otomatik oluşturulur ve örnek veriler yüklenir.

**Demo hesaplar**

| Rol | E-posta | Şifre |
| --- | --- | --- |
| Yönetici | admin@demo.com | admin123 |
| Müşteri | demo@demo.com | demo123 |

**Geliştirme modu** (kod değişince otomatik yenilenir), iki ayrı terminalde:

```bash
npm run dev          # API: http://localhost:3000
npm run dev:client   # Arayüz: http://localhost:5173 (API isteklerini 3000'e yönlendirir)
```

**Veritabanını sıfırlamak** için: `npm run seed:reset`

## Ortam değişkenleri

Hepsi isteğe bağlıdır. `.env.example` dosyasını `.env` olarak kopyalayıp düzenleyebilirsiniz.

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `PORT` | `3000` | Sunucu portu |
| `TURSO_DATABASE_URL` | — | Turso veritabanı adresi. Boşsa yerel `data/randevu.db` kullanılır |
| `TURSO_AUTH_TOKEN` | — | Turso erişim anahtarı |
| `JWT_SECRET` | geliştirmede sabit | Token imzalama anahtarı. **Canlıda mutlaka verin** |
| `JWT_EXPIRES_IN` | `7d` | Oturum süresi |
| `BUSINESS_NAME` | profile göre | Arayüzde görünen işletme adı (boşsa profilin örnek adı) |
| `BUSINESS_TIMEZONE` | `Europe/Istanbul` | "Bugün" ve "şu an" bu saat dilimine göre hesaplanır |
| `CURRENCY` | `TRY` | Para birimi (ISO kodu: TRY, USD, EUR…) |
| `SLOT_STEP_MIN` | `30` | Saat seçenekleri arasındaki dakika |
| `MAX_DAYS_AHEAD` | `60` | En fazla kaç gün sonrasına randevu alınabilir |
| `MAX_ACTIVE_PER_CUSTOMER` | `5` | Bir müşterinin aynı anda aktif randevu sayısı |
| `AUTO_CONFIRM` | `false` | `true` ise müşteri randevuları otomatik onaylanır |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@demo.com` / `admin123` | İlk yönetici hesabı |
| `SEED_PROFILE` | `kuafor` | Örnek veri profili: `kuafor`, `dis`, `spor`, `fizyo`, `diyetisyen` |
| `SEED_LANG` | `tr` | Örnek verilerin dili (`tr` / `en`) |
| `DEFAULT_LANG` | `SEED_LANG` ile aynı | Arayüzün açılış dili (`tr` / `en`). Ziyaretçi TR/EN düğmesiyle değiştirebilir |
| `DEMO_MODE` | geliştirmede `true` | Giriş ekranında demo hesapları gösterir |
| `LOG_TO_FILE` | `true` | İstek loglarını `logs/requests.log` dosyasına da yazar |

## API özeti

Tüm uçların açıklaması, örnek istek ve yanıtlarıyla birlikte **[docs/API.md](docs/API.md)** dosyasındadır.

| Method | Endpoint | Yetki | Açıklama |
| --- | --- | --- | --- |
| GET | `/api/health` | — | Sağlık kontrolü |
| GET | `/api/config` | — | İşletme ayarları |
| POST | `/api/auth/register` | — | Müşteri kaydı |
| POST | `/api/auth/login` | — | Giriş, token döner |
| GET | `/api/auth/me` | Giriş | Oturumdaki kullanıcı |
| GET | `/api/services` | — | Hizmetleri listele |
| GET | `/api/services/:id` | — | Hizmet detayı |
| POST | `/api/services` | Yönetici | Hizmet ekle |
| PATCH / PUT | `/api/services/:id` | Yönetici | Hizmet güncelle |
| DELETE | `/api/services/:id` | Yönetici | Hizmet sil |
| **POST** | **`/api/appointments`** | Giriş | **Randevu ekle** |
| **GET** | **`/api/appointments`** | Giriş | **Randevuları listele** (filtre, sayfalama, sıralama) |
| GET | `/api/appointments/search?keyword=` | Giriş | Anahtar kelimeyle arama |
| **GET** | **`/api/appointments/:id`** | Giriş | **Randevu detayı** |
| **PATCH / PUT** | **`/api/appointments/:id`** | Giriş | **Randevu güncelle** |
| **DELETE** | **`/api/appointments/:id`** | Yönetici | **Randevu sil** |
| GET | `/api/availability?serviceId=&date=` | — | Bir günün boş saatleri |
| GET | `/api/availability/days?serviceId=&days=` | — | Günlere göre boş saat sayısı |
| GET / PUT | `/api/business-hours` | — / Yönetici | Çalışma saatleri |
| GET | `/api/reports/summary` | Yönetici | Genel özet rapor |
| GET | `/api/reports/completed` | Yönetici | Tamamlanan randevu sayısı ve gelir |
| GET | `/api/reports/pending` | Yönetici | Bekleyen randevu sayısı |

Liste filtreleri: `status`, `date`, `from`, `to`, `serviceId`, `userId`, `search`, `page`, `limit`,
`sort` (`date`, `-date`, `createdAt`, `-createdAt`).

Hata yanıtları her zaman aynı biçimdedir:

```json
{
  "error": {
    "code": "SLOT_TAKEN",
    "message": "Seçilen saat dolu. Lütfen başka bir saat seçin."
  }
}
```

## Postman ile test

1. Sunucuyu başlatın: `npm start`
2. Postman'de **Import** ile `docs/postman/Randevu-Sistemi.postman_collection.json` dosyasını içe aktarın.
3. Koleksiyonda **Run** düğmesine basın. 33 istek sırayla çalışır; token ve id'ler otomatik olarak değişkenlere yazılır.

Koleksiyon klasörleri: Sistem → Kimlik doğrulama → Hizmetler → **Randevular (CRUD)** → Filtreleme/arama →
Raporlar → Hata senaryoları (400, 401, 403, 404, 409) → Temizlik. Her isteğin içinde durum kodu testleri vardır.

**Test ekran görüntüleri** (`docs/screenshots/postman/`):

| İşlem | Ekran görüntüsü |
| --- | --- |
| Randevu ekleme (POST) | ![Ekleme](docs/screenshots/postman/01-randevu-ekle.png) |
| Randevu listeleme (GET) | ![Listeleme](docs/screenshots/postman/02-randevu-listele.png) |
| Randevu detayı (GET /:id) | ![Detay](docs/screenshots/postman/03-randevu-detay.png) |
| Randevu güncelleme (PATCH) | ![Güncelleme](docs/screenshots/postman/04-randevu-guncelle.png) |
| Randevu silme (DELETE) | ![Silme](docs/screenshots/postman/05-randevu-sil.png) |
| Koleksiyonun tamamı (Runner) | ![Runner](docs/screenshots/postman/06-runner-sonuc.png) |

## Otomatik testler

```bash
npm test
```

42 test geçici bir veritabanında çalışır (gerçek verilere dokunmaz): kimlik doğrulama,
hizmet ve randevu CRUD işlemleri, çakışma, çalışma saati dışı, geçmiş tarih, yetki kontrolleri,
filtreleme, arama, raporlar ve 5 örnek veri profilinin tutarlılığı.

## Proje yapısı

```
randevu-sistemi/
├── server/
│   ├── src/
│   │   ├── server.js             # Giriş noktası: veritabanını hazırlar, sunucuyu başlatır
│   │   ├── app.js                # Express uygulaması, middleware sırası
│   │   ├── config.js             # Ortam değişkenleri
│   │   ├── routes/               # Endpoint tanımları (auth, services, appointments, index)
│   │   ├── controllers/          # İstekleri işleyen fonksiyonlar
│   │   ├── services/
│   │   │   └── availability.js   # Randevu kuralları: boş saat, çakışma, çalışma saati
│   │   ├── middleware/
│   │   │   ├── logger.js         # İstek loglama (konsol + logs/requests.log)
│   │   │   ├── validate.js       # Doğrulama (validation) middleware'i
│   │   │   ├── auth.js           # JWT doğrulama, rol kontrolü
│   │   │   ├── security.js       # Güvenlik başlıkları, istek sınırlama
│   │   │   └── errorHandler.js   # 404 ve merkezi hata yönetimi
│   │   ├── db/                   # Bağlantı, şema, örnek veri profilleri, sıfırlama
│   │   └── utils/                # Zaman, şifre, eşleme yardımcıları
│   └── tests/api.test.js         # Uçtan uca API testleri
├── client/                       # React arayüzü (Vite + Tailwind)
│   └── src/
│       ├── pages/                # Ana sayfa, randevu al, randevularım, giriş, yönetim
│       ├── components/           # Ortak bileşenler
│       ├── context/              # Oturum, dil, ayarlar, bildirimler
│       └── i18n.js               # Türkçe / İngilizce metinler
├── docs/
│   ├── PROJE_TANITIM.md          # Proje tanıtım dokümanı
│   ├── API.md                    # API dokümantasyonu
│   ├── postman/                  # Postman koleksiyonu
│   └── screenshots/              # Arayüz ve Postman ekran görüntüleri
├── .env.example
├── render.yaml                   # Render ile tek tıkla yayın
└── package.json
```

## Yayına alma (Render + Turso)

1. Projeyi GitHub'a yükleyin.
2. **(Önerilir) Turso:** [turso.tech](https://turso.tech) üzerinde bir veritabanı oluşturun, adresini
   (`libsql://...`) ve token'ını alın. Turso kullanılmazsa Render'ın ücretsiz planında veriler her
   yeniden başlatmada sıfırlanır ve örnek veriler tekrar yüklenir (demo için sorun değildir).
3. [Render](https://render.com) → **New → Web Service** → repoyu seçin:
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Environment: `NODE_VERSION=22`, `JWT_SECRET` (uzun rastgele metin), `DEMO_MODE=true`,
     varsa `TURSO_DATABASE_URL` ve `TURSO_AUTH_TOKEN`
4. Alternatif: **New → Blueprint** ile repodaki `render.yaml` dosyasını kullanın.

Ücretsiz planda servis bir süre kullanılmazsa uyku moduna geçer; ilk açılış yaklaşık 1 dakika sürebilir.

## Yönergeye uygunluk

**Zorunlu bölüm**

| Yönerge maddesi | Projedeki karşılığı |
| --- | --- |
| Aşama 1 — İhtiyaç analizi, veri modeli, API tasarımı | [docs/PROJE_TANITIM.md](docs/PROJE_TANITIM.md), [docs/API.md](docs/API.md) |
| Aşama 2 — Node.js + Express, klasör yapısı, routing | `server/src/routes/` altında kaynak bazlı router'lar |
| Aşama 3 — Ekleme, listeleme, detay, güncelleme, silme | `POST/GET/GET :id/PATCH/DELETE /api/appointments` (hizmetler için de aynı) |
| Aşama 3 — Logger middleware | `server/src/middleware/logger.js` (method, endpoint, zaman damgası, durum, süre) |
| Aşama 4 — Postman testleri | `docs/postman/` koleksiyonu + `docs/screenshots/postman/` |
| Teslim — Tanıtım dokümanı, README, test görüntüleri | Bu dosya, `docs/PROJE_TANITIM.md`, ekran görüntüleri |

**İsteğe bağlı bölüm (hepsi yapıldı)**

| Pratik | Projedeki karşılığı |
| --- | --- |
| Filtreleme, arama, sayfalama, sıralama | `?status=`, `?date=`, `/search?keyword=`, `?userId=`, `?page=&limit=`, `?sort=` |
| Validation middleware | `server/src/middleware/validate.js` — hatalı veride 400 + alan bazlı mesaj |
| Raporlama servisleri | `/api/reports/completed`, `/pending`, `/summary` |
| Kapsamlı dokümantasyon | `docs/API.md` (istek/yanıt örnekleri), otomatik testler, kullanım kılavuzu |

---

## English summary

**Appointment Booking System** — a full-stack booking app for small service businesses (barbers,
dental clinics, dietitians, physiotherapists, fitness studios). Switch the demo between five business
types with one setting: `SEED_PROFILE=barber | dental | gym | physio | dietitian`.

- **Customers** pick a service, see open time slots per day and book in a few taps; they can view and
  cancel their bookings. The UI is responsive and available in Turkish and English.
- **Admins** get a dashboard (today's schedule, pending approvals, monthly revenue, 7-day load),
  an appointment list with filters/search/pagination, walk-in booking, service management and weekly
  opening hours.
- **Backend:** Node.js + Express 5 REST API, JWT auth with roles, SQLite/Turso via `@libsql/client`,
  hand-written validation, logging and rate-limit middleware, double-booking protection inside a
  database transaction, business-timezone aware rules.
- **Quality:** 42 automated tests (`npm test`) and a Postman collection with 33 requests and
  47 assertions.

```bash
npm install && npm run build && npm start   # http://localhost:3000
```

Demo accounts: `admin@demo.com / admin123` (admin), `demo@demo.com / demo123` (customer).
Set `SEED_LANG=en` and `CURRENCY=USD` for English sample data.

---

Geliştiren: **İrfan Erdoğan** · [GitHub](https://github.com/sdark05) · Lisans: MIT
