import { Router } from 'express';
import {
  getAuthUrl,
  getOAuth2Client,
  getTokensFromCode,
} from '../services/calendarService.js';

const router = Router();

const PLACEHOLDER = 'your_google_client_id';

function getBaseUrl(): string {
  return process.env.SERVER_URL || process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 4000}`;
}

router.get('/google', (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
  const clientUrl = process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173';
  const redirectUri = `${getBaseUrl()}/api/auth/google/callback`;

  if (!clientId || clientId === PLACEHOLDER) {
    res.redirect(`${clientUrl}?auth_error=server_config`);
    return;
  }
  try {
    const url = getAuthUrl(clientId, redirectUri);
    res.redirect(url);
  } catch (err) {
    console.error('Auth URL error:', err);
    res.redirect(`${clientUrl}?auth_error=server_config`);
  }
});

router.get('/google/callback', async (req, res) => {
  const code = req.query.code as string;
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';
  const clientUrl = process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173';
  const redirectUri = `${getBaseUrl()}/api/auth/google/callback`;

  if (!code) {
    res.redirect(`${clientUrl}?auth_error=no_code`);
    return;
  }
  if (!clientId || !clientSecret || clientId === PLACEHOLDER || clientSecret === 'your_google_client_secret') {
    res.redirect(`${clientUrl}?auth_error=server_config`);
    return;
  }

  try {
    const oauth2Client = getOAuth2Client(clientId, clientSecret, redirectUri);
    const tokens = await getTokensFromCode(oauth2Client, code);
    const params = new URLSearchParams({
      access_token: tokens.access_token,
      ...(tokens.refresh_token && { refresh_token: tokens.refresh_token }),
    });
    res.redirect(`${clientUrl}?${params.toString()}`);
  } catch (err) {
    console.error('OAuth callback error:', err);
    res.redirect(`${clientUrl}?auth_error=exchange_failed`);
  }
});

export default router;
