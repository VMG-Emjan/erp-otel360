# Otel360 Yerel Demo

Otel360; restoran adisyonlarını reçete bazlı stok hareketlerine, mobil misafir işlemlerini resepsiyona ve Gemini Vision destekli araç analizini otopark haritasına bağlayan Türkçe bir otel operasyon demosudur.

## Hazır akışlar

- Adisyon oluşturma ve teslim anında atomik, idempotent stok düşümü
- Mobil check-in/out ve OPERA PMS simülasyon kaydı
- Süreli dijital oda anahtarı ve NFC kapı açma simülasyonu
- Misafir talebi oluşturma, resepsiyonda işleme alma ve tamamlama
- Gemini Vision ile görselden araç/plaka/model analizi ve otomatik park yeri atama
- Gemini anahtarı veya internet yokken otomatik deterministik sunum yedeği
- Tek tuşla güvenli demo sıfırlama

Gerçek NFC kilidi ve OPERA sistemi bağlı değildir; bu alanlar **SİMÜLASYON** olarak işaretlenir. Gemini yapılandırılmışsa seçilen araç görseli analiz için Google Gemini API'ye gönderilir, fakat görsel dosya olarak saklanmaz. Çevrimdışı sunumda otopark akışı otomatik olarak deterministik yedeğe geçer.

## Gemini Vision yapılandırması

`.env.local` içinde anahtarın kendisini veya anahtar dosyasının yolunu tanımlayın:

```dotenv
GEMINI_API_KEY="..."
# veya
GEMINI_API_KEY_FILE="C:/gizli/gemini.key"
GEMINI_MODEL="gemini-3.5-flash"
```

Anahtar istemciye aktarılmaz. API yalnız JPEG/PNG/WEBP kabul eder, dosya imzasını doğrular ve yüklemeyi 8 MB ile sınırlar.

## Hızlı başlangıç

```powershell
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run build
npm start
```

Uygulama: <http://127.0.0.1:3000/genel-bakis>

Ayrıntılı sunum ve tekrar kurulum adımları için [KURULUM.md](KURULUM.md) dosyasına bakın.

## Doğrulama

```powershell
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
npm audit
```
