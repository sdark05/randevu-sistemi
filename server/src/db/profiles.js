// Demo örnek veri profilleri. Sistem her işletmeye uygundur; bu profiller yalnızca
// ilk çalıştırmada yüklenen örnek hizmetleri, çalışma saatlerini ve randevuları belirler.
// Seçim: SEED_PROFILE=kuafor | dis | spor | fizyo | diyetisyen
//        (İngilizce: barber | dental | gym | physio | dietitian)

// [müşteri, hizmet sırası, gün, saat, durum, not anahtarı]
// gün: past2 = 2 açık gün önce, past1 = 1 açık gün önce, next1/next2/next3 = sonraki açık günler

export const PROFILES = {
  kuafor: {
    // 0 = Pazar ... 6 = Cumartesi
    hours: [
      { day: 0, open: false, from: '10:00', to: '16:00' },
      { day: 1, open: true, from: '09:00', to: '19:00' },
      { day: 2, open: true, from: '09:00', to: '19:00' },
      { day: 3, open: true, from: '09:00', to: '19:00' },
      { day: 4, open: true, from: '09:00', to: '19:00' },
      { day: 5, open: true, from: '09:00', to: '19:00' },
      { day: 6, open: true, from: '10:00', to: '17:00' },
    ],
    tr: {
      businessName: 'Mavi Makas',
      services: [
        ['Saç Kesimi', 'Yıkama ve fön dahil.', 30, 350],
        ['Sakal Tıraşı', 'Sıcak havlu ve ustura ile.', 20, 200],
        ['Saç + Sakal', 'Saç kesimi ve sakal tıraşı birlikte.', 50, 500],
        ['Saç Boyama', 'Tek renk. Uzun saçlarda süre uzayabilir.', 90, 1200],
        ['Çocuk Saç Kesimi', '12 yaş altı.', 25, 250],
        ['Cilt Bakımı', 'Temizlik, peeling ve maske.', 40, 600],
      ],
      notes: { a: 'Kahve tonları düşünüyorum.', b: 'Kızım için, 8 yaşında.' },
    },
    en: {
      businessName: 'Blue Scissors',
      services: [
        ['Haircut', 'Wash and blow-dry included.', 30, 30],
        ['Beard Shave', 'Hot towel and straight razor.', 20, 18],
        ['Haircut + Beard', 'Haircut and beard shave together.', 50, 42],
        ['Hair Coloring', 'Single color. Long hair may take longer.', 90, 95],
        ['Kids Haircut', 'Under 12.', 25, 20],
        ['Facial', 'Cleanse, exfoliation and mask.', 40, 50],
      ],
      notes: { a: 'Thinking about brown tones.', b: 'For my daughter, she is 8.' },
    },
    samples: [
      ['demo', 0, 'past2', '11:00', 'completed', null],
      ['w1', 2, 'past2', '14:00', 'completed', null],
      ['w2', 1, 'past1', '10:30', 'completed', null],
      ['w3', 3, 'past1', '13:00', 'cancelled', null],
      ['w4', 0, 'next1', '10:00', 'confirmed', null],
      ['demo', 2, 'next1', '12:00', 'pending', null],
      ['w1', 1, 'next1', '15:30', 'confirmed', null],
      ['w3', 3, 'next2', '11:00', 'confirmed', 'a'],
      ['demo', 4, 'next3', '14:00', 'pending', 'b'],
    ],
  },

  dis: {
    hours: [
      { day: 0, open: false, from: '10:00', to: '14:00' },
      { day: 1, open: true, from: '09:00', to: '18:00' },
      { day: 2, open: true, from: '09:00', to: '18:00' },
      { day: 3, open: true, from: '09:00', to: '18:00' },
      { day: 4, open: true, from: '09:00', to: '18:00' },
      { day: 5, open: true, from: '09:00', to: '18:00' },
      { day: 6, open: true, from: '10:00', to: '14:00' },
    ],
    tr: {
      businessName: 'Nova Diş Kliniği',
      services: [
        ['Muayene ve Kontrol', 'Genel ağız ve diş muayenesi, gerekirse röntgen.', 20, 750],
        ['Diş Taşı Temizliği', 'Diş taşı temizliği ve cila.', 40, 1500],
        ['Dolgu', 'Tek diş, estetik (beyaz) dolgu.', 45, 2000],
        ['Diş Beyazlatma', 'Klinikte ofis tipi beyazlatma.', 60, 4500],
        ['Kanal Tedavisi', 'Tek seans, ön dişler için.', 90, 6000],
        ['Çocuk Diş Muayenesi', '12 yaş altı, flor uygulaması dahil.', 20, 600],
      ],
      notes: { a: 'Sağ alt azı dişimde ağrı var.', b: 'Kızım için, ilk muayenesi.' },
    },
    en: {
      businessName: 'Nova Dental Clinic',
      services: [
        ['Check-up', 'General oral exam, X-ray if needed.', 20, 60],
        ['Scale & Polish', 'Tartar removal and polishing.', 40, 110],
        ['Filling', 'Single tooth, tooth-colored filling.', 45, 150],
        ['Teeth Whitening', 'In-office whitening.', 60, 350],
        ['Root Canal', 'Single session, front teeth.', 90, 550],
        ['Kids Check-up', 'Under 12, fluoride included.', 20, 50],
      ],
      notes: { a: 'Pain in my lower right molar.', b: 'For my daughter, her first visit.' },
    },
    // Cumartesi 10:00-14:00 olduğu için tüm saatler bu aralıkta seçildi.
    samples: [
      ['demo', 0, 'past2', '10:00', 'completed', null],
      ['w1', 1, 'past2', '11:00', 'completed', null],
      ['w2', 2, 'past1', '10:30', 'completed', null],
      ['w3', 3, 'past1', '12:00', 'cancelled', null],
      ['w4', 0, 'next1', '10:00', 'confirmed', null],
      ['demo', 2, 'next1', '11:00', 'pending', 'a'],
      ['w1', 1, 'next1', '12:30', 'confirmed', null],
      ['w3', 4, 'next2', '10:30', 'confirmed', null],
      ['demo', 5, 'next3', '11:30', 'pending', 'b'],
    ],
  },

  spor: {
    hours: [
      { day: 0, open: true, from: '10:00', to: '16:00' },
      { day: 1, open: true, from: '07:00', to: '22:00' },
      { day: 2, open: true, from: '07:00', to: '22:00' },
      { day: 3, open: true, from: '07:00', to: '22:00' },
      { day: 4, open: true, from: '07:00', to: '22:00' },
      { day: 5, open: true, from: '07:00', to: '22:00' },
      { day: 6, open: true, from: '09:00', to: '18:00' },
    ],
    tr: {
      businessName: 'Atlas Fitness Stüdyo',
      services: [
        ['Kişisel Antrenman', 'Birebir, programına göre antrenman.', 60, 900],
        ['Deneme Antrenmanı', 'İlk kez gelenler için tanışma seansı.', 30, 250],
        ['Pilates Reformer', 'Birebir reformer seansı.', 50, 750],
        ['Vücut Analizi', 'Ölçüm ve hedef belirleme görüşmesi.', 20, 300],
        ['Fonksiyonel Antrenman', 'Mobilite, denge ve kuvvet çalışması.', 45, 700],
        ['Partner Antrenmanı', 'İki kişi, aynı seansta.', 60, 1400],
      ],
      notes: { a: 'Dizimde eski bir sakatlık var.', b: 'Arkadaşımla birlikte geleceğiz.' },
    },
    en: {
      businessName: 'Atlas Fitness Studio',
      services: [
        ['Personal Training', 'One-on-one, tailored to your program.', 60, 70],
        ['Trial Session', 'Intro session for first-timers.', 30, 20],
        ['Reformer Pilates', 'One-on-one reformer session.', 50, 60],
        ['Body Assessment', 'Measurements and goal setting.', 20, 25],
        ['Functional Training', 'Mobility, balance and strength.', 45, 55],
        ['Partner Training', 'Two people, one session.', 60, 110],
      ],
      notes: { a: 'I have an old knee injury.', b: 'Coming with a friend.' },
    },
    // Pazar 10:00-16:00 olduğu için tüm saatler bu aralıkta seçildi.
    samples: [
      ['demo', 0, 'past2', '10:00', 'completed', null],
      ['w1', 2, 'past2', '14:00', 'completed', null],
      ['w2', 3, 'past1', '11:00', 'completed', null],
      ['w3', 0, 'past1', '13:00', 'cancelled', null],
      ['w4', 1, 'next1', '10:00', 'confirmed', null],
      ['demo', 0, 'next1', '12:00', 'pending', 'a'],
      ['w1', 4, 'next1', '14:30', 'confirmed', null],
      ['w3', 5, 'next2', '11:00', 'confirmed', 'b'],
      ['demo', 3, 'next3', '15:00', 'pending', null],
    ],
  },
};

PROFILES.fizyo = {
  hours: [
    { day: 0, open: false, from: '10:00', to: '14:00' },
    { day: 1, open: true, from: '08:00', to: '19:00' },
    { day: 2, open: true, from: '08:00', to: '19:00' },
    { day: 3, open: true, from: '08:00', to: '19:00' },
    { day: 4, open: true, from: '08:00', to: '19:00' },
    { day: 5, open: true, from: '08:00', to: '19:00' },
    { day: 6, open: true, from: '09:00', to: '13:00' },
  ],
  tr: {
    businessName: 'Denge Fizyoterapi',
    services: [
      ['İlk Değerlendirme', 'Hareket analizi ve kişiye özel tedavi planı.', 60, 1200],
      ['Fizyoterapi Seansı', 'Egzersiz ve manuel terapi.', 45, 900],
      ['Manuel Terapi', 'Eklem ve yumuşak doku mobilizasyonu.', 30, 750],
      ['Kinesio Bantlama', 'Ağrı ve destek amaçlı bantlama.', 20, 400],
      ['Spor Sakatlığı Rehabilitasyonu', 'Sakatlık sonrası sahaya dönüş programı.', 60, 1100],
      ['Postür Analizi', 'Duruş değerlendirmesi ve egzersiz önerileri.', 30, 600],
    ],
    notes: { a: 'Bel ağrısı, doktorum yönlendirdi.', b: 'Ön çapraz bağ ameliyatından 3 ay sonra.' },
  },
  en: {
    businessName: 'Balance Physiotherapy',
    services: [
      ['Initial Assessment', 'Movement analysis and a personal treatment plan.', 60, 95],
      ['Physio Session', 'Exercise and manual therapy.', 45, 75],
      ['Manual Therapy', 'Joint and soft tissue mobilization.', 30, 60],
      ['Kinesio Taping', 'Taping for pain relief and support.', 20, 30],
      ['Sports Injury Rehab', 'Return-to-sport program after injury.', 60, 90],
      ['Posture Analysis', 'Posture assessment and exercise advice.', 30, 50],
    ],
    notes: { a: 'Lower back pain, referred by my doctor.', b: 'Three months after ACL surgery.' },
  },
  // Cumartesi 09:00-13:00 olduğu için tüm saatler bu aralıkta seçildi.
  samples: [
    ['demo', 0, 'past2', '09:00', 'completed', null],
    ['w1', 1, 'past2', '10:30', 'completed', null],
    ['w2', 2, 'past1', '09:30', 'completed', null],
    ['w3', 4, 'past1', '11:00', 'cancelled', null],
    ['w4', 0, 'next1', '09:00', 'confirmed', null],
    ['demo', 1, 'next1', '10:30', 'pending', 'a'],
    ['w1', 3, 'next1', '12:00', 'confirmed', null],
    ['w3', 4, 'next2', '09:30', 'confirmed', 'b'],
    ['demo', 5, 'next3', '11:00', 'pending', null],
  ],
};

PROFILES.diyetisyen = {
  hours: [
    { day: 0, open: false, from: '10:00', to: '15:00' },
    { day: 1, open: true, from: '09:00', to: '18:00' },
    { day: 2, open: true, from: '09:00', to: '18:00' },
    { day: 3, open: true, from: '09:00', to: '18:00' },
    { day: 4, open: true, from: '09:00', to: '18:00' },
    { day: 5, open: true, from: '09:00', to: '18:00' },
    { day: 6, open: true, from: '10:00', to: '15:00' },
  ],
  tr: {
    businessName: 'Yeşil Tabak Beslenme Danışmanlığı',
    services: [
      ['İlk Görüşme ve Analiz', 'Beslenme alışkanlıkları, hedefler ve kişiye özel plan.', 60, 1500],
      ['Kontrol Görüşmesi', 'Haftalık takip, ölçüm ve liste güncellemesi.', 30, 750],
      ['Online Görüşme', 'Görüntülü görüşme ile takip. Bağlantı randevudan önce gönderilir.', 30, 700],
      ['Vücut Analizi', 'Yağ, kas ve su oranı ölçümü.', 20, 400],
      ['Sporcu Beslenmesi', 'Antrenman ve yarış dönemine göre beslenme planı.', 45, 1400],
      ['Çocuk ve Ergen Beslenmesi', 'Aile ile birlikte görüşme.', 45, 1200],
    ],
    notes: { a: 'Bu hafta tatildeydim, listeye tam uyamadım.', b: 'Online görüşme tercih ederim.' },
  },
  en: {
    businessName: 'Green Plate Nutrition',
    services: [
      ['First Consultation', 'Eating habits, goals and a personal plan.', 60, 110],
      ['Follow-up Visit', 'Weekly check-in, measurements and plan update.', 30, 55],
      ['Online Consultation', 'Video call follow-up. The link is sent before the visit.', 30, 50],
      ['Body Composition Analysis', 'Fat, muscle and water measurement.', 20, 30],
      ['Sports Nutrition', 'Nutrition plan for training and race periods.', 45, 100],
      ['Kids & Teens Nutrition', 'Consultation together with the family.', 45, 90],
    ],
    notes: { a: 'I was on holiday this week, couldn’t follow the plan fully.', b: 'I prefer an online consultation.' },
  },
  // Cumartesi 10:00-15:00 olduğu için tüm saatler bu aralıkta seçildi.
  samples: [
    ['demo', 0, 'past2', '10:00', 'completed', null],
    ['w1', 1, 'past2', '11:30', 'completed', null],
    ['w2', 3, 'past1', '10:30', 'completed', null],
    ['w3', 4, 'past1', '13:00', 'cancelled', null],
    ['w4', 1, 'next1', '10:00', 'confirmed', null],
    ['demo', 1, 'next1', '11:00', 'pending', 'a'],
    ['w1', 2, 'next1', '13:00', 'confirmed', 'b'],
    ['w3', 0, 'next2', '10:30', 'confirmed', null],
    ['demo', 3, 'next3', '12:00', 'pending', null],
  ],
};

const ALIASES = {
  kuafor: 'kuafor',
  barber: 'kuafor',
  dis: 'dis',
  dental: 'dis',
  spor: 'spor',
  gym: 'spor',
  fizyo: 'fizyo',
  fizyoterapi: 'fizyo',
  physio: 'fizyo',
  diyetisyen: 'diyetisyen',
  diyet: 'diyetisyen',
  dietitian: 'diyetisyen',
  nutrition: 'diyetisyen',
};

/** Geçersiz veya boş değerde varsayılan profil (kuafor) döner. */
export function resolveProfile(value) {
  return ALIASES[String(value || '').toLowerCase()] ?? 'kuafor';
}
