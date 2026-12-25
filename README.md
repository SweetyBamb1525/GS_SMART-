# GS SMART – Smart Switch Customization Platform (MERN)
React (Vite) + Node/Express + MongoDB. A product of G S Industries.
**No MongoDB account or setup needed** – a built-in local database starts automatically and saves data in `server/data`.

## RUN IN 3 STEPS
1. Install **Node.js 18 or newer** (https://nodejs.org – LTS). Restart VS Code afterwards.
2. Extract the zip, then in VS Code: **File > Open Folder > GS_INDUSTRIES**. Open the terminal (**Ctrl + `**).
3. Run these two commands, one after the other:
   ```
   npm run install-all
   npm run dev
   ```
   - The first command takes 2-4 minutes.
   - The first `npm run dev` also downloads the built-in MongoDB once (about 100 MB, needs internet). Wait for
     `MongoDB connected` and `GS Smart API on http://localhost:5000`.
   - Open **http://localhost:5173** in the browser.

Admin login: Account page > `admin@gsind.co.in` / `ChangeMe@123` (change in `server/.env` before the first start).
To stop: press Ctrl + C in the terminal.

## Troubleshooting
| Problem | Fix |
|---|---|
| `npm` not recognised | Install Node.js, restart VS Code |
| Stuck on "Starting built-in local MongoDB" | First run is downloading ~100 MB; wait. Needs internet |
| Windows: mongod does not start / DLL error | Install "Microsoft Visual C++ Redistributable 2015-2022" (free, from Microsoft), run again |
| Port 5000 in use | Change `PORT=5001` in `server/.env` and the proxy target in `client/vite.config.js` |
| Page says "Cannot reach the server" | Backend is not running – read the error in the terminal |
| Images not showing | They load from gsind.co.in – needs internet |
| Want a clean database | Stop the app, delete the `server/data` folder, start again |

## Other database options (optional)
Set `MONGODB_URI` in `server/.env` to:
- `mongodb://127.0.0.1:27017/gs_smart` – MongoDB Community installed on your PC
- `mongodb+srv://...` – MongoDB Atlas
- `local` (default) – built-in database

## Production
```
npm run build
npm start      # API + website on http://localhost:5000
```
For a public website use MongoDB Atlas (or a VPS MongoDB) and set `MONGODB_URI`, `CLIENT_URL`, `ADMIN_PASSWORD`.

## Optional
- AI chatbot: put `ANTHROPIC_API_KEY` in `server/.env` (otherwise it answers from approved FAQs).
- Official logo: replace `client/public/logo.png` (auto-downloaded from gsind.co.in on first start).

## Admin first steps
Catalog: confirm items flagged `needsVerification` (module sizes, Edge LED colours, Royal edge colours). Content: warranty, testimonials, gallery, FAQs. Pricing: fill prices, set `"enabled": true`.
