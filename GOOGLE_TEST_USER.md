# Fix: "Has not completed the Google verification process"

Your app is in **Testing** mode. Only **Test users** can sign in until you add them in Google Cloud.

## Add yourself as a test user (about 1 minute)

1. Open: **https://console.cloud.google.com/apis/credentials/consent**
2. Sign in and select the same project you use for this app.
3. Scroll to **Test users**.
4. Click **+ ADD USERS**.
5. Enter your **Google email address** (the one you use to sign in).
6. Click **Save**.
7. Try **Sign in with Google** again in the app.

You should now be able to sign in. No verification process is required for test users.

---

## If you don’t see “Test users”

- Make sure **User type** is **External** (not Internal).
- If the consent screen isn’t set up yet, create it first (App name, User support email, Developer contact), then come back to the consent screen and add test users.

## Later: publishing to everyone

To allow any Google user to sign in (not just test users), you’d need to submit the app for **Google verification**. For personal use or a single course, keeping the app in Testing and using Test users is enough.
