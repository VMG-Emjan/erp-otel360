# Ready-made flows

[← Back to README](../README.md)

## Ready-made flows

- Creating a restaurant check, with atomic, idempotent stock deduction at the moment of delivery
- Mobile check-in/out and an OPERA PMS simulation record
- Time-limited digital room key and NFC door-unlock simulation
- Creating a guest request, taking it into processing at the front desk and completing it
- Vehicle/plate/model analysis from an image with Gemini Vision and automatic parking space assignment
- Automatic deterministic presentation fallback when there is no Gemini key or no internet connection
- One-click safe demo reset

No real NFC lock or OPERA system is connected; these areas are marked as **SİMÜLASYON** (simulation). If Gemini is configured, the selected vehicle image is sent to the Google Gemini API for analysis, but the image is not stored as a file. In an offline presentation, the parking flow automatically switches to the deterministic fallback.

