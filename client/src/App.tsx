import { useCallback, useEffect, useState } from 'react';
import { uploadSyllabus, getGoogleAuthUrl, syncToCalendar, isBackendUp } from './api';
import type { ExtractedEvent } from './types';
import type { CourseEvents } from './types';

function useAuthFromRedirect(): { accessToken: string | null; refreshToken: string | null; error: string | null } {
  const [tokens, setTokens] = useState<{ accessToken: string | null; refreshToken: string | null; error: string | null }>({
    accessToken: null,
    refreshToken: null,
    error: null,
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const authError = params.get('auth_error');
    if (accessToken) {
      setTokens({ accessToken, refreshToken, error: null });
      window.history.replaceState({}, '', window.location.pathname);
    } else if (authError) {
      setTokens({
        accessToken: null,
        refreshToken: null,
        error: authError === 'no_code' ? 'No authorization code received' : authError === 'server_config' ? 'Google sign-in not set up: add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to a .env file in the project root and restart the server (see README).' : 'Failed to sign in',
      });
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  return tokens;
}

export default function App() {
  const [courses, setCourses] = useState<CourseEvents[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [courseName, setCourseName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ created: number; errors: string[] } | null>(null);
  const [authChecking, setAuthChecking] = useState(false);
  const [timeZone, setTimeZone] = useState('America/Los_Angeles');
  const { accessToken, refreshToken, error: authError } = useAuthFromRedirect();

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    setFile(f || null);
    setError(null);
  }, []);

  const handleUpload = useCallback(async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { events, courseName: name } = await uploadSyllabus(file, courseName || 'Course');
      setCourses((prev) => [...prev, { courseName: name, events }]);
      setFile(null);
      setCourseName('');
      (document.getElementById('file-input') as HTMLInputElement).value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  }, [file, courseName]);

  const allEvents = courses.flatMap((c) => c.events);

  const updateEvent = useCallback((id: string, updates: Partial<ExtractedEvent>) => {
    setCourses((prev) =>
      prev.map((co) => ({
        ...co,
        events: co.events.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      }))
    );
  }, []);

  const removeEvent = useCallback((id: string) => {
    setCourses((prev) =>
      prev
        .map((co) => ({ ...co, events: co.events.filter((e) => e.id !== id) }))
        .filter((co) => co.events.length > 0)
    );
  }, []);

  const removeCourse = useCallback((courseName: string) => {
    setCourses((prev) => prev.filter((c) => c.courseName !== courseName));
  }, []);

  const handleSync = useCallback(async () => {
    if (!accessToken || allEvents.length === 0) return;
    setSyncing(true);
    setSyncResult(null);
    try {
      const eventsToSync = allEvents.map((e) => {
        const hasTime = e.time && /^\d{1,2}:\d{2}/.test(e.time);
        const datetime = hasTime && e.date
          ? new Date(`${e.date}T${e.time}:00`).toISOString()
          : e.datetime;
        return { ...e, datetime };
      });
      const result = await syncToCalendar(eventsToSync, accessToken, refreshToken ?? undefined, undefined, timeZone);
      setSyncResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  }, [accessToken, refreshToken, allEvents, timeZone]);

  const openGoogleAuth = useCallback(async () => {
    setAuthChecking(true);
    setError(null);
    try {
      const up = await isBackendUp();
      if (!up) {
        setError(
          'Backend server is not running. From the project root run: npm run dev (this starts both frontend and server).'
        );
        return;
      }
      window.location.href = getGoogleAuthUrl();
    } finally {
      setAuthChecking(false);
    }
  }, []);

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>Syllabus → Calendar</h1>
        <p style={styles.subtitle}>Sign in with Google, upload a syllabus (PDF or image), extract dates, then sync to your calendar.</p>
      </header>

      {authError && (
        <div style={styles.bannerError}>{authError}</div>
      )}

      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>1. Sign in with Google</h2>
        {!accessToken ? (
          <>
            <p style={styles.muted}>Sign in first to add events to your Google Calendar.</p>
            <button
              type="button"
              className="btn-primary"
              onClick={openGoogleAuth}
              disabled={authChecking}
              style={{ ...styles.btn, ...styles.btnPrimary }}
            >
              {authChecking ? 'Checking…' : 'Sign in with Google'}
            </button>
          </>
        ) : (
          <p style={styles.muted}>Signed in. You can now upload syllabi and sync events to your calendar.</p>
        )}
      </section>

      {accessToken && (
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>2. Upload syllabus</h2>
          <div style={styles.uploadRow}>
            <input
              id="file-input"
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              style={styles.fileInput}
            />
            <input
              type="text"
              placeholder="Course name (optional)"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              style={styles.courseInput}
            />
            <button
              type="button"
              className="btn-primary"
              onClick={handleUpload}
              disabled={!file || loading}
              style={{ ...styles.btn, ...styles.btnPrimary }}
            >
              {loading ? 'Extracting…' : 'Extract dates'}
            </button>
          </div>
          {error && <p style={styles.error}>{error}</p>}
        </section>
      )}

      {allEvents.length > 0 && (
        <>
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>3. Review & edit events</h2>
            <p style={styles.muted}>Edit or remove events before syncing.</p>
            {courses.map((course) => (
              <div key={course.courseName} style={styles.courseBlock}>
                <div style={styles.courseHeader}>
                  <strong>{course.courseName}</strong>
                  <button
                    type="button"
                    onClick={() => removeCourse(course.courseName)}
                    style={styles.removeCourseBtn}
                  >
                    Remove course
                  </button>
                </div>
                <ul style={styles.eventList}>
                  {course.events.map((evt) => (
                    <li key={evt.id} style={styles.eventItem}>
                      <input
                        value={evt.title}
                        onChange={(e) => updateEvent(evt.id, { title: e.target.value })}
                        style={styles.eventTitleInput}
                      />
                      <input
                        type="date"
                        value={evt.date}
                        onChange={(e) => updateEvent(evt.id, { date: e.target.value })}
                        style={styles.eventDateInput}
                      />
                      <input
                        type="time"
                        value={evt.time || ''}
                        onChange={(e) => updateEvent(evt.id, { time: e.target.value || undefined })}
                        placeholder="Time"
                        style={styles.eventTimeInput}
                      />
                      <button
                        type="button"
                        onClick={() => removeEvent(evt.id)}
                        style={styles.removeBtn}
                        title="Remove"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>4. Sync to Google Calendar</h2>
            {accessToken && (
              <>
                <p style={styles.muted}>Signed in. Click to add {allEvents.length} event(s) to your calendar.</p>
                <div style={styles.timezoneRow}>
                  <label htmlFor="timezone" style={styles.timezoneLabel}>Event time zone:</label>
                  <select
                    id="timezone"
                    value={timeZone}
                    onChange={(e) => setTimeZone(e.target.value)}
                    style={styles.timezoneSelect}
                  >
                    <option value="America/Los_Angeles">Pacific (Los Angeles)</option>
                    <option value="America/Denver">Mountain (Denver)</option>
                    <option value="America/Chicago">Central (Chicago)</option>
                    <option value="America/New_York">Eastern (New York)</option>
                    <option value="America/Anchorage">Alaska (Anchorage)</option>
                    <option value="Pacific/Honolulu">Hawaii (Honolulu)</option>
                    <option value="America/Phoenix">Arizona (Phoenix)</option>
                    <option value="America/Toronto">Eastern Canada (Toronto)</option>
                    <option value="America/Vancouver">Pacific Canada (Vancouver)</option>
                    <option value="Europe/London">Europe (London)</option>
                    <option value="Europe/Paris">Europe (Paris)</option>
                    <option value="Asia/Tokyo">Asia (Tokyo)</option>
                    <option value="Australia/Sydney">Australia (Sydney)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSync}
                  disabled={syncing}
                  style={{ ...styles.btn, ...styles.btnPrimary }}
                >
                  {syncing ? 'Syncing…' : 'Add to Google Calendar'}
                </button>
              </>
            )}
            {syncResult && accessToken && (
              <div style={styles.syncResult}>
                <p style={styles.success}>Created {syncResult.created} event(s).</p>
                {syncResult.errors.length > 0 && (
                  <ul style={styles.errorList}>
                    {syncResult.errors.map((msg, i) => (
                      <li key={i} style={styles.errorItem}>{msg}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        </>
      )}

      <footer style={styles.footer}>
        Supports PDF and images (JPEG, PNG, WebP, GIF). Events are grouped by course.
      </footer>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 720,
    margin: '0 auto',
    padding: '2rem 1.5rem',
  },
  header: {
    marginBottom: '2rem',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: 500,
    margin: 0,
    color: 'var(--g-text)',
    letterSpacing: '-0.01em',
  },
  subtitle: {
    color: 'var(--g-text-secondary)',
    margin: '0.5rem 0 0',
    fontSize: '0.875rem',
    fontWeight: 400,
  },
  bannerError: {
    background: 'var(--g-error-bg)',
    color: 'var(--g-error)',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--g-radius)',
    marginBottom: '1.5rem',
    fontSize: '0.875rem',
  },
  section: {
    background: 'var(--g-surface)',
    border: '1px solid var(--g-border)',
    borderRadius: 'var(--g-radius)',
    boxShadow: 'var(--g-shadow-1)',
    padding: '1.5rem',
    marginBottom: '1.5rem',
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: 500,
    margin: '0 0 0.75rem',
    color: 'var(--g-text)',
  },
  uploadRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
    alignItems: 'center',
  },
  fileInput: {
    padding: '0.5rem 0.75rem',
    color: 'var(--g-text)',
    background: 'var(--g-surface)',
    border: '1px solid var(--g-border)',
    borderRadius: 'var(--g-radius)',
    fontSize: '0.875rem',
  },
  courseInput: {
    padding: '0.5rem 0.75rem',
    background: 'var(--g-surface)',
    border: '1px solid var(--g-border)',
    borderRadius: 'var(--g-radius)',
    color: 'var(--g-text)',
    width: 180,
    fontSize: '0.875rem',
  },
  btn: {
    padding: '0.5rem 1.5rem',
    borderRadius: 'var(--g-radius)',
    border: 'none',
    fontWeight: 500,
    fontSize: '0.875rem',
  },
  btnPrimary: {
    background: 'var(--g-primary)',
    color: '#fff',
  },
  error: {
    color: 'var(--g-error)',
    margin: '0.75rem 0 0',
    fontSize: '0.875rem',
  },
  muted: {
    color: 'var(--g-text-secondary)',
    fontSize: '0.875rem',
    margin: '0 0 1rem',
  },
  timezoneRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1rem',
  },
  timezoneLabel: {
    fontSize: '0.875rem',
    color: 'var(--g-text)',
  },
  timezoneSelect: {
    padding: '0.5rem 0.75rem',
    background: 'var(--g-surface)',
    border: '1px solid var(--g-border)',
    borderRadius: 'var(--g-radius)',
    color: 'var(--g-text)',
    fontSize: '0.875rem',
    minWidth: 200,
  },
  courseBlock: {
    marginBottom: '1.5rem',
  },
  courseHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  removeCourseBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--g-text-secondary)',
    fontSize: '0.8125rem',
    padding: '0.25rem 0.5rem',
  },
  eventList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  eventItem: {
    display: 'grid',
    gridTemplateColumns: '1fr 120px 80px 36px',
    gap: '0.5rem',
    alignItems: 'center',
    padding: '0.5rem 0',
    borderBottom: '1px solid var(--g-border)',
  },
  eventTitleInput: {
    padding: '0.4rem 0.6rem',
    background: 'var(--g-surface)',
    border: '1px solid var(--g-border)',
    borderRadius: 'var(--g-radius)',
    color: 'var(--g-text)',
    fontSize: '0.875rem',
  },
  eventDateInput: {
    padding: '0.4rem 0.6rem',
    background: 'var(--g-surface)',
    border: '1px solid var(--g-border)',
    borderRadius: 'var(--g-radius)',
    color: 'var(--g-text)',
    fontSize: '0.875rem',
  },
  eventTimeInput: {
    padding: '0.4rem 0.6rem',
    background: 'var(--g-surface)',
    border: '1px solid var(--g-border)',
    borderRadius: 'var(--g-radius)',
    color: 'var(--g-text)',
    fontSize: '0.875rem',
  },
  removeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--g-text-secondary)',
    fontSize: '1.25rem',
    lineHeight: 1,
    padding: 0,
  },
  syncResult: {
    marginTop: '1rem',
  },
  success: {
    color: 'var(--g-success)',
    margin: 0,
    fontSize: '0.875rem',
  },
  errorList: {
    margin: '0.5rem 0 0',
    paddingLeft: '1.25rem',
    color: 'var(--g-error)',
    fontSize: '0.8125rem',
  },
  errorItem: {
    marginBottom: '0.25rem',
  },
  footer: {
    color: 'var(--g-text-secondary)',
    fontSize: '0.8125rem',
    marginTop: '2rem',
  },
};
