<div align="center">

<img src="docs/assets/logo.svg" alt="Otel360 logo" width="120">

# Otel360 Local Demo

**Restaurant, front desk, guest phone and car park on one data flow, ready for a 10-minute presentation.**

A Turkish-language hotel operations demo built with Next.js and Prisma + SQLite, running fully on one laptop.<br />
NFC locks and OPERA PMS are simulated and labelled; vehicle analysis uses Gemini Vision or an offline fallback.

[![Next.js 16.3](https://img.shields.io/badge/Next.js-16.3-000000?style=flat-square&logo=nextdotjs&logoColor=white)](package.json)
[![React 19.2](https://img.shields.io/badge/React-19.2-61dafb?style=flat-square&logo=react&logoColor=black)](package.json)
[![Prisma 6.19 + SQLite](https://img.shields.io/badge/Prisma-6.19%20%2B%20SQLite-2d3748?style=flat-square&logo=prisma&logoColor=white)](prisma/schema.prisma)
[![Unit tests](https://img.shields.io/badge/unit%20tests-9%20passing-2ea44f?style=flat-square)](#quality)
[![Offline](https://img.shields.io/badge/works-offline%20with%20fallback-f4c430?style=flat-square)](docs/gemini.md)

<sub>**English** · [Türkçe sürüm (Releases)](https://github.com/VMG-Emjan/erp-otel360/releases/tag/turkce)</sub>

<a href="#get-started"><img alt="Get started" src="https://img.shields.io/badge/Get%20started-4493F8?style=for-the-badge" height="40"></a> <a href="KURULUM.md"><img alt="Presentation setup" src="https://img.shields.io/badge/Presentation%20setup-24292f?style=for-the-badge" height="40"></a> <a href="docs/flows.md"><img alt="Ready-made flows" src="https://img.shields.io/badge/Ready--made%20flows-24292f?style=for-the-badge" height="40"></a>

<br />

<img src="docs/assets/hero.svg" alt="Four connected screens: Adisyon (delivered check deducts recipe stock), Misafir Mobil (check-in, NFC key, requests), Resepsiyon (stays, keys, requests, simulated OPERA PMS) and Akıllı Otopark (plate and model, free space assigned). Underneath: Prisma + SQLite, Gemini or offline fallback, one-click demo reset." width="1000" />

<sub>Every step writes to the same database, so the next screen already shows the result.</sub>

<img src="docs/assets/readme/screen-overview.jpg" alt="The Genel Bakış screen: 73 percent room occupancy, 2 open guest requests, 0 critical stock, 58 percent car park occupancy, the four-step presentation flow and the live operations log." width="1000" />

<sub>Real screen, seed data: `/genel-bakis` running locally (no Gemini key configured).</sub>

</div>

## What Otel360 does

Otel360 is a Turkish-language hotel operations demo that links restaurant checks (adisyon) to recipe-based stock movements, mobile guest actions to the front desk, and Gemini Vision-powered vehicle analysis to the parking map.

It is made for a live presentation: start it, press **Demoyu sıfırla**, and walk through four steps in about
7–10 minutes. Anything that would need real hardware or a hotel system is simulated and marked **SİMÜLASYON**
on screen. The full list of ready flows is in [ready-made flows](docs/flows.md).

| Screen | Route | What it shows |
|---|---|---|
| Genel Bakış | `/genel-bakis` | Occupancy, open requests, critical stock, car park, presentation flow, live log |
| Adisyon & Stok | `/adisyon-stok` | New check, portion recipe, delivery with atomic stock deduction, kitchen stock, movements |
| Resepsiyon | `/resepsiyon` | Stays and digital keys, guest request queue, OPERA PMS simulation log |
| Misafir Mobil | `/mobil` | Phone view: mobile check-in/out, digital key, guest requests |
| Akıllı Otopark | `/otopark` | Camera frame analysis, plate/model, automatic space on a 12-space map, event log |

## Get started

Requirements: Node.js 20 or later. A Gemini key is optional (see [Gemini configuration](docs/gemini.md)).

```powershell
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run build
npm start
```

Open <http://127.0.0.1:3000/genel-bakis>. Presentation-day steps and reinstall notes are in
[KURULUM.md](KURULUM.md); the verification commands are in [setup and verification](docs/setup.md).

## Showcases

### A delivered check takes its recipe out of stock

<img src="docs/assets/readme/check-stock.svg" alt="A check for two Izgara Köfte to room 305 is delivered; the four recipe items (360 g minced beef, 60 g onion, 30 g breadcrumbs, 10 g spice) leave stock in one transaction." width="800" />

<img src="docs/assets/readme/screen-check-stock.jpg" alt="Adisyon akışı with ADS-2026-0001 delivered and its stock result, the kitchen stock table and the latest stock movements with the four deductions; a toast says 4 recipe items were deducted." width="800" />

<sub>Real run on the local demo: check ADS-2026-0001 created and delivered from the UI, seed menu and stock.</sub>

### A car at the gate gets a parking space

<img src="docs/assets/readme/parking.svg" alt="The sample camera frame is analysed (Gemini if configured, otherwise a deterministic fallback): plate 34 OTL 360, BMW 320i, assigned to space A5; the map goes from 5 to 4 free spaces." width="800" />

<img src="docs/assets/readme/screen-parking.jpg" alt="The Akıllı Otopark screen after a simulated entry: plate 34 OTL 360, BMW 320i, space A5 highlighted on the parking map, 8 cars parked, 4 free." width="800" />

<sub>Real run with **Simülasyonla giriş** (offline fallback): no image was sent to any API.</sub>

### Guest checks in on the phone, the desk sees it

<img src="docs/assets/readme/front-desk.svg" alt="The guest in room 305 taps Mobil check-in yap; the stay becomes checked in, a simulated OPERA PMS record is written and the digital key is active until checkout; the front desk shows stays, keys and guest requests." width="800" />

<img src="docs/assets/readme/screen-mobile.jpg" alt="The Otel360 Mobil screen with the phone mock-up for room 305 and the three mobile features." width="800" />

<sub>Real screen, demo guest from the seed data: the phone view before check-in.</sub>

<img src="docs/assets/readme/screen-front-desk.jpg" alt="Resepsiyon Merkezi after the mobile check-in: 36 guests staying, 3 active digital keys, 2 open requests, and a CHECK IN entry in the OPERA log." width="800" />

<sub>Real screen right after that check-in: the front desk and the OPERA simulation log updated.</sub>

## How it works

```
Browser (Next.js 16 App Router, React 19)
   │  /[section] pages                    /api/* route handlers (zod validation)
   ▼
src/lib/operations.ts ──► Prisma 6 ──► SQLite (prisma/dev.db)
   │                       checks, recipes, stock movements, stays, digital keys, requests, parking
   └── src/lib/parking-vision.ts ──► Gemini API (only if a key is set) │ deterministic fallback
```

The Gemini key stays on the server. Uploads are limited to JPEG/PNG/WEBP up to 8 MB with a file-signature
check, and the image is not stored ([details](docs/gemini.md)).

## Quality

- **9 unit tests passing** (`npx vitest run`, `tests/unit/domain.test.ts`, run for this README).
- A Playwright end-to-end spec (`tests/e2e/hotel360.spec.ts`) exists; it was not run for this README.
- The three showcase flows above were run end to end against the local app for this README.

## Known limitations

- No real NFC lock or OPERA PMS is connected; both are simulations.
- Live vehicle analysis needs a Gemini key and internet; without them the parking flow uses the fallback.
- One local SQLite database; meant for demos, not multi-user production.

## Documentation

| Page | Contents |
|---|---|
| [Ready-made flows](docs/flows.md) | Every prepared flow and what is simulated |
| [Gemini Vision configuration](docs/gemini.md) | `.env.local` keys, model, upload limits |
| [Setup and verification](docs/setup.md) | Original quick start and the verification command list |
| [KURULUM.md](KURULUM.md) | Presentation-day setup and reinstall |
