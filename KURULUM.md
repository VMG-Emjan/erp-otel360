# Otel360 — Presentation Setup

## Requirements

- Node.js 20 or later
- Port that must be free during the presentation: `3000`
- Internet access for live Gemini Vision analysis; the presentation fallback does not need internet

## First-time setup

Open PowerShell in the project folder:

```powershell
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run build
```

These steps are only needed on first setup or when the source code changes.

## On presentation day

```powershell
npm start
```

Open <http://127.0.0.1:3000/genel-bakis> in the browser. Before the presentation, press the **Demoyu sıfırla** (Reset demo) button at the top right to restore the initial data.

## Suggested 7–10 minute flow

1. **Genel Bakış (Overview):** Show the room occupancy, open requests, stock and parking KPIs.
2. **Misafir Mobil (Guest Mobile):** Do a mobile check-in for Deniz Yılmaz. Show the OPERA PMS simulation record and the active digital key.
3. **Dijital Anahtar (Digital Key):** Press the `NFC ile kapıyı aç` (Open door with NFC) button. Point out that this is not real hardware but a simulation ahead of lock integration.
4. **Misafir Talebi (Guest Request):** Submit the `2 Havlu` (2 towels) request. On the front desk screen, take the request into processing and complete it.
5. **Adisyon & Stok (Check & Stock):** Create and deliver the default `Izgara Köfte ×2` (grilled meatballs ×2) check. Show the deduction of 360 g minced meat, 60 g onion, 30 g breadcrumbs and 10 g spices.
6. **Akıllı Otopark (Smart Parking):** On the ready-made camera frame, press the `Gemini ile analiz et` (Analyze with Gemini) button. Show the record of the `34 OTL 360` plate, the vehicle information and the assigned space. If there is an internet/API problem, point out that the system switches to the clearly labeled presentation fallback. Then show that the space is freed when the vehicle exits.
7. **Genel Bakış (Overview):** Open the updated KPIs and the event feed again.

## Resetting demo data from the command line

If the interface cannot be opened, the initial data can be rebuilt with this command:

```powershell
npm run db:seed
```

## Troubleshooting

| Symptom | Solution |
|---|---|
| `Port 3000 kullanımda` (Port 3000 in use) | Close the application using that port or use `npm start -- --port 3100`. |
| Database not found | Run `npm run db:push` followed by `npm run db:seed`. |
| Screen data does not change | Refresh the browser, then use **Demoyu sıfırla** (Reset demo). |
| Gemini switches to fallback mode | Check the internet connection and the `GEMINI_API_KEY` or `GEMINI_API_KEY_FILE` setting in `.env.local`. The demo keeps working in fallback mode. |
| Application does not open | Check the output of `npm run build` and run `npm start` again. |

## Security and scope

- The API key is never written into source code or the browser; it is read only from a server-side environment variable.
- All sample names, plates and reservations are presentation data.
- NFC and OPERA PMS are controlled simulations. The camera area uses live Gemini Vision analysis or a clearly labeled deterministic fallback.
- Uploaded vehicle images are not stored as persistent files; the structured plate/vehicle result is written to the event history.
- By default the application runs only on the local computer.
