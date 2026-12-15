# Profil Tabanlı Adaptif Hata Keşif Algoritması (PB-ABD)

Bu belge, **Webİzci** bitirme projesinin özgün akademik katkısı olan profil tabanlı adaptif hata keşif algoritmasının matematiksel tanımını ve sözde kodunu (pseudocode) içerir.

## 1. Önceliklendirme Formülü

Tarama sırasında keşfedilen her sayfa/alan $a \in A$ için adaptif test öncelik puanı $P(a) \in [0, 1]$ dört normalize bileşenin ağırlıklı toplamı olarak hesaplanır:

$$
P(a) = w_1 \cdot D(a) + w_2 \cdot V(a) + w_3 \cdot S(a) + w_4 \cdot U(a)
$$

Varsayılan ağırlıklar (Görev 42 ile sabitlenmiştir): $w_1 = 0.35,\; w_2 = 0.20,\; w_3 = 0.25,\; w_4 = 0.20$ ($\sum w_i = 1$).

| Bileşen | Sembol | Formül | Anlamı |
|---|---|---|---|
| Hata yoğunluğu | $D(a)$ | $\min\left(1,\; \frac{\text{bulgu}(a)}{\max(1,\; \text{maks\_bulgu})}\right)$ | Daha önce çok hata üreten alanlar daha fazla gizli hata barındırma eğilimindedir (hata kümelenmesi). |
| Profil çeşitliliği | $V(a)$ | $\frac{|\text{profiller}(a)|}{|K|}$ | Farklı sanal kullanıcı profillerinin ortaklaşa sorun yaşadığı alanlar yüksek etkilidir ($|K|=6$). |
| Önem derecesi | $S(a)$ | $\max_{f \in F(a)} \text{ağırlık}(f.\text{severity})$ | Kritik ($1.0$), Yüksek ($0.75$), Orta ($0.50$), Düşük ($0.25$), Bilgi ($0.10$). |
| Keşfedilmemişlik | $U(a)$ | $\frac{1}{1 + \text{ziyaret}(a)}$ | Henüz az test edilmiş alanlara keşif (exploration) şansı tanır; açgözlü takılmayı önler. |

## 2. Sözde Kod (Pseudocode)

```text
ALGORİTMA ProfilTabanlıAdaptifKeşif(başlangıçUrl, sayfalar, ilkBulgular, K_profiller, Bütçe)
  1. AlanİstatistikleriniBaşlat(sayfalar, ilkBulgular)
  2. yeniBulgular ← ∅
  3. WHILE Bütçe.kalanAdım > 0 VE Bütçe.kalanSüre > 0 VE tur < Bütçe.maksTur DO
  4.     alan ← argmax_{a ∈ Alanlar} P(a)
  5.     profil ← TamamlayıcıProfilSeç(alan, K_profiller)
  6.     durum ← SayfaDurumuÇıkar(alan.url)
  7.     senaryolar ← SenaryoÜret(LLM, durum, alan.bulgular, profil, Bütçe)
  8.     FOR senaryo IN senaryolar DO
  9.         IF Bütçe.dolduMu() THEN BREAK
 10.         bulgular ← SenaryoyuYürüt(alan.url, profil, senaryo, GüvenlikKısıtı)
 11.         AlanİstatistikleriniGüncelle(alan, profil, bulgular)   // Geri besleme
 12.         yeniBulgular ← yeniBulgular ∪ bulgular
 13.     END FOR
 14.     tur ← tur + 1
 15. END WHILE
 16. // Yanlış alarm azaltma: bulguları ikinci bir profil ile yeniden sına
 17. FOR bulgu IN SeçilenKritikBulgular(yeniBulgular) DO
 18.     IF Bütçe.dolduMu() THEN BREAK
 19.     doğrulamaProfili ← FarklıProfilSeç(bulgu.profil)
 20.     IF YenidenSına(bulgu, doğrulamaProfili) == DOĞRULANDI THEN
 21.         bulgu.doğrulamaSayısı ← bulgu.doğrulamaSayısı + 1
 22.     END IF
 23. END FOR
 24. RETURN BulgularıTekilleştir(yeniBulgular)
```

## 3. Değerlendirme Metrikleri (Faz 7)

Algoritma, aynı test siteleri ve aynı zaman/adım bütçesi altında şu temel yöntemlerle karşılaştırılacaktır:
1. **Sabit senaryolu test** (önceden tanımlı statik adımlar)
2. **Rastgele gezinen tarayıcı** (random crawler)
3. **Ablasyon (adaptasyon kapalı / tek profil)**
4. **Önerilen PB-ABD algoritması**
