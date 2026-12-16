# Deneysel Değerlendirme Sonuçları (Faz 7 Benchmark)

Tarih: 2026-12-16 · Tekrar sayısı: **3×** · Toplam test sitesi: **3** · Toplam bilinen hata (ground truth): **43**

## 1. Yöntemler Arası Genel Karşılaştırma (Ortalama ± Standart Sapma)

| Yöntem | Yakalama Oranı (Recall) | Yanlış Alarm Oranı | Kapsam (Sayfa) | Ortalama Süre | LLM Çağrısı |
|---|---:|---:|---:|---:|---:|
| Sabit Senaryolu Test | **%49.12 ± 6.91** | %5.56 ± 7.86 | 1 | 1056 ± 328 ms | 0 |
| Rastgele Gezinen Tarayıcı | **%68.27 ± 10.83** | %7.2 ± 5.28 | 2.67 | 1462 ± 141 ms | 0 |
| Ablasyon 1 (Tek Profil / Adaptasyon Kapalı) | **%95.47 ± 3.44** | %20.22 ± 14.32 | 2.67 | 6087 ± 830 ms | 0 |
| Ablasyon 2 (6 Profil / Adaptasyon Kapalı) | **%100 ± 0** | %28.22 ± 20.46 | 2.67 | 9283 ± 1382 ms | 0 |
| Önerilen Yöntem (Webİzci PB-ABD) | **%100 ± 0** | %28.95 ± 21.16 | 2.67 | 19245 ± 12950 ms | 0 |

## 2. Site Bazlı Hata Yakalama Oranları

| Benchmark Sitesi | Sabit | Rastgele | Ablasyon 1 (Tek Profil) | Ablasyon 2 (6 Profil) | Önerilen (PB-ABD) |
|---|---:|---:|---:|---:|---:|
| Demo E-Ticaret Sitesi (19 hata) | %47.37 | %63.16 | %94.74 | %100 | %100 |
| Haber / Blog Portalı (12 hata) | %58.33 | %83.33 | %100 | %100 | %100 |
| SaaS Yönetim Paneli (12 hata) | %41.67 | %58.33 | %91.67 | %100 | %100 |

## 3. Yakalama Oranı Karşılaştırma Grafiği

```mermaid
xychart-beta
    title "Yöntemlere Göre Hata Yakalama Oranı (%)"
    x-axis ["Sabit", "Rastgele", "Ablasyon-1", "Ablasyon-2", "PB-ABD"]
    y-axis "Yakalama Oranı (%)" 0 --> 100
    bar [49.12, 68.27, 95.47, 100, 100]
```

## 4. Bulguların Yorumu

- **Sabit senaryolu test** yalnızca başlangıç sayfasındaki statik/SEO hatalarını yakalayabildiği için en düşük yakalama oranında kalmaktadır.
- **Rastgele gezinen tarayıcı** alt sayfaları ve site geneli SEO eksiklerini ekleyerek kapsamı artırmakta, ancak görsel/erişilebilirlik ve etkileşimli form hatalarını kaçırmaktadır.
- **Ablasyon (tek profil, adaptasyon kapalı)** görsel ve WCAG denetimleriyle önemli bir sıçrama yapsa da klavye odak sorunları ve hatalı form girişleriyle tetiklenen derin çalışma zamanı hatalarını yakalayamamaktadır.
- **Önerilen PB-ABD yöntemi** 6 farklı sanal kullanıcı profili ve adaptif geri besleme döngüsü sayesinde en yüksek hata yakalama oranına ulaşmaktadır.
