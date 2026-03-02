# Fix "Google sign-in not set up" in 3 steps

Your `.env` still has placeholder values. Replace them with real credentials from Google.

---

## Step 1: Get your credentials from Google

1. Open: **https://console.cloud.google.com/apis/credentials**
2. Sign in and select (or create) a project.
3. Enable **Google Calendar API** if needed: **Library** → search "Google Calendar API" → Enable.
4. Click **+ Create Credentials** → **OAuth client ID**.
   - If asked to set up the consent screen, choose **External** and fill the required app name, then go back to Credentials.
   - **Application type**: **Web application**
   - **Authorized redirect URIs**: click **+ Add URI** and add exactly:
     ```
     http://localhost:4000/api/auth/google/callback
     ```
   - Click **Create**.
5. In the popup, copy the **Client ID** and **Client secret** (you can show the secret if needed). Keep this window open or copy both values somewhere.

---

## Step 2: Put them in `.env`

1. In your project, open the file **`.env`** (same folder as `package.json` and `README.md`).
2. Find these two lines:
   ```
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   ```
3. Replace the right-hand side with your real values. Example:
   ```
   GOOGLE_CLIENT_ID=123456789012-abc123xyz.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=GOCSPX-YourActualSecretHere
   ```
   - No quotes, no extra spaces.
4. Save the file.

---

## Step 3: Restart the server

In the terminal where the app is running:

1. Press **Ctrl+C** to stop it.
2. Run again:
   ```bash
   npm run dev
   ```
3. In the browser, try **Sign in with Google** again.

---

If you still see an error, see **GOOGLE_SETUP.md** for more detail and troubleshooting.
