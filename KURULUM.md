# Otel360 — Sunum Kurulumu

## Gereksinim

- Node.js 20 veya üzeri
- Sunum sırasında boş olması gereken port: `3000`
- Gemini Vision canlı analizi için internet; sunum yedeği için internet gerekmez

## İlk kurulum

PowerShell'i proje klasöründe açın:

```powershell
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run build
```

Bu işlemler yalnız ilk kurulumda veya kaynak kod değiştiğinde gerekir.

## Sunum günü

```powershell
npm start
```

Tarayıcıdan <http://127.0.0.1:3000/genel-bakis> adresini açın. Sunumdan önce üst sağdaki **Demoyu sıfırla** düğmesine basarak başlangıç verisini geri getirin.

## Önerilen 7–10 dakikalık akış

1. **Genel Bakış:** Oda doluluğu, açık talepler, stok ve otopark KPI'larını gösterin.
2. **Misafir Mobil:** Deniz Yılmaz için mobil check-in yapın. OPERA PMS simülasyon kaydını ve aktif dijital anahtarı gösterin.
3. **Dijital Anahtar:** `NFC ile kapıyı aç` düğmesine basın. Bunun gerçek donanım değil, kilit entegrasyonu öncesi simülasyon olduğunu belirtin.
4. **Misafir Talebi:** `2 Havlu` talebini gönderin. Resepsiyon ekranında talebi işleme alıp tamamlayın.
5. **Adisyon & Stok:** Varsayılan `Izgara Köfte ×2` adisyonunu oluşturun ve teslim edin. Kıyma 360 g, soğan 60 g, galeta unu 30 g ve baharat 10 g düşümünü gösterin.
6. **Akıllı Otopark:** Hazır kamera karesinde `Gemini ile analiz et` düğmesine basın. `34 OTL 360` plakasının, araç bilgisinin ve atanan yerin kaydını gösterin. İnternet/API sorunu varsa sistemin açıkça etiketlenmiş sunum yedeğine geçtiğini belirtin. Ardından araç çıkışıyla yerin boşaldığını gösterin.
7. **Genel Bakış:** Değişen KPI ve olay akışını tekrar açın.

## Demo verisini komutla sıfırlama

Arayüz açılamıyorsa başlangıç verisi şu komutla yeniden kurulabilir:

```powershell
npm run db:seed
```

## Sorun giderme

| Belirti | Çözüm |
|---|---|
| `Port 3000 kullanımda` | O portu kullanan uygulamayı kapatın veya `npm start -- --port 3100` kullanın. |
| Veritabanı bulunamadı | `npm run db:push` ve ardından `npm run db:seed` çalıştırın. |
| Ekran verileri değişmiyor | Tarayıcıyı yenileyin; ardından **Demoyu sıfırla** işlemini kullanın. |
| Gemini yedek moda geçiyor | İnternet bağlantısını ve `.env.local` içindeki `GEMINI_API_KEY` veya `GEMINI_API_KEY_FILE` ayarını kontrol edin. Demo yedek modda çalışmaya devam eder. |
| Uygulama açılmıyor | `npm run build` çıktısını kontrol edin ve tekrar `npm start` çalıştırın. |

## Güvenlik ve kapsam

- API anahtarı kaynak koda veya tarayıcıya yazılmaz; yalnız sunucu tarafındaki ortam değişkeninden okunur.
- Bütün örnek isim, plaka ve rezervasyonlar sunum verisidir.
- NFC ve OPERA PMS kontrollü simülasyondur. Kamera alanı Gemini Vision canlı analizi veya açıkça etiketlenmiş deterministik yedek kullanır.
- Yüklenen araç görseli kalıcı dosya olarak saklanmaz; yapılandırılmış plaka/araç sonucu olay geçmişine yazılır.
- Uygulama varsayılan olarak yalnız yerel bilgisayarda çalışır.
