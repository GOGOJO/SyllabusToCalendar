import { DateTime } from 'luxon';
import { google } from 'googleapis';
import type { ExtractedEvent } from './dateExtractor.js';

const SCOPES = ['https://www.googleapis.com/auth/calendar.events'];
const DEFAULT_TIMEZONE = 'America/Los_Angeles';

function toISOInTimezone(
  evt: ExtractedEvent,
  timeZone: string
): string | null {
  if (!evt.date || !evt.time) return null;
  const [y, m, d] = evt.date.split('-').map(Number);
  const timeMatch = evt.time.match(/^(\d{1,2}):(\d{2})/);
  const hour = timeMatch ? parseInt(timeMatch[1], 10) : 0;
  const minute = timeMatch ? parseInt(timeMatch[2], 10) : 0;
  const dt = DateTime.fromObject(
    { year: y, month: m, day: d, hour, minute, second: 0 },
    { zone: timeZone }
  );
  return dt.toISO();
}

export function getAuthUrl(clientId: string, redirectUri: string): string {
  const oauth2Client = new google.auth.OAuth2(clientId, undefined, redirectUri);
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });
}

export function getOAuth2Client(clientId: string, clientSecret: string, redirectUri: string) {
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export async function getTokensFromCode(
  oauth2Client: ReturnType<typeof getOAuth2Client>,
  code: string
): Promise<{ access_token: string; refresh_token?: string }> {
  const { tokens } = await oauth2Client.getToken(code);
  return {
    access_token: tokens.access_token!,
    refresh_token: tokens.refresh_token ?? undefined,
  };
}

export async function createCalendarEvents(
  oauth2Client: ReturnType<typeof getOAuth2Client>,
  events: ExtractedEvent[],
  options: { calendarId?: string; timeZone?: string } = {}
): Promise<{ created: number; errors: string[] }> {
  oauth2Client.setCredentials({
    access_token: oauth2Client.credentials.access_token,
    refresh_token: oauth2Client.credentials.refresh_token,
  });
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  const calendarId = options.calendarId || 'primary';
  const timeZone = options.timeZone || DEFAULT_TIMEZONE;
  let created = 0;
  const errors: string[] = [];

  for (const evt of events) {
    let start: { dateTime?: string; timeZone?: string; date?: string };
    let end: { dateTime?: string; timeZone?: string; date?: string };
    const isoInTz = evt.time ? toISOInTimezone(evt, timeZone) : null;
    if (isoInTz) {
      const startDt = DateTime.fromISO(isoInTz);
      const endDt = startDt.plus({ hours: 1 });
      start = { dateTime: isoInTz, timeZone };
      end = { dateTime: endDt.toISO()!, timeZone };
    } else {
      start = { date: evt.date };
      const d = new Date(evt.date);
      d.setUTCDate(d.getUTCDate() + 1);
      end = { date: d.toISOString().slice(0, 10) };
    }

    try {
      await calendar.events.insert({
        calendarId,
        requestBody: {
          summary: evt.title,
          description: evt.description || 'Imported from syllabus',
          start,
          end,
        },
      });
      created++;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${evt.title} (${evt.date}): ${message}`);
    }
  }
  return { created, errors };
}

export function setCredentials(
  oauth2Client: ReturnType<typeof getOAuth2Client>,
  accessToken: string,
  refreshToken?: string
): void {
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
}
