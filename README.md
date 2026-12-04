# Otel360 Local Demo

> 🇹🇷 **Türkçe sürüm:** Bu projenin Türkçe belgeli hâli [Releases → Türkçe sürüm](https://github.com/VMG-Emjan/erp-otel360/releases/tag/turkce) altında. *(A Turkish-language edition is available under Releases.)*

Otel360 is a Turkish-language hotel operations demo that links restaurant checks (adisyon) to recipe-based stock movements, mobile guest actions to the front desk, and Gemini Vision-powered vehicle analysis to the parking map.

## Ready-made flows

- Creating a restaurant check, with atomic, idempotent stock deduction at the moment of delivery
- Mobile check-in/out and an OPERA PMS simulation record
- Time-limited digital room key and NFC door-unlock simulation
- Creating a guest request, taking it into processing at the front desk and completing it
- Vehicle/plate/model analysis from an image with Gemini Vision and automatic parking space assignment
- Automatic deterministic presentation fallback when there is no Gemini key or no internet connection
- One-click safe demo reset

No real NFC lock or OPERA system is connected; these areas are marked as **SİMÜLASYON** (simulation). If Gemini is configured, the selected vehicle image is sent to the Google Gemini API for analysis, but the image is not stored as a file. In an offline presentation, the parking flow automatically switches to the deterministic fallback.

## Gemini Vision configuration

In `.env.local`, define either the key itself or the path to a key file:

```dotenv
GEMINI_API_KEY="..."
# veya
GEMINI_API_KEY_FILE="C:/gizli/gemini.key"
GEMINI_MODEL="gemini-3.5-flash"
```

The key is never passed to the client. The API accepts only JPEG/PNG/WEBP, validates the file signature and limits uploads to 8 MB.

## Quick start

```powershell
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run build
npm start
```

Application: <http://127.0.0.1:3000/genel-bakis>

For detailed presentation and reinstallation steps, see [KURULUM.md](KURULUM.md).

## Verification

```powershell
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
npm audit
```
