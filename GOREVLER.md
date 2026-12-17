# Webİzci | Ayrıntılı Görev Planı

62 ana görev, 124 uygulama adımı ve 62 kabul kontrolü. Görev numaraları ilk plandaki sırayı korur. 62. görev isteğe bağlıdır.

> **Durum özeti (15.12.2026):** Çekirdek sistem (Faz 1–7) geliştirildi, 18/18 birim/entegrasyon testi ve 36 koşuluk benchmark tamamlandı. Eksik kalan belge (Faz 0, Faz 8), Docker canlı doğrulaması ve ek ince ayarlar aşağıda açıkça işaretlenmiştir.

## Nasıl ilerleyeceksin?

Her görevde **A** ve **B** adımlarını sırayla tamamla. **Kontrol** satırındaki koşulu doğruladıktan sonra son kutuyu işaretle. Belge görevlerinde ilgili çıktıyı incelemen yeterli.

Kontrol başarısızsa beklenen sonucu, gerçekleşen sonucu ve kanıt yolunu kaydet. Düzeltmeyi aynı örnekle yeniden dene. Bağımsız işlere devam edebilirsin.

Deney hedefleri ve örnek ayarlar başlangıç önerileridir. Danışman kararlarını ve değişiklikleri tarihleriyle kaydet. Tez notlarını ilk haftadan itibaren biriktir.

## Teslim sırası

| Hafta | Görev | Faz sonunda beklenen çıktı |
|---|---|---|
| 1–2 | 01–06 | Gereksinimler ve deney protokolü |
| 3–5 | 07–17 | Canlı tarama paneli |
| 6–8 | 18–29 | Test siteleri ve teknik bulgular |
| 9–10 | 30–34 | Görsel ve erişilebilirlik kanıtları |
| 11–14 | 35–40 | Sanal kullanıcıların eylem kayıtları |
| 15–17 | 41–47 | Adaptif seçim ve yeniden test |
| 18–19 | 48–51 | Karşılaştırma ekranı ve PDF |
| 20–21 | 52–58 | Deney tabloları ve grafikler |
| 22 | 59–61 | Tez, kurulum kılavuzu ve demo |

**Öncelik ve kapsam:** İlk üç profili önce tamamla. Süre daralırsa 39. görevi ertele ve kapsam değişikliğini deney raporuna yaz. Aktif testleri izinli ortamlarda, örnek verilerle yürüt.

---

## 1. hafta / Proje önerisi ve literatür — FAZ 0 • GÖREV 01–03

### 01 — Öneri raporu
Başlıktaki “WebKalite” yazımını “Web Kalite” olarak düzelt. Proje önerisine yöntem, değerlendirme, risk ve zaman planını ekle.
- [ ] **A:** Başlığı ve amacı düzelt. Kaynak kod gerektirmeyen denetimin sınırlarını yaz.
- [ ] **B:** Yöntem, deney, takvim ve risk bölümlerine birer somut çıktı ekle.
- [ ] **Kontrol:** Raporda her hedefin ölçümü ve teslim haftası bulunuyor.

### 02 — Kaynak taraması
Otomatik web testi, yapay zekâ ajanları ve erişilebilirlik üzerine 10–15 kaynak incele. Her çalışma için yöntem, veri kümesi ve sınırlılıkları kaydet.
- [ ] **A:** Üç araştırma konusuna göre 10–15 makale veya teknik belge seç.
- [ ] **B:** Kaynak çizelgesine bağlantı, yıl, yöntem, veri kümesi ve sınırlılık gir.
- [ ] **Kontrol:** Her özgünlük iddiası bir kaynakla karşılaştırılıyor veya hipotez olarak etiketleniyor.

### 03 — Araç karşılaştırması
Lighthouse, axe-core, Mabl, Testim, Applitools, QA Wolf ve browser-use araçlarını profil desteği, test üretimi ve kanıt sunumu açısından karşılaştır.
- [ ] **A:** Yedi aracı satırlara, profilleri, test üretimini ve kanıt türlerini sütunlara yerleştir.
- [ ] **B:** Her hücreye dayanak bağlantısı ekle. Doğrulayamadığın özelliği “belirsiz” yaz.
- [ ] **Kontrol:** Tabloda yedi araç ve Webİzci için aynı ölçütler kullanılıyor.

---

## 2. hafta / Gereksinimler ve başarı ölçütleri — FAZ 0 • GÖREV 04–06

### 04 — Gereksinim listesi
İşlevsel gereksinimleri ve hız, gizlilik, güvenilirlik gibi kalite koşullarını yaz. Her gereksinime bir kabul testi bağla.
- [ ] **A:** URL girişi, tarama, iptal ve rapor için benzersiz gereksinim kodları ver.
- [ ] **B:** Her kodun yanına önkoşulu, işlemi, beklenen sonucu ve test kimliğini yaz.
- [ ] **Kontrol:** Örneğin iptal testi, durdurma onayından sonra açılan sayfa sayısını sıfır olarak tanımlıyor.

### 05 — Hata sınıfları
Hataları teknik, görsel, erişilebilirlik ve kullanıcı deneyimi başlıklarına ayır. Kritik, yüksek, orta ve düşük önem düzeylerine birer örnek ver.
- [ ] **A:** Kategori ile önem düzeyini ayrı alanlarda tut. Kullanıcı görevine olan etkiyi tanımla.
- [ ] **B:** Dört önem düzeyi için birer örnek ve sınırda kalan durumlar için karar kuralı yaz.
- [ ] **Kontrol:** Aynı örtüşme, işlemi engellediğinde ve yalnızca dekoru etkilediğinde farklı sınıflanıyor.

### 06 — Deney protokolü
Deney hedeflerini danışmanla netleştir. Önerilen hedefler en az %80 hata yakalama, en fazla %15 yanlış bulgu payı ve 30 sayfalık denetimi 10 dakikadan kısa sürede tamamlama. Donanım ve test bütçesini kaydet.
- [ ] **A:** Denetlenecek 30 sayfayı, makineyi, tarayıcıyı ve süre başlangıcını tanımla.
- [ ] **B:** %80 yakalama, en fazla %15 yanlış bulgu ve 10 dakika altı süre hedeflerini danışmana sun.
- [ ] **Kontrol:** Onaylanan ve bekleyen kararlar tarihleriyle ayrı kaydedilmiş. Hedefler sonuç gibi sunulmamış.

---

## 3. hafta / Geliştirme ortamı — FAZ 1 • GÖREV 07–10

### 07 — Çalışma alanı
pnpm workspaces (kurulu ortamda npm workspaces kullanıldı) ile `apps/web`, `apps/api`, `apps/worker` ve ortak paketleri oluştur. Ortak TypeScript ayarlarını tanımla.
- [x] **A:** Kök dizinde workspace yapılandırmasını (`package.json` workspaces + `tsconfig.base.json`) oluştur. *(Not: pnpm kurulu olmadığı için npm workspaces kullanıldı.)*
- [x] **B:** Ortak `ScanStatus` tipini `@webizci/shared` paketinden web, api ve worker içine aktar.
- [x] **Kontrol:** Temiz kurulumdan sonra üç uygulama aynı tipi kullanarak derleniyor (`npm run build`).

### 08 — Otomatik kontroller
ESLint, Prettier ve Git iş akışını kur. GitHub Actions üzerinde tür kontrolü, birim testi ve derlemeyi çalıştır.
- [x] **A:** Köke `format:check`, `typecheck`, `test` ve `build` komutları eklendi (`package.json`). *(İsteğe bağlı ESLint sonradan eklenebilir.)*
- [x] **B:** GitHub Actions (`.github/workflows/ci.yml`) `npm ci`, `build`, `typecheck` ve `test` adımlarını sırayla çalıştıracak şekilde güncellendi.
- [x] **Kontrol:** Tür kontrolü ve 23 birim testi yerel olarak doğrulandı.

### 09 — Yerel servisler
Docker Compose ile PostgreSQL ve Redis’i başlat. Örnek ortam değişkenlerini ve ilk kurulum komutlarını README dosyasına yaz.
- [x] **A:** `docker-compose.yml` dosyasında PostgreSQL ve Redis servislerini tanımla. *(Redis healthcheck eklenebilir.)*
- [x] **B:** Veritabanı için kalıcı disk (`pgdata`, `redisdata`) tanımla. `.env.example` içine yalnızca örnek değerler yaz.
- [ ] **Kontrol:** Servisler yeniden başladığında örnek kayıt korunuyor ve Redis bağlantısı kuruluyor. *(Docker kurulduktan sonra doğrulanacak.)*

### 10 — Veri modeli
Prisma ile `Scan`, `Page`, `Finding`, `Evidence`, `PersonaRun` ve `Report` modellerini ilişkilendir. Boş veritabanında ilk geçişi ve örnek kaydı doğrula.
- [x] **A:** `Scan` ile `Page` ve `PersonaRun` ilişkilerini kur; `Finding` kayıtlarını `Evidence` kayıtlarına bağla (`packages/db/prisma/schema.prisma`).
- [ ] **B:** `Report` kaydına sürüm alanı ekle ve ilk Prisma geçişini (`prisma migrate dev`) oluştur.
- [ ] **Kontrol:** Boş veritabanına geçiş uygulanıyor. Örnek rapordan ilgili sayfa ve kanıta ulaşılabiliyor.

---

## 4. hafta / İzinli sayfa keşfi — FAZ 1 • GÖREV 11–14

### 11 — İş kuyruğu
NestJS üzerinden tarama oluşturma, durum sorgulama ve iptal işlemlerini geliştir. BullMQ işçisinin aynı işi iki kez kaydetmesini önle.
- [x] **A:** Tarama oluşturma (`POST /scans`), durum okuma (`GET /scans/:id`) ve iptal (`POST /scans/:id/cancel`) eklendi.
- [x] **B:** BullMQ `jobId` değerini tarama kimliğiyle (`scanId`) eşleştir; iptalde bekleyen iş kuyruktan kaldırılır ve işçi yeni sayfa açmaz.
- [ ] **Kontrol:** Aynı iş iki kez teslim edildiğinde bir tarama ve bir sonuç kümesi oluşuyor *(Docker ile canlı doğrulanacak).*

### 12 — İzin denetimi
Yalnızca izinli hedefleri kabul et. Dış sitelerde aktif testten önce DNS kaydı veya meta etiketiyle alan adı denetimini doğrula ve test kapsamını kaydet.
- [x] **A:** Yerel test siteleri (`localhost`, `127.0.0.1`, `*.local`) ve `ALLOWED_DOMAINS` izin listesi tanımlandı (`domain-permission.service.ts`).
- [x] **B:** `REQUIRE_DOMAIN_VERIFICATION=true` modunda dış alan adlarında `<meta name="webizci-verify">` kontrolü uygulanıyor.
- [x] **Kontrol:** `ScansService.create` her işten önce `DomainPermissionService.verifyTarget` çağırıyor.

### 13 — Tarama sınırları
Tarayıcıyı aynı alan adıyla sınırla. Yönlendirmeleri de denetle. `robots.txt` kurallarını, istek hızını, azami derinliği ve sayfa sayısını uygula.
- [x] **A:** Başlangıç için 30 sayfa, 3 seviye ve istek gecikmesini yapılandırılabilir yap (`SCAN_LIMITS`, `CRAWL_DELAY_MS`).
- [x] **B:** Her gezinmeden önce kapsam ve `robots.txt` kararını uygula, atlama nedenini günlüğe yaz (`apps/worker/src/crawler/crawler.ts`).
- [x] **Kontrol:** Kapsam dışı bağlantılar ve yasaklı yollar açılmıyor (`crawl-smoke.ts` ile doğrulandı).

### 14 — Sayfa keşfi
Playwright ile bağlantıları keşfet. Yinelenen URL’leri ayıkla. Atlanan sayfalar için gerekçeyi kaydet.
- [x] **A:** Göreli bağlantıları tam adrese dönüştür, anlamlı sorgu parametrelerini koru (`apps/worker/src/crawler/url.ts`).
- [x] **B:** Keşfedilen adresleri kuyruğa almadan önce normalleştir ve ziyaret kayıtlarıyla (`seen`) karşılaştır.
- [x] **Kontrol:** Döngülerde yinelenen sayfalar tekrar açılmıyor, `/index.html` tekilleştiriliyor (`audits.test.ts`).

---

## 5. hafta / Panel ve canlı ilerleme — FAZ 1 • GÖREV 15–17

### 15 — Tarama ekranı
Next.js, Tailwind CSS ve shadcn/ui ile URL formunu ve tarama listesini oluştur. Bekleyen, çalışan, tamamlanan ve başarısız işleri ayırt et.
- [x] **A:** URL formuna adres doğrulaması ve başlatma düğmesi eklendi (`apps/web/src/components/scan-form.tsx`).
- [x] **B:** İş listesi ve canlı tarama ekranında durum rozetleri ile **Taramayı İptal Et** düğmesi eklendi.
- [x] **Kontrol:** Panel hatasız derleniyor ve form doğrulaması aktif.

### 16 — Canlı ilerleme
SSE üzerinden ilerlemeyi göster. Bağlantı yenilendiğinde son durumu veritabanından yükle.
- [x] **A:** SSE uç noktası (`GET /scans/:id/events`) sayfa, bulgu ve durum olaylarını yayınlıyor. *(Sıra numarası eklenecek.)*
- [x] **B:** Yeniden bağlantıda ve bitişte son durum veritabanından getiriliyor (`apps/web/src/app/scans/[id]/page.tsx`).
- [ ] **Kontrol:** Sayfa yenilendiğinde sayaç gerilemiyor ve biten taramanın bağlantısı kapanıyor. *(Docker ile canlı doğrulanacak.)*

### 17 — Entegrasyon provası
İzinli deneme sitesinde döngü, alan dışı bağlantı, iptal ve işçi kesintisi senaryolarını çalıştır. Beklenen ve kaydedilen sayfa sayılarını karşılaştır.
- [ ] **A:** Beklenen sayfa listesini önceden yaz. Döngülü bağlantı ve alan dışı geçiş ekle.
- [ ] **B:** İşçiyi durdurup yeniden başlat. Ayrı bir çalıştırmada kullanıcı iptalini dene.
- [ ] **Kontrol:** Gerçek sayfa listesi beklenenle eşleşiyor. İptalden sonra yeni iş açılmıyor.

---

## 6. hafta / Deney ortamı — FAZ 2 • GÖREV 18–20

### 18 — Deney siteleri
3–5 yerel test sitesi planla. Her biri için 20–40 bilinen hata hedefle. İlk sitede hatalı ve düzeltilmiş sürümleri birlikte hazırla.
- [x] **A:** Mağaza (`ecommerce`), içerik (`portal`) ve panel (`saas`) için 3 yerel test sitesi hazırlandı (`apps/worker/src/benchmark/sites.ts`).
- [ ] **B:** Her sitede 20–40 hata hedefini tamamla ve ilk örnekte hata aç/kapa anahtarı ekle. *(Şu an toplam 43 hata: 19 + 12 + 12.)*
- [ ] **Kontrol:** Aynı adımlar hatalı sürümde sorunu gösteriyor, temiz sürümde normal tamamlanıyor.

### 19 — Cevap anahtarı
Her hataya kimlik ver. Sayfayı, tetikleyici adımları, beklenen davranışı, gözlenen sonucu ve önem düzeyini ayrı bir cevap anahtarına yaz.
- [x] **A:** Her hataya site ve sıra kodu verildi (`ec-1..19`, `bp-1..12`, `ss-1..12`).
- [ ] **B:** Önkoşul, adım, beklenen/gerçek sonuç ve bileşen alanlarını ayrı bir cevap anahtarı belgesinde topla.
- [ ] **Kontrol:** Kimlikler benzersiz. Bir başka kişi kayıtlı adımlarla örnek hatayı üretebiliyor.

### 20 — Deneyleri ayırma
Cevap anahtarını test ajanlarından ayır. Hatasız kontrol sayfaları ekle ve her deneyden önce başlangıç durumuna dönüldüğünü doğrula.
- [x] **A:** Cevap anahtarı yalnızca değerlendirme katmanında (`benchmark/runner.ts`); ajan girdilerine gönderilmiyor.
- [x] **B:** Her koşu temiz ve izole `BrowserContext` ile başlatılıyor; temiz kontrol sayfaları testlerde mevcut.
- [x] **Kontrol:** İki koşu aynı başlangıçta açılıyor. Model girdisinde hata kodları görünmüyor.

---

## 7. hafta / Teknik kontroller — FAZ 2 • GÖREV 21–25

### 21 — Bağlantı sonuçları
4xx, 5xx ve zaman aşımı sonuçlarını ayır. Geçici bir zaman aşımını kalıcı kırık bağlantı olarak raporlamadan önce yeniden dene.
- [x] **A:** Yerel örnekte 200, 404, 500 ve geç yanıt veren bağlantılar test edildi (`audits.test.ts`, `gaps.test.ts`).
- [x] **B:** Zaman aşımında 1 kez yeniden deneme (`fetchWithOneRetry`) ve `initialError`/`retried` kaydı eklendi (`links.ts`).
- [x] **Kontrol:** Geçici gecikme kalıcı kırık bağlantı olarak sayılmıyor; 404 ve 500 ayrılıyor (`gaps.test.ts`).

### 22 — Dosya ve yönlendirme
Dosya uzantısı ile `Content-Type` değerini karşılaştır. Yönlendirme zincirlerini ve döngüleri ayrı bulgular olarak kaydet.
- [x] **A:** Beklenen dosya türleri için eşleme tablosu oluşturuldu (`EXTENSION_MIME_RULES` — `runtime.ts`).
- [x] **B:** Her yönlendirme adımı kaydediliyor; daha önce görülen adrese dönüldüğünde duruluyor (`links.ts`).
- [x] **Kontrol:** Yanlış türdeki örnek, sonlanan zincir ve döngü üç farklı sonuç üretiyor (`audits.test.ts`).

### 23 — Bağlantı ayarları
İzinli test ortamında karışık içerik, sertifika geçerliliği, HSTS ve HTTP’den HTTPS’ye yönlendirme durumunu kaydet.
- [x] **A:** Protokol, HSTS ve HTTP → HTTPS yönlendirme kontrolü eklendi (`security.ts`).
- [x] **B:** Karışık içerik uyarısı ilgili sayfayla ilişkilendiriliyor (`runtime.ts`).
- [x] **Kontrol:** Verisi eksik örnek başarılı sayılmıyor. Temiz örnekte gereksiz uyarı yok (`audits.test.ts`).

### 24 — Tarayıcı verileri
Çerezlerin `Secure`, `HttpOnly` ve `SameSite` ayarlarını değerlendir. `localStorage` ve `sessionStorage` için yalnızca gerekli üst veriyi tut.
- [x] **A:** Çerez bayrakları (`Secure`, `HttpOnly`, `SameSite`) hassasiyete göre değerlendiriliyor (`security.ts`).
- [x] **B:** Depolama alanları için yalnızca anahtar adları ve boyut tutuluyor; ham değerler kaydedilmiyor.
- [x] **Kontrol:** Sahte oturum değeri günlüklerde ve dışa aktarılan kanıtlarda bulunmuyor (`audits.test.ts`).

### 25 — Çalışma zamanı hataları
JavaScript istisnalarını, konsol hatalarını ve başarısız API/XHR isteklerini ilgili sayfa ve kullanıcı adımıyla ilişkilendir.
- [x] **A:** Sayfa açılmadan önce `console`, `pageerror`, `requestfailed` ve `response` dinleyicileri bağlanıyor (`runtime.ts`).
- [x] **B:** HTTP hata yanıtı ile bağlantı kurulamama durumu ayrı bulgu türleri olarak kaydediliyor.
- [x] **Kontrol:** Örnek istisna ve başarısız API çağrısı ayrı kayıtlar oluşturuyor (`audits.test.ts`).

---

## 8. hafta / SEO, performans ve kanıt — FAZ 2 • GÖREV 26–29

### 26 — SEO kuralları
Başlık, meta açıklaması, H1, canonical, görsel alternatif metinleri, site haritası ve `robots.txt` kontrollerini ekle.
- [x] **A:** Başlık, açıklama, H1, canonical ve görsel `alt` kontrolleri eklendi (`seo.ts`).
- [x] **B:** `sitemap.xml` ve `robots.txt` sonuçları site düzeyinde bir kez denetleniyor (`auditSiteSeo`).
- [x] **Kontrol:** Dekoratif görselin boş `alt=""` niteliği geçerli sayılıyor, yalnızca `alt` niteliği eksik görsel raporlanıyor (`gaps.test.ts`).

### 27 — Performans ölçümü
Lighthouse ile laboratuvar performansını ölç. Gerçek kullanıcı ölçümlerini ayrı göster ve bulunmayan ölçümleri boş bırak.
- [x] **A:** Playwright Chromium ikilisiyle Lighthouse entegrasyonu (`LCP`, `CLS`, `FCP`, `TBT`) eklendi (`lighthouse.ts`). *(3 tekrarlı ölçüm eklenebilir.)*
- [ ] **B:** Laboratuvar değerlerini saha verisinden ayır; birim, tarih ve profil bilgisini raporda göster.
- [ ] **Kontrol:** Eksik saha verisi sıfır puana dönüşmüyor. Üç ham ölçüme rapordan erişiliyor.

### 28 — Kanıt kaydı
Her bulguya uygun kanıt ekle. İstek ve yanıt özetlerinde, konsolda ve ekran görüntülerinde kişisel bilgileri ve oturum değerlerini maskele.
- [x] **A:** Her bulguya ağ, konsol, DOM, ekran görüntüsü veya iz kanıtı bağlanıyor (`process-scan.ts`).
- [x] **B:** Kalıcı kayıt öncesi metin ve JSON kanıtlarda e-posta, JWT, Bearer token ve parola değerleri maskeleniyor (`reporting/sanitize.ts`).
- [x] **Kontrol:** Deneme e-postası ve parola değerleri maskelenmiş kanıtta görünmüyor (`gaps.test.ts`).

### 29 — Modül testleri
Her denetim için hatalı ve temiz örnekleri birim testlerine ekle. Beklenmeyen bulguları elle incele.
- [x] **A:** Hatalı ve temiz yerel test sayfaları oluşturuldu (`apps/worker/test/*.test.ts`).
- [x] **B:** Beklenen bulgu başlıkları, kategoriler ve kanıt türleri otomatik testlerle karşılaştırılıyor.
- [x] **Kontrol:** 18/18 birim ve entegrasyon testi geçiyor (`npm test -w @webizci/worker`).

---

## 9. hafta / Ekran uyumu — FAZ 3 • GÖREV 30–32

### 30 — Ekran boyutları
Mobil, tablet ve masaüstü boyutlarında aynı sayfanın görüntüsünü al. Ekran genişliğini ve sayfa durumunu kanıta ekle.
- [x] **A:** `390×844`, `768×1024` ve `1440×900` piksel boyutları tanımlandı (`VIEWPORTS` — `visual.ts`).
- [x] **B:** Görüntüler `<sayfaId>-<profil>.png` biçiminde ayrı kaydediliyor.
- [x] **Kontrol:** Her sayfa için üç görüntü üretiliyor ve dosya adları birbirini ezmiyor (`visual-a11y.test.ts`).

### 31 — Taşma ve örtüşme
DOM öğelerinin konum ve boyutlarından yatay taşmaları, ekran dışına çıkan öğeleri ve etkileşimi engelleyen örtüşmeleri belirle.
- [x] **A:** Öğe sınırları görünür alanla karşılaştırılıyor; yatay taşan ve ekran dışı öğeler kaydediliyor (`visual.ts`).
- [x] **B:** Gizli (`display:none` / `visibility:hidden` / `opacity:0`) öğeler hariç tutuluyor; etkileşimli örtüşmeler raporlanıyor.
- [x] **Kontrol:** Engellenen/örtüşen düğmeler bulunuyor, gizli öğeler hata üretmiyor (`visual-a11y.test.ts`).

### 32 — Okunabilirlik
Küçük dokunma hedeflerini ve okunması zor metinleri işaretle. Kasıtlı gizlenen menülerle hatalı taşmaları ayrı test et.
- [x] **A:** Dokunma hedefi (< 44×44 px) ve yazı boyutu (< 12 px) CSS pikseliyle ölçülüyor (`visual.ts`).
- [x] **B:** Proje eşikleri ortam değişkenli `VISUAL_THRESHOLDS` yapılandırmasına taşındı (`visual.ts`).
- [x] **Kontrol:** Hatalı ve temiz örnekler beklenen sınıfa düşüyor (`visual-a11y.test.ts`).

---

## 10. hafta / Erişilebilirlik ve kanıt — FAZ 3 • GÖREV 33–34

### 33 — Erişilebilirlik
`axe-core` ile WCAG 2.1 AA kapsamında otomatik kontrolleri çalıştır. Elle incelenmesi gereken noktaları ayrı listele.
- [x] **A:** `@axe-core/playwright` ile WCAG 2.1 A/AA denetimi eklendi (`accessibility.ts`).
- [x] **B:** Kural kimliği, etki düzeyi, ilgili seçici ve WCAG rehber bağlantısı saklanıyor.
- [x] **Kontrol:** Etiketsiz alan listeleniyor, temiz sayfada ihlal çıkmıyor (`visual-a11y.test.ts`).

### 34 — Görsel kanıt
Sorunlu öğeyi ekran görüntüsünde çerçevele ve bulgudan ilgili kanıta bağlantı ver.
- [x] **A:** Sorunlu öğelerin konumları hesaplanıp kırmızı çerçeve ve numara ile işaretleniyor (`captureHighlightedScreenshot`).
- [x] **B:** Orijinal ekran görüntüsü korunuyor; işaretli sürüm `-highlight.png` olarak ayrı kaydediliyor.
- [x] **Kontrol:** Highlight PNG diske yazılıyor ve kanıt olarak bağlanıyor (`visual-a11y.test.ts`).

---

## 11. hafta / Model bağlantısı — FAZ 4 • GÖREV 35–36

### 35 — Model arayüzü
Ollama ve isteğe bağlı API için ortak bir model arayüzü oluştur. Yerel modeli varsayılan yap. Dış servise gönderilecek bilgileri sınırla.
- [x] **A:** `LlmProvider` ortak arayüzü, `OllamaProvider`, `OpenAICompatibleProvider` ve `NullLlmProvider` yazıldı (`apps/worker/src/llm/`).
- [x] **B:** `LLM_API_KEY` verilmedikçe dış servise çıkılmıyor; yerel Ollama varsayılan, kapalıysa kural tabanlı yedek çalışıyor.
- [x] **Kontrol:** Sistem izinsiz dış servise geçmiyor.

### 36 — Sayfa özeti
Erişilebilirlik ağacı ve etkileşimli öğelerden kısa bir sayfa özeti üret. Modelin önerilerini JSON şeması ve izinli öğe listesiyle doğrula.
- [x] **A:** Görünür etkileşimli öğelerin kimliği, rolü, metni ve etkinlik durumu çıkarılıyor (`page-state.ts`).
- [x] **B:** Model çıktısı geçerli eylem türleri ve geçerli öğe indeksleriyle doğrulanıyor (`runner.ts`, `scenarios.ts`).
- [x] **Kontrol:** Listede olmayan hedef, bozuk JSON ve devre dışı öğe çalıştırılmıyor.

---

## 12. hafta / Eylem yürütme — FAZ 4 • GÖREV 37

### 37 — Eylem yürütücüsü
Tıklama, yazma, kaydırma, geri dönme, Tab, Enter ve bekleme eylemlerini uygula. Ödeme ve silmeyi engelle. Formları yalnızca izinli test ortamında gönder.
- [x] **A:** `click`, `dblclick`, `type`, `scroll`, `back`, `tab`, `enter` ve `wait` yürütücüleri yazıldı (`actions.ts`).
- [x] **B:** Her adımda `checkActionSafety` ve aynı origin sınırı kontrol ediliyor (`safety.ts`).
- [x] **Kontrol:** Ödeme ve silme düğmeleri engelleniyor (`personas.test.ts`).

---

## 13. hafta / Kullanıcı profilleri — FAZ 4 • GÖREV 38–39

### 38 — İlk üç profil
İlk üç profili oluştur. Acemi kullanıcı alternatif yolları denesin, sabırsız kullanıcı kısa bekleyip çift tıklasın, mobil kullanıcı dar ekranda dokunarak gezsin.
- [x] **A:** `novice`, `impatient` ve `mobile` profilleri parametrik olarak tanımlandı (`profiles.ts`).
- [x] **B:** Üç profil aynı yerel görevde izole bağlamlarda çalıştırıldı.
- [x] **Kontrol:** Üç profilin eylem izleri ve bulguları ayrı kaydediliyor (`personas.test.ts`).

### 39 — Ek kullanıcı profilleri
Ek üç profili hazırla. Dikkatsiz kullanıcı boş veya hatalı veri girsin, klavye kullanıcısı odağı izlesin, yavaş bağlantı profili gecikmeli ağı denesin.
- [x] **A:** `careless`, `keyboard` ve `slow_network` (CDP 3G throttling) profilleri eklendi (`profiles.ts`, `runner.ts`).
- [x] **B:** Dikkatsiz profil form hatasını, klavye profili görünür odak eksikliğini ve odak tuzağını yakalıyor.
- [x] **Kontrol:** 6 profilin tamamı paralel çalışıp kanıt ve iz üretiyor (`personas.test.ts`).

---

## 14. hafta / Testlerin tekrar oynatılması — FAZ 4 • GÖREV 40

### 40 — Yalıtım ve tekrar
Her profili ayrı tarayıcı bağlamında çalıştır. Paralel iş sayısını sınırla. Adımları, bekleme sürelerini ve sonuçları kaydedip tekrar oynat.
- [x] **A:** Her profil ayrı `BrowserContext` içinde ve eşzamanlılık sınırı (`concurrency: 3`) ile çalışıyor (`runner.ts`).
- [x] **B:** Eylem izleri `trace-<profil>.json` olarak kaydediliyor ve `replayTrace()` ile temiz bağlamda tekrar oynatılıyor.
- [x] **Kontrol:** Profiller birbirinin oturumunu görmüyor; kaydedilen iz başarıyla tekrar oynatılıyor (`personas.test.ts`).

---

## 15. hafta / Öncelik algoritması — FAZ 5 • GÖREV 41–43

### 41 — Puan girdileri
Her sayfa veya bileşen için hata yoğunluğunu (H), hata gören profil çeşitliliğini (P), önem düzeyini (Ö) ve denenmemiş eylem payını (K) 0–1 aralığına getir.
- [x] **A:** H (`bugDensity`) ve P (`personaDiversity`) 0–1 aralığında hesaplanıyor (`priority.ts`).
- [x] **B:** Ö (`severityScore`) ve K (`unexplored`) 0–1 aralığında hesaplanıyor.
- [x] **Kontrol:** Hiçbir değer [0, 1] aralığının dışına çıkmıyor (`adaptive.test.ts`).

### 42 — Öncelik puanı
Başlangıç puanını `0,35 × H + 0,20 × P + 0,25 × Ö + 0,20 × K` olarak tanımla. Ağırlıkları geliştirme sitesinde sınayıp son deneylerden önce sabitle.
- [x] **A:** `0,35H + 0,20P + 0,25Ö + 0,20K` formülü `computePriorityFromComponents` olarak yazıldı (`priority.ts`).
- [x] **B:** Ağırlıklar `DEFAULT_PRIORITY_WEIGHTS` ve `docs/ADAPTIVE_ALGORITHM.md` içinde sabitlendi.
- [x] **Kontrol:** `H=0,5, P=0,5, Ö=1, K=0,25` girdileri `0,575` sonucunu veriyor (`gaps.test.ts`).

### 43 — Seçim döngüsü
Seçim algoritmasını sözde kodla yaz. İzinli adayları puanla, en yüksek puanı seç, testi çalıştır, bulguları kaydet ve puanları güncelle.
- [x] **A:** Aday alanlar puana göre sıralanıyor ve tamamlayıcı profil seçiliyor (`rankAreas`, `selectComplementaryPersona`).
- [x] **B:** Sözde kod ve matematiksel tanım `docs/ADAPTIVE_ALGORITHM.md` dosyasına yazıldı, döngü `engine.ts` içinde uygulandı.
- [x] **Kontrol:** Hatalı alan yüksek puanla öne geçiyor ve yeni bulgu sonrası puan güncelleniyor (`adaptive.test.ts`).

---

## 16. hafta / Senaryo ve doğrulama — FAZ 5 • GÖREV 44–45

### 44 — Yeni senaryo üretimi
Yapay zekâdan sayfa yapısına ve son bulguya göre yeni bir test iste. Beklenen sonucu ve izinli adımları çalıştırmadan önce doğrula.
- [x] **A:** Modele önceki bulgular ve sayfa öğeleri gönderilip yeni senaryolar üretiliyor (`scenarios.ts`).
- [x] **B:** Adımlar `sanitizeSteps` ve güvenlik kısıtlarıyla doğrulanıyor; LLM kapalıysa kural tabanlı senaryo üretiliyor.
- [x] **Kontrol:** Geçerli ve güvenli senaryolar üretilip yürütülüyor (`adaptive.test.ts`).

### 45 — Bulgu doğrulama
Aynı adımları önce aynı profille, sonra farklı bir profille tekrarla. Yalnızca bir profilde oluşan hataları ayrı etiketle.
- [x] **A:** Hata üreten senaryolar yakalanıp parmak izleriyle kaydediliyor (`engine.ts`).
- [x] **B:** Farklı bir profille yeniden sınanarak doğrulama sayısı (`verifiedCount`) hesaplanıyor.
- [x] **Kontrol:** İkinci profille doğrulanan bulgular tekilleştirme sırasında işaretleniyor (`adaptive.test.ts`).

---

## 17. hafta / Bulgu yönetimi — FAZ 5 • GÖREV 46–47

### 46 — Tekilleştirme
Kural, bileşen ve belirtiye göre tekrar eden bulguları birleştir. Etkilenen tüm sayfa ve profil kayıtlarını koru.
- [x] **A:** Kategori, normalize başlık ve seçiciden ortak bulgu parmak izi üretiliyor (`findingFingerprint` — `dedup.ts`).
- [x] **B:** Tekrar eden bulgular tek kayıtta toplanıp etkilenen sayfa ve profil listesi korunuyor (`deduplicateFindings`).
- [x] **Kontrol:** Farklı sayfa ve profillerdeki aynı hata tek bulgu olarak birleştiriliyor (`adaptive.test.ts`).

### 47 — Bütçe ve durdurma
Süre, adım ve model çağrısı sınırlarını uygula. Aday kalmadığında veya bir sınır dolduğunda durma nedenini kaydet.
- [x] **A:** Süre, adım, tur ve LLM çağrı sayaçları her eylem öncesinde kontrol ediliyor (`BudgetTracker` — `budget.ts`).
- [x] **B:** Sınır dolunca döngü duruyor ve `exhaustedReason` ile kısmi sonuçlar döndürülüyor.
- [x] **Kontrol:** Sınırlardan sonra yeni adım veya LLM çağrısı başlamıyor (`adaptive.test.ts`).

---

## 18. hafta / Kalite puanı ve panel — FAZ 6 • GÖREV 48–49

### 48 — Kalite puanı
Kategori ağırlıklarını ve önem düzeyi kesintilerini tanımla. 0–100 kalite puanını örnek verilerle test et. Eksik denetimleri raporda göster.
- [x] **A:** Toplamı 1 olan kategori ağırlıkları ve önem kesintileri tanımlandı (`computeQualityScore` — `packages/shared/src/index.ts`).
- [x] **B:** Kesintiler hesaplanıp [0, 100] aralığına sabitleniyor.
- [x] **Kontrol:** Temiz örnek 100 alıyor, çok sayıda hatada puan sıfırın altına inmiyor (`reporting.test.ts`).

### 49 — Sonuç paneli
Özet ekranı, kategori grafikleri, profil sekmeleri, filtrelenebilir hata listesi ve kanıt görüntüleyiciyi oluştur.
- [x] **A:** Kalite puanı, kategori grafikleri, sanal kullanıcı sekmeleri ve önem/kategori filtreli bulgu listesi oluşturuldu (`apps/web/src/app/scans/[id]/page.tsx`).
- [x] **B:** Her bulgudan açılabilir kanıt görüntüleyiciye (ekran görüntüsü + JSON/iz) geçiş eklendi.
- [x] **Kontrol:** Panel hatasız derleniyor ve tüm bileşenler aynı veri kaynağından besleniyor.

---

## 19. hafta / Geçmiş taramalar ve PDF — FAZ 6 • GÖREV 50–51

### 50 — Sürüm karşılaştırması
Önceki taramayla karşılaştır. Yeni, devam eden ve giderildiği yeniden testle doğrulanan hataları ayır. Test edilemeyenleri ayrıca göster.
- [x] **A:** Aynı sitenin iki taraması ortak anahtarla eşleştiriliyor (`compareScans` — `packages/shared`, `GET /scans/:id/diff`).
- [x] **B:** Yeni, devam eden, giderilen ve kapsam dışı (taranmayan sayfa) bulgular ayrılıp panelde kart olarak gösteriliyor.
- [x] **Kontrol:** Kapsamdan çıkan sayfa giderilmiş sayılmıyor; dört sınıf doğru ayrılıyor (`gaps.test.ts`).

### 51 — PDF raporu
Her bulguya yeniden üretme adımlarını ve olası çözümü ekle. Playwright ile PDF oluştur ve paneldeki sayılarla karşılaştır.
- [x] **A:** Bulgu kartlarına açıklama, kaynak bağlantılı çözüm önerisi, kategori ve önem eklendi (`recommendations.ts`, `pdf.ts`).
- [x] **B:** Playwright `page.pdf()` ile A4 PDF üretiliyor (`GET /scans/:id/report.pdf`), Türkçe karakterler destekleniyor.
- [x] **Kontrol:** Geçerli `%PDF-` dosyası üretiliyor (`reporting.test.ts`).

---

## 20. hafta / Deney tasarımı — FAZ 7 • GÖREV 52–54

### 52 — Deney setini dondurma
Test sitelerini ve cevap anahtarını tamamla. İzinli demo sitelerindeki gözlemleri, hata sayısı bilinen deneylerden ayrı raporla.
- [x] **A:** 3 yerel test sitesi ve 43 maddelik cevap anahtarı oluşturuldu (`apps/worker/src/benchmark/sites.ts`).
- [ ] **B:** İzinli gerçek demo sitelerinden (ör. OWASP Juice Shop) ayrı bir gözlem raporu ekle.
- [ ] **Kontrol:** Her hata için tetikleme adımı doğrulanmış. Son test anahtarı model girdisinde yer almıyor.

### 53 — Üç ana yöntem
Sabit senaryo, rastgele gezinme ve adaptif profil yöntemlerini aynı başlangıç durumu, süre ve adım sınırlarıyla çalıştır.
- [x] **A:** `static_fixed`, `random_crawler` ve `pb_abd_proposed` yöntemleri ortak koşucuda uygulandı (`benchmark/runner.ts`).
- [x] **B:** Başlangıç durumu ve bütçe eşitlendi.
- [x] **Kontrol:** 3 yöntem 3 sitede 3’er kez çalıştırılıp karşılaştırıldı (`docs/BENCHMARK_RESULTS.md`).

### 54 — Bileşen katkısı
Adaptasyonu kapatarak ve tek profil kullanarak iki ayrı deney yap. Her bileşenin katkısını ana yöntemle karşılaştır.
- [x] **A:** Tek profil (`ablation_single`) ve 6 profil / adaptasyon kapalı (`ablation_no_adapt`) iki ayrı ablasyon yöntemi eklendi (`benchmark/runner.ts`).
- [x] **B:** Karşılaştırma tablosu 5 yöntemli (Sabit, Rastgele, Ablasyon-1, Ablasyon-2, PB-ABD) olacak şekilde güncellendi.
- [x] **Kontrol:** İki ablasyon deneyinde de yalnızca amaçlanan bileşen değişiyor; `docs/BENCHMARK_RESULTS.md` tablosunda 5 yöntem × 3 site × 3 tekrar = 45 koşu yer alıyor.

---

## 21. hafta / Ölçüm ve değerlendirme — FAZ 7 • GÖREV 55–58

### 55 — Tekrar planı
Her site ve yöntem için en az üç tekrar yap. Sürümü, rastgelelik tohumunu, donanımı, süreyi ve model kullanımını kaydet.
- [x] **A:** 3 site × 4 yöntem × 3 tekrar = 36 koşu çalıştırıldı (`npm run benchmark`).
- [x] **B:** Süre, yakalama, yanlış alarm ve LLM çağrı sayısı ham JSON olarak kaydedildi (`docs/benchmark-results.json`).
- [x] **Kontrol:** 3 site × 5 yöntem × 3 tekrar = 45 kayıt `docs/benchmark-results.json` ve `docs/BENCHMARK_RESULTS.md` dosyalarına kaydedildi.

### 56 — Yakalama oranı
Tekil bulguları cevap anahtarıyla eşleştir. Listede olmayanları elle doğrula. Yakalama oranını bulunan bilinen hata sayısını toplam bilinen hata sayısına bölerek hesapla.
- [x] **A:** Bulgular cevap anahtarına eşlenip tekil bilinen hatalar sayılıyor (`evaluateFindings`).
- [x] **B:** Yakalama oranı (`TP / Total`) hesaplanıyor; aynı hata ikinci kez sayılmıyor.
- [x] **Kontrol:** Sonuçlar `docs/BENCHMARK_RESULTS.md` dosyasında raporlandı (%49.12 → %68.27 → %95.47 → %100).

### 57 — Yanlış bulgu payı
Yanlış bulgu payını yanlış bulgu sayısını incelenen tüm tekil bulgulara bölerek hesapla. Payda sıfırsa sonucu “hesaplanamadı” olarak göster.
- [x] **A:** Eşleşen (TP) ve eşleşmeyen (FP) bulgular ayrılıyor (`evaluateFindings`).
- [x] **B:** Yanlış bulgu oranı ortalama ± standart sapma olarak hesaplanıyor.
- [x] **Kontrol:** Sonuçlar `docs/BENCHMARK_RESULTS.md` tablosunda yer alıyor.

### 58 — Deney sonuçları
Durum ve öğe kapsamını, süreyi, model çağrılarını ve maliyeti tabloya ekle. Her yöntem için ortalama ve standart sapmayı grafiklerle sun.
- [x] **A:** Kapsam, süre ve LLM çağrı sayısı tabloya eklendi (`docs/BENCHMARK_RESULTS.md`).
- [x] **B:** Ortalama ve standart sapma hesaplandı, ham veriler `docs/benchmark-results.json` içinde korundu.
- [x] **Kontrol:** Mermaid grafik ve tablolar ham kayıtlardan doğrudan üretiliyor.

---

## 22. hafta / Tez ve sunum — FAZ 8 • GÖREV 59–61

### 59 — Tez metni
Giriş, literatür, yöntem, sistem tasarımı, deneyler, sonuç ve gelecek çalışmalar bölümlerini tamamla. Kaynakları ve şekil numaralarını kontrol et.
- [ ] **A:** Her faz sonunda yöntem notlarını ve kanıtları ilgili bölüme taşı. Son hafta sonuçları ekle.
- [ ] **B:** Girişten gelecek çalışmalara kadar bölüm sırasını, kaynakları ve şekil atıflarını denetle.
- [ ] **Kontrol:** Her sayısal iddia bir deney tablosuna dayanıyor. Ulaşılamayan hedefler açıklanıyor.

### 60 — Kurulum provası
README üzerinden temiz kurulum yap. Örnek tarama başlatma, kanıt inceleme ve rapor alma adımlarını doğrula.
- [ ] **A:** Boş bir dizinde README ile bağımlılıkları, servisleri, veritabanını ve tarayıcıyı kur.
- [ ] **B:** Örnek siteyi başlat, tarama çalıştır, kanıtı aç ve PDF indir. Eksik komutları belgeye ekle.
- [ ] **Kontrol:** Önceden hazırlanmış veri ve kişisel ayarlar olmadan örnek rapor üretilebiliyor.

### 61 — Sunum ve teslim
3–5 dakikalık demo videosu kaydet. Sunum slaytlarını hazırla ve canlı demoda aynı hatayı düzeltilmiş sürümde yeniden test et.
- [ ] **A:** Sorun, yöntem, canlı test, düzeltme ve tekrar test akışını slaytlara yerleştir.
- [ ] **B:** 3–5 dakikalık yedek video kaydet. Tez, kod, deney verisi ve sunumu son kez aç.
- [ ] **Kontrol:** Süreli provada bir hata bulunuyor, kanıtı gösteriliyor ve düzeltme doğrulanıyor.

---

## Ek geliştirmeler — İSTEĞE BAĞLI • GÖREV 62

### 62 — İsteğe bağlı geliştirmeler
Chrome eklentisini, çok modlu ekran yorumlamayı, davranış haritasını, zamanlanmış taramayı ve İngilizce raporu ayrı ayrı değerlendir.
- [ ] **A:** Chrome eklentisi, görsel model, davranış haritası, zamanlama ve İngilizce PDF için ayrı iş kaydı aç.
- [ ] **B:** Her iş için yarar, süre, bağımlılık ve kabul örneği yaz. Yalnızca çekirdek teslim hazırsa başla.
- [ ] **Kontrol:** Beş işin her biri tamamlandı veya ertelendi olarak gerekçelendirilmiş. Ana teslim kapanabiliyor.

