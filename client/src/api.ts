import type { ExtractedEvent } from './types';
import type { SyncResult } from './types';

const API = '/api';

export async function isBackendUp(): Promise<boolean> {
  try {
    const res = await fetch(`${API}/health`, { method: 'GET' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function uploadSyllabus(
  file: File,
  courseName: string
): Promise<{ events: ExtractedEvent[]; courseName: string }> {
  const form = new FormData();
  form.append('file', file);
  form.append('courseName', courseName);
  const res = await fetch(`${API}/upload`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || res.statusText);
  }
  return res.json();
}

export function getGoogleAuthUrl(): string {
  return `${import.meta.env.VITE_SERVER_URL || ''}/api/auth/google`;
}

export async function syncToCalendar(
  events: ExtractedEvent[],
  accessToken: string,
  refreshToken?: string,
  calendarId?: string,
  timeZone?: string
): Promise<SyncResult> {
  const res = await fetch(`${API}/calendar/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      events,
      accessToken,
      refreshToken,
      calendarId,
      timeZone,
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || res.statusText);
  }
  return res.json();
}
