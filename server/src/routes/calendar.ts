import { Router } from 'express';
import {
  getOAuth2Client,
  createCalendarEvents,
  setCredentials,
} from '../services/calendarService.js';
import type { ExtractedEvent } from '../services/dateExtractor.js';

const router = Router();

router.post('/sync', async (req, res) => {
  const { events, accessToken, refreshToken, calendarId, timeZone } = req.body as {
    events: ExtractedEvent[];
    accessToken: string;
    refreshToken?: string;
    calendarId?: string;
    timeZone?: string;
  };

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const serverUrl = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 4000}`;
  const redirectUri = `${serverUrl}/api/auth/google/callback`;

  if (!events?.length || !accessToken) {
    res.status(400).json({ error: 'Missing events or accessToken' });
    return;
  }
  if (!clientId || !clientSecret) {
    res.status(500).json({ error: 'Google OAuth not configured' });
    return;
  }

  try {
    const oauth2Client = getOAuth2Client(clientId!, clientSecret!, redirectUri);
    setCredentials(oauth2Client, accessToken, refreshToken);
    const result = await createCalendarEvents(oauth2Client, events, { calendarId, timeZone });
    res.json(result);
  } catch (err) {
    console.error('Calendar sync error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to sync to Google Calendar',
    });
  }
});

export default router;
