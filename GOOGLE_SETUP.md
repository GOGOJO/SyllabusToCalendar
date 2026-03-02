# Google Sign-In Setup

To fix **"Google sign-in not set up"**, add your Google OAuth credentials to the `.env` file.

## Steps

### 1. Open Google Cloud Console

Go to: **https://console.cloud.google.com/**

Sign in with your Google account.

### 2. Create or select a project

- Top bar: click the project dropdown → **New Project** (or pick an existing one).
- Name it e.g. "Syllabus Calendar" → Create.

### 3. Enable Google Calendar API

- Left menu: **APIs & Services** → **Library**.
- Search for **Google Calendar API** → open it → click **Enable**.

### 4. Create OAuth credentials

- Left menu: **APIs & Services** → **Credentials**.
- Click **+ Create Credentials** → **OAuth client ID**.

If asked to configure the consent screen first:

- **User Type**: External → Create.
- App name: e.g. "Syllabus to Calendar". Fill required fields → Save and Continue through the steps → Back to Credentials.

Then:

- **Application type**: **Web application**.
- **Name**: e.g. "Syllabus Calendar Web".
- **Authorized JavaScript origins**:  
  `http://localhost:5173`
- **Authorized redirect URIs**:  
  `http://localhost:4000/api/auth/google/callback`  
  (Add URI → paste exactly → Add.)

Click **Create**.

### 5. Copy credentials into `.env`

You’ll see **Client ID** and **Client secret**.

Open the project’s **`.env`** file (in the same folder as `package.json`) and set:

```env
GOOGLE_CLIENT_ID=paste_client_id_here
GOOGLE_CLIENT_SECRET=paste_client_secret_here
```

Save the file.

### 6. Restart the server

Stop the app (Ctrl+C in the terminal), then start it again:

```bash
npm run dev
```

Then try **Sign in with Google** again in the app.

---

## "OAuth client was not found" / Error 401: invalid_client

Google shows this when the **Client ID** (or setup) is wrong. Check the following:

1. **Use the real Client ID, not the placeholder**
   - In `.env`, `GOOGLE_CLIENT_ID` must be the value from Google Cloud (e.g. `123456789-xxxx.apps.googleusercontent.com`).
   - It must **not** be `your_google_client_id`.

2. **Create an OAuth client ID (not an API key)**
   - In Google Cloud: **Credentials** → **Create Credentials** → **OAuth client ID**.
   - Do **not** use "API key" or "Service account key". Only "OAuth client ID" with type **Web application** works.

3. **Copy the full Client ID and Client secret**
   - Open your OAuth 2.0 Client ID in the Credentials list.
   - Copy **Client ID** and **Client secret** with no extra spaces or line breaks.
   - Paste them into `.env` so the lines look like:
     ```env
     GOOGLE_CLIENT_ID=123456789012-abcdefg.apps.googleusercontent.com
     GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx
     ```
   - No quotes around the values. Save the file.

4. **Restart the server**
   - Stop the app (Ctrl+C), run `npm run dev` again, then try sign-in.

5. **Confirm redirect URI in Google Cloud**
   - Credentials → your OAuth 2.0 Client ID → **Authorized redirect URIs** must include exactly:
     `http://localhost:4000/api/auth/google/callback`
   - If you use a different port for the server, use that port in the URI and in `PORT` in `.env`.
