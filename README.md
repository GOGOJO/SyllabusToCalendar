# Syllabus to Google Calendar

Upload a course syllabus (PDF or image), extract important dates (midterms, finals, deadlines), and add them to your Google Calendar. Events are grouped by course and can be edited before syncing.

## Project structure

```
/client          — React (TypeScript) frontend: upload UI, event preview & edit, Google sign-in
/server          — Express API: upload, extraction, Google OAuth & calendar sync
  /src
    /routes      — upload, auth, calendar
    /services    — pdfParser, imageParser, dateExtractor, calendarService
/examples        — sample syllabus text for testing
```

## Requirements

- Node.js 18+
- Google Cloud project with Calendar API enabled and OAuth 2.0 credentials

## Setup

### 1. Install dependencies

From the project root:

```bash
npm run install:all
```

Or manually:

```bash
npm install
cd server && npm install
cd ../client && npm install
```

### 2. Environment variables

Copy `.env.example` to `.env` in the project root (or in `server/` if you run the server from there) and set:

```env
PORT=4000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
# Optional: full URL of the server (for OAuth redirect). If not set, defaults to http://localhost:4000
# SERVER_URL=http://localhost:4000

# Google OAuth2 — required for “Add to Google Calendar”
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
```

For the client (e.g. `client/.env`), optionally set the backend URL when not using the dev proxy:

```env
VITE_SERVER_URL=http://localhost:4000
```

### 3. Google Cloud setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Enable **Google Calendar API**: APIs & Services → Library → search “Google Calendar API” → Enable.
3. Create OAuth 2.0 credentials: APIs & Services → Credentials → Create Credentials → OAuth client ID.
   - Application type: **Web application**.
   - Authorized JavaScript origins: `http://localhost:5173` (and your production URL if any).
   - Authorized redirect URIs: `http://localhost:4000/api/auth/google/callback` (and your production callback URL if any).
4. Copy the Client ID and Client Secret into your `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### 4. Run the app

From the project root:

```bash
npm run dev
```

This starts:

- **Backend**: http://localhost:4000  
- **Frontend**: http://localhost:5173 (proxies `/api` to the backend)

Open http://localhost:5173, upload a syllabus (PDF or image), review/edit the extracted events, then sign in with Google and click “Add to Google Calendar”.

## API overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/upload` | Upload a file (PDF or image). Body: `multipart/form-data` with `file` and optional `courseName`. Returns `{ events, courseName }`. |
| GET | `/api/auth/google` | Redirects to Google OAuth. |
| GET | `/api/auth/google/callback` | OAuth callback; redirects to client with `access_token` (and optionally `refresh_token`) in query. |
| POST | `/api/calendar/sync` | Body: `{ events, accessToken, refreshToken?, calendarId? }`. Creates events via Google Calendar API. |

## Example syllabus text

See `examples/sample-syllabus.txt` for sample content you can paste into a PDF or use to test the extractor. You can also POST raw text by building a small PDF or image from that file.

## Tests

Date extraction tests (Node test runner):

```bash
cd server && npm test
```

## Tech stack

- **Frontend**: React 18, TypeScript, Vite  
- **Backend**: Express, TypeScript (tsx)  
- **PDF**: pdf-parse  
- **Images**: Tesseract.js (OCR)  
- **Dates**: chrono-node  
- **Calendar**: Google Calendar API (googleapis), OAuth2  

## Deploy to Render

1. Push this repo to GitHub and connect it to [Render](https://render.com).
2. Create a new **Web Service** and choose the repo.
3. Render will auto-detect `render.yaml`. If not, set:
   - **Build command:** `npm run install:all && npm run build`
   - **Start command:** `cd server && npm start`
4. Add environment variables in the Render dashboard:
   - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (from Google Cloud Console)
   - `OPENAI_API_KEY` (optional, for improved extraction)
5. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → your OAuth client:
   - Add **Authorized redirect URI:** `https://YOUR-APP.onrender.com/api/auth/google/callback`
   - Replace `YOUR-APP` with your Render service name (e.g. `sillycalendar`).
6. Deploy. Render sets `RENDER_EXTERNAL_URL` automatically; the app uses it for OAuth and CORS.

## Deployment notes

- Set `CLIENT_URL` and `SERVER_URL` to your production URLs if not using Render (which uses `RENDER_EXTERNAL_URL`).
- Add your production origins and redirect URIs in the Google OAuth client.
- Keep `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in environment variables only; do not commit them.
