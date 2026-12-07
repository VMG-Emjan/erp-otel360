# Gemini Vision configuration

[← Back to README](../README.md)

## Gemini Vision configuration

In `.env.local`, define either the key itself or the path to a key file:

```dotenv
GEMINI_API_KEY="..."
# veya
GEMINI_API_KEY_FILE="C:/gizli/gemini.key"
GEMINI_MODEL="gemini-3.5-flash"
```

The key is never passed to the client. The API accepts only JPEG/PNG/WEBP, validates the file signature and limits uploads to 8 MB.

