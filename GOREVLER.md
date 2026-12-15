# Bitirme Projesi: Yapay Zekâ Destekli Otonom Web Kalite ve Hata Denetim Sistemi

Kaynak: [Web_Kalite_Denetim_Bitirme_Projesi.docx](file:///c:/Users/serha/Desktop/Webİzci/Web_Kalite_Denetim_Bitirme_Projesi.docx)

---

## ✅ Onaylanan Kapsam (15.12.2026)

Kullanıcı yalnızca URL girer; sistem otomatik olarak:

| # | Özellik | İlgili faz |
|---|---------|-----------|
| 1 | 🔗 Kırık bağlantıları tespit eder | Faz 2 |
| 2 | 🎨 Görsel ve tasarımsal hataları bulur | Faz 3 |
| 3 | 📱 Mobil uyumluluğu kontrol eder | Faz 3 (+ Faz 4 mobil profil) |
| 4 | ⚡ Performans ve SEO analizi yapar | Faz 2 |
| 5 | 🤖 Sanal kullanıcılarla siteyi test eder | Faz 4 |
| 6 | 🧠 Yapay zekâyla yeni test senaryoları üretir | Faz 5 |
| 7 | 📊 Hataları önem derecesine göre sıralar ve çözüm önerisi sunar | Faz 6 |

> [!NOTE]
> "Çözüm önerisi", hatanın nedenini ve nasıl giderileceğini anlatan **metinsel rehberdir**. Raporda belirtilen "kod düzeltmesi üretmeyecek, siteyi değiştirmeyecek" sınırı korunur; öneri raporuna bu ayrım bir cümleyle eklenmelidir.

---

## 1. Dosya İncelemesi

### Güçlü yönler
- Amaç net: sadece URL ile, kaynak kod gerektirmeden denetim.
- Özgün katkı tanımlı: **profil tabanlı adaptif hata keşif algoritması**.
- Ölçülebilir değerlendirme metrikleri var (hata yakalama oranı, yanlış alarm, kapsam, süre).
- Kapsam dışı kalanlar ve etik sınır (izinli ortamlar) belirtilmiş.
- Hazır araçlar (Playwright, Lighthouse, axe-core) kullanıldığı için yapılabilir.

### Düzeltilmesi / eklenmesi gerekenler

| # | Sorun | Öneri |
|---|-------|-------|
| 1 | Başlıkta yazım hatası: **"WebKalite"** | "Web Kalite" olarak düzeltilmeli |
| 2 | **Literatür / benzer çalışmalar** bölümü yok | Lighthouse, axe, Mabl, Testim, Applitools, QA Wolf, browser-use, LLM tabanlı GUI test makaleleriyle karşılaştırma tablosu eklenmeli |
| 3 | **Değerlendirme için "doğru cevap" (ground truth) belirsiz** | Hataları bilinçli olarak eklenmiş (seeded bug) test siteleri oluşturulmalı; aksi halde yakalama/yanlış alarm oranı hesaplanamaz |
| 4 | Karşılaştırma yalnızca "sabit senaryolu testler" | En az 2 temel yöntem (baseline): sabit senaryo + rastgele gezinen tarayıcı (random crawler) |
| 5 | Algoritma sözel anlatılmış | Önceliklendirme formülü / sözde kod (pseudocode) olarak tanımlanmalı |
| 6 | Sayısal hedef yok | Örn. "seeded hataların ≥%80'i", "yanlış alarm ≤%15", "orta ölçekli site < 10 dk" |
| 7 | Kapsam tek kişi ve 5 ay için çok geniş | Chrome eklentisi ve bazı kullanıcı profilleri **opsiyonel (stretch goal)** olarak işaretlenmeli |
| 8 | Etik/hukuki konular kısa | robots.txt'e uyum, istek hızı sınırlama, sahiplik doğrulama (meta etiket/DNS), form gönderimi kısıtları |
| 9 | Zaman planı tablosu ve risk analizi yok | Gantt benzeri tablo + risk/önlem tablosu eklenmeli |
| 10 | Yapay zekâ seçimi belirsiz ("yerel model veya API") | Hem yerel (Ollama vb.) hem API destekleyen soyut bir LLM katmanı; maliyet ve gizlilik gerekçesi yazılmalı |

---

## 2. Teknoloji Yığını (onaylı) ve Mimari

| Alan | Teknoloji | Projedeki görevi |
|------|-----------|------------------|
| Frontend | Next.js + TypeScript | Panel, URL girişi, sonuç ekranları |
| Tasarım | Tailwind CSS + shadcn/ui | Hazır bileşenler (tablo, kart, sekme, grafik) |
| Backend | Node.js + NestJS | REST API, modüler yapı (Scan, Finding, Report, Persona) |
| Veritabanı | PostgreSQL | Taramalar, bulgular, kanıtlar |
| ORM | Prisma | Şema, migration, tip güvenli sorgular |
| Tarayıcı otomasyonu | Playwright | Gezinme, sanal kullanıcılar, ekran görüntüsü |
| Performans | Lighthouse | Core Web Vitals, SEO, best practices |
| Erişilebilirlik | axe-core | WCAG 2.1 AA denetimi |
| İş kuyruğu | BullMQ + Redis | Paralel tarama işçileri, yeniden deneme |
| Yapay zekâ | Ollama + isteğe bağlı API | Senaryo üretimi, ajan kararları, çözüm açıklamaları |
| Canlı ilerleme | SSE | NestJS `@Sse()` → panelde canlı tarama akışı |
| PDF | Playwright | Rapor sayfasını `page.pdf()` ile PDF'e çevirme |
| Dağıtım | Docker | Docker Compose: web, api, worker, postgres, redis, ollama |

```mermaid
flowchart LR
  UI["Next.js + shadcn/ui Panel"] -->|REST + SSE| API["NestJS API"]
  EXT["Chrome Eklentisi (opsiyonel)"] --> API
  API --> Q["İş Kuyruğu (BullMQ + Redis)"]
  Q --> W["Tarama İşçileri (Playwright)"]
  W --> TECH["Teknik Denetim Modülleri"]
  W --> VIS["Görsel Denetim + axe-core"]
  W --> PERS["Sanal Kullanıcı Ajanları"]
  PERS --> LLM["LLM Katmanı (yerel / API)"]
  W --> LH["Lighthouse"]
  W --> DB[("PostgreSQL")]
  W --> FS["Ekran Görüntüleri / İzler"]
  DB --> REP["Puanlama + PDF Rapor"]
```

---

## 3. Görev Listesi (22 hafta)

### Faz 0 — Hazırlık ve Literatür (Hafta 1–2)
- [ ] Öneri raporundaki düzeltmeleri yap (bkz. Bölüm 1)
- [ ] Literatür taraması: en az 10–15 kaynak (otomatik web testi, LLM ajanlı GUI testi, erişilebilirlik denetimi)
- [ ] Benzer araçlarla karşılaştırma tablosu
- [ ] Gereksinim dokümanı: fonksiyonel / fonksiyonel olmayan gereksinimler
- [ ] Hata taksonomisi: kategori (teknik, görsel, erişilebilirlik, UX) + önem derecesi (kritik/yüksek/orta/düşük)
- [ ] Sayısal başarı kriterlerini belirle ve danışmanla onayla

**Teslim:** Gereksinim dokümanı, literatür özeti, hata taksonomisi

### Faz 1 — Altyapı (Hafta 3–5)
- [x] Monorepo kurulumu (pnpm workspaces: `apps/web` (Next.js), `apps/api` (NestJS), `apps/worker` (BullMQ + Playwright), `packages/shared` (ortak tipler), `packages/db` (Prisma))
- [~] TypeScript, ESLint, Prettier, Git akışı, CI (GitHub Actions) — *ESLint eksik*
- [x] Docker Compose: PostgreSQL + Redis + Ollama
- [x] Veritabanı şeması (Prisma): `Scan`, `Page`, `Finding`, `Evidence`, `PersonaRun`, `Report`
- [x] İş kuyruğu (BullMQ) ve tarama işçisi iskeleti
- [x] Crawler: aynı alan adı sınırı, derinlik/sayfa limiti, robots.txt, hız sınırlama
- [x] Next.js panel iskeleti: URL girişi, tarama listesi
- [x] Canlı ilerleme (SSE)

**Kabul:** URL girilince sayfalar keşfedilip veritabanına kaydediliyor, panelde canlı görünüyor.
*(Kod hazır ve derleniyor; PostgreSQL + Redis ile uçtan uca test, Docker kurulduktan sonra yapılacak.)*

### Faz 2 — Teknik Denetimler (Hafta 6–8)
- [~] Kırık bağlantılar (4xx/5xx, zaman aşımı) — *site içi sayfalar için temel sürüm var; dış bağlantılar ve kaynaklar eksik*
- [ ] Uzantı ↔ Content-Type uyuşmazlığı
- [ ] HTTP/HTTPS: karışık içerik, HSTS, sertifika, HTTP→HTTPS yönlendirme
- [ ] Yönlendirme zinciri ve döngüleri
- [ ] Çerezler: `Secure`, `HttpOnly`, `SameSite` eksikleri
- [ ] Tarayıcı depolaması (localStorage/sessionStorage) incelemesi
- [ ] Konsol JavaScript hataları ve yakalanmamış istisnalar
- [ ] Başarısız API/XHR istekleri
- [ ] SEO: title, meta description, h1, canonical, alt, sitemap, robots
- [ ] Lighthouse entegrasyonu (performans, Core Web Vitals)
- [ ] Her bulgu için kanıt kaydı (istek/yanıt, konsol çıktısı, ekran görüntüsü)
- [ ] Modüller için birim testleri

**Kabul:** Her modül, hazırlanan test sayfasındaki ilgili hatayı yakalıyor.

### Faz 3 — Görsel ve Erişilebilirlik Denetimi (Hafta 9–10)
- [ ] Farklı viewport'larda (mobil/tablet/masaüstü) ekran görüntüsü
- [ ] DOM bounding-box analizi: yatay taşma, öğe örtüşmesi, ekran dışı öğeler
- [ ] Küçük dokunma hedefleri, okunamayan yazı boyutu
- [ ] axe-core entegrasyonu (WCAG 2.1 AA)
- [ ] Hatalı öğenin ekran görüntüsünde işaretlenmesi (highlight)
- [ ] (Opsiyonel) Çok modlu LLM ile ekran görüntüsü yorumlama

### Faz 4 — Sanal Kullanıcı Ajanları (Hafta 11–14)
- [ ] LLM soyutlama katmanı (yerel model + API, aynı arayüz)
- [ ] Sayfa durum özeti çıkarımı (etkileşimli öğeler, erişilebilirlik ağacı) — LLM'e gönderilecek kompakt format
- [ ] Eylem kümesi: tıkla, yaz, kaydır, geri, sekme (Tab), bekle
- [ ] Profil tanımları (parametrik):
  - [ ] Acemi (rastgele keşif, yanlış yerlere tıklama)
  - [ ] Sabırsız (kısa bekleme, çift tıklama, erken geri dönme)
  - [ ] Dikkatsiz (hatalı/boş form girişleri)
  - [ ] Mobil (dokunmatik, küçük ekran)
  - [ ] Klavye kullanıcısı (yalnızca Tab/Enter, odak takibi)
  - [ ] Yavaş bağlantı (ağ kısıtlama / throttling)
- [ ] Her profil için ayrı tarayıcı bağlamı (browser context) ve paralel çalıştırma
- [ ] Güvenlik kısıtları: ödeme/silme gibi yıkıcı eylemleri engelleme, izinli mod
- [ ] Ajan eylem izinin (trace) kaydı ve tekrar oynatma

**Kabul:** 6 profil aynı siteyi bağımsız gezip bulgularını kanıtlı kaydediyor.

### Faz 5 — Adaptif Test ve Özgün Algoritma (Hafta 15–17) ⭐
- [ ] Algoritmanın formal tanımı (sözde kod + formül). Örnek öncelik puanı:
  `öncelik(alan) = w1·hata_yoğunluğu + w2·profil_çeşitliliği + w3·önem + w4·keşfedilmemişlik`
- [ ] LLM ile sayfa yapısından test senaryosu üretimi
- [ ] Bulgu geldiğinde yeni senaryo planlama (geri besleme döngüsü)
- [ ] Hataları farklı profillerle yeniden sınama (doğrulama → yanlış alarmı azaltma)
- [ ] Bulgu tekilleştirme (aynı hatanın farklı sayfalarda tekrarı)
- [ ] Bütçe kontrolü (maks. adım, süre, LLM çağrı sayısı)

### Faz 6 — Puanlama, Raporlama ve Arayüz (Hafta 18–19)
- [ ] Kalite puanı formülü (kategori ağırlıklı, 0–100)
- [ ] Önem derecesi sıralaması (kritik → düşük; etkilenen sayfa/profil sayısıyla ağırlıklı)
- [ ] Çözüm önerisi üretimi: her hata türü için kural tabanlı şablon (ör. eksik `alt` → "görsele açıklayıcı alt metin ekleyin") + LLM ile bağlama özel açıklama ve ilgili kaynak (WCAG, MDN, web.dev) bağlantısı
- [ ] Panel: özet, kategori grafikleri, hata listesi (filtre/sıralama), kanıt görüntüleyici
- [ ] Profil bazlı sonuç sekmeleri
- [ ] PDF rapor üretimi (Playwright `page.pdf()` ile)
- [ ] (Opsiyonel) Chrome eklentisi: aktif sekmeyi tek tıkla denetime gönderme
- [ ] (Opsiyonel) Site sahipliği doğrulama

### Faz 7 — Deneysel Değerlendirme (Hafta 20–21)
- [ ] **Benchmark seti:** 3–5 test sitesi, her birine bilinen 20–40 hata ekle (seeded bugs); hata listesi = ground truth
- [ ] Gerçek dünya örneklemi: izinli / açık kaynak demo siteler (ör. OWASP Juice Shop, demo e-ticaret siteleri)
- [ ] Karşılaştırılacak yöntemler:
  - [ ] Sabit senaryolu test
  - [ ] Rastgele gezinen tarayıcı
  - [ ] Önerilen adaptif profil tabanlı yöntem
  - [ ] (Ablasyon) adaptasyon kapalı / tek profil
- [ ] Metrikler: yakalama oranı (recall), yanlış alarm oranı, kapsam (ziyaret edilen durum/öğe), süre, LLM maliyeti
- [ ] Her deneyi ≥3 kez çalıştır, ortalama ± std raporla
- [ ] Sonuç tabloları ve grafikler

### Faz 8 — Tez ve Sunum (Hafta 22 + süreç boyunca)
- [ ] Bitirme tezi: Giriş, Literatür, Yöntem, Sistem Tasarımı, Deneyler, Sonuç, Gelecek Çalışmalar
- [ ] Kurulum ve kullanım kılavuzu (README)
- [ ] Demo videosu (3–5 dk)
- [ ] Sunum slaytları + canlı demo provası

---

## 4. Zaman Çizelgesi

| Ay | Haftalar | Faz | Kilometre taşı |
|----|----------|-----|----------------|
| 1 | 1–5 | Hazırlık + Altyapı | Tarama iskeleti çalışıyor |
| 2 | 6–10 | Teknik + Görsel denetim | Statik denetim MVP'si |
| 3 | 11–14 | Sanal kullanıcı ajanları | 6 profil çalışıyor |
| 4 | 15–19 | Adaptif algoritma + Raporlama | Uçtan uca sistem |
| 5 | 20–22 | Değerlendirme + Tez | Deney sonuçları, tez teslimi |

## 5. Riskler ve Önlemler

| Risk | Önlem |
|------|-------|
| LLM maliyeti / yavaşlığı | Kompakt DOM özeti, önbellek, yerel model seçeneği, çağrı bütçesi |
| LLM'in kararsız/halüsinasyonlu çıktıları | JSON şema doğrulama, geçersiz eylemleri reddetme, yeniden sınama |
| Bot korumaları (CAPTCHA, WAF) | Kapsam dışı olarak belirt; yalnızca izinli siteler |
| Kapsamın taşması | Önce MVP (Faz 1–3), eklenti ve ek profiller opsiyonel |
| Değerlendirmenin zayıf kalması | Seeded-bug benchmark'ını erken (Faz 2'de) hazırlamaya başla |
| Hedef siteye zarar verme | Okuma ağırlıklı mod, yıkıcı eylem kara listesi, hız sınırlama |

> [!TIP]
> Benchmark test sitelerini Faz 2 sırasında hazırlamaya başlarsanız, her modülü geliştirirken aynı zamanda test edebilir ve Faz 7'de zaman kazanırsınız.
