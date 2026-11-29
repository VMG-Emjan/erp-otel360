# Otel360 — Claude/Codex Kurulum Görevi

Bu klasör, Windows üzerinde çalışan yerel Otel360 demo uygulamasıdır. Paket normalde bağımlılıkları, production build'i, başlangıç veritabanını ve taşınabilir Node çalıştırıcısını içerir. Önce `SUNUMU_BASLAT.bat` ile doğrudan çalıştırmayı dene. Yalnız eksik veya bozuk dosya varsa aşağıdaki yeniden kurulum adımlarını uygula.

## Uygulanacak işlem

1. Terminali bu dosyanın bulunduğu klasörde aç.
2. Node.js 20 veya üzeri ile npm'in erişilebilir olduğunu doğrula.
3. Aşağıdaki komutları sırayla çalıştır:

```powershell
npm ci
npm run db:generate
npm run db:push
npm run db:seed
npm run typecheck
npm run lint
npm test
npm run build
```

4. Bütün kontroller başarılıysa uygulamayı başlat:

```powershell
npm start -- --hostname 127.0.0.1 --port 3000
```

5. Tarayıcıdan `http://127.0.0.1:3000/genel-bakis` ve `http://127.0.0.1:3000/otopark` adreslerini doğrula.

## Gemini Vision

Bu sunum paketinde Gemini anahtarı `secrets/gemini.key` dosyasında bulunur ve `.env.local` bu göreli dosya yoluna bağlıdır. Anahtarı kaynak koda, terminal çıktısına veya sohbet yanıtına yazma. Dosya mevcutsa yapılandırmayı değiştirmeden canlı Gemini Vision ile doğrula.

Canlı Gemini Vision kullanılacaksa `.env.local` oluştur ve aşağıdakilerden yalnız birini tanımla:

```dotenv
GEMINI_API_KEY="KULLANICI_TARAFINDAN_VERILEN_ANAHTAR"
GEMINI_MODEL="gemini-3.5-flash"
```

veya:

```dotenv
GEMINI_API_KEY_FILE="C:/gizli/gemini.key"
GEMINI_MODEL="gemini-3.5-flash"
```

Anahtar dosyası eksikse anahtar uydurma; fallback moduyla kurulumu tamamla ve eksik dosyayı kullanıcıya bildir.

## Kabul ölçütleri

- `npm run typecheck`, `npm run lint`, `npm test` ve `npm run build` başarılı olmalı.
- Başlangıç verisi oluşturulmuş olmalı.
- Genel Bakış ekranında `35 / 48 oda` ve `7 / 12 araç` görünmeli.
- Akıllı Otopark ekranında örnek kamera karesi açılmalı.
- NFC ve OPERA işlemlerinin simülasyon olduğu açıkça korunmalı.
- Kurulum sırasında tasarım veya iş kuralları değiştirilmemeli.

Playwright tarayıcısı sistemde kuruluysa ek olarak `npm run test:e2e` çalıştır. Kurulu değilse uygulama için Chromium kurulumunu kullanıcıya bildir; ana kurulumu bunun yüzünden başarısız sayma.
