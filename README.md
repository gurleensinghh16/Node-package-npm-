# cdocument

Scan a project folder and get a PDF that explains the project and each file.

## Quick start

You need Node.js 22.12 or newer. Inside your project folder, run:

```bash
npx cdocument .
```

This creates `documentation.pdf`. No API key is needed.

## Options

| Command | What it does |
|---|---|
| `npx cdocument ./my-app` | Documents another folder |
| `npx cdocument . -o guide.pdf` | Sets the PDF name |
| `npx cdocument . --no-ai` | Offline: lists files with basic details |
| `npx cdocument . -m MODEL` | Picks a Gemini model (own key only) |

## Use your own key

Get a key from Google AI Studio, then:

```bash
export GEMINI_API_KEY="your-key"
```

You can also save `GEMINI_API_KEY=your-key` in `~/.cdocument/.env`.

## Privacy

- Without your own key, file contents pass through the author's server
  (on Cloudflare) to Google Gemini.
- With your own key, they go directly to Google.
- On Gemini's free tier, Google may use them to improve its products.
- The server code does not save file contents. It counts requests per
  IP address to apply daily limits.
- Common secret files are skipped, but secrets written inside source code
  are not detected.

**Do not run this on private or company code without permission.**

## Limits

- The shared server allows 400 requests a day in total and 100 per IP address.
  Each file uses one request, plus one for the overview.
  Google's own limits may be lower.
- Binary files and files over 100 KB are skipped.
- Only the top-level `.gitignore` is read.
- The PDF supports Latin text only.

## License

MIT