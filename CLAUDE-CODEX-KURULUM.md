# Otel360 — Claude/Codex Setup Task

This folder is the local Otel360 demo application running on Windows. The package normally includes the dependencies, the production build, the initial database and a portable Node runtime. First try running it directly with `SUNUMU_BASLAT.bat`. Apply the reinstallation steps below only if files are missing or broken.

## Steps to perform

1. Open a terminal in the folder containing this file.
2. Verify that Node.js 20 or later and npm are available.
3. Run the following commands in order:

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

4. If all checks pass, start the application:

```powershell
npm start -- --hostname 127.0.0.1 --port 3000
```

5. Verify `http://127.0.0.1:3000/genel-bakis` and `http://127.0.0.1:3000/otopark` in the browser.

## Gemini Vision

In this presentation package the Gemini key is in the `secrets/gemini.key` file, and `.env.local` points to this relative file path. Do not write the key into source code, terminal output or a chat reply. If the file exists, verify with live Gemini Vision without changing the configuration.

If live Gemini Vision is to be used, create `.env.local` and define only one of the following:

```dotenv
GEMINI_API_KEY="KULLANICI_TARAFINDAN_VERILEN_ANAHTAR"
GEMINI_MODEL="gemini-3.5-flash"
```

or:

```dotenv
GEMINI_API_KEY_FILE="C:/gizli/gemini.key"
GEMINI_MODEL="gemini-3.5-flash"
```

If the key file is missing, do not make up a key; complete the setup in fallback mode and tell the user that the file is missing.

## Acceptance criteria

- `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` must pass.
- The initial data must have been created.
- The Genel Bakış (Overview) screen must show `35 / 48 oda` (rooms) and `7 / 12 araç` (vehicles).
- The Akıllı Otopark (Smart Parking) screen must open the sample camera frame.
- It must remain clearly stated that the NFC and OPERA operations are simulations.
- No design or business rules may be changed during setup.

If a Playwright browser is installed on the system, also run `npm run test:e2e`. If not, tell the user about the Chromium installation for the application; do not treat the main setup as failed because of it.
