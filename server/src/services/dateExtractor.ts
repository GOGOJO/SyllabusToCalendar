import * as chrono from 'chrono-node';

export interface ExtractedEvent {
  id: string;
  title: string;
  date: string; // ISO date
  time?: string; // HH:mm or null if not specified
  datetime?: string; // ISO datetime if both date and time
  description?: string;
  raw?: string; // original line/snippet
}

const EVENT_KEYWORDS = [
  'midterm', 'final', 'exam', 'quiz', 'test', 'deadline', 'due', 'project',
  'assignment', 'paper', 'presentation', 'lab', 'discussion', 'review',
  'drop date', 'withdraw', 'holiday', 'break', 'no class', 'lecture',
  'office hours', 'submission', 'submit',
];

function normalizeTitle(s: string): string {
  return s.replace(/\s+/g, ' ').trim().slice(0, 200) || 'Untitled Event';
}

function isEventLike(text: string): boolean {
  const lower = text.toLowerCase();
  return EVENT_KEYWORDS.some((k) => lower.includes(k)) || /\b(exam|due|deadline)\b/i.test(lower);
}

// Match "2:00 PM", "2:00PM", "14:00", "11:59 PM", "8:00 AM"
const TIME_PATTERN = /\b(\d{1,2}):(\d{2})\s*(AM|PM)?\b/i;

function parseTimeFromSegment(segment: string): { hours: number; minutes: number } | null {
  const m = segment.match(TIME_PATTERN);
  if (!m) return null;
  let hours = parseInt(m[1], 10);
  const minutes = parseInt(m[2], 10);
  const ampm = (m[3] || '').toUpperCase();
  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  if (hours >= 24) hours = 23;
  return { hours, minutes };
}

/**
 * Parse a date (and optional time) from text using chrono.
 * Falls back to regex for time if chrono doesn't detect it.
 * Returns ISO date string and optional time (local time for display).
 */
export function parseDateFromText(text: string): { date: string; time?: string; datetime?: string } | null {
  const ref = new Date();
  const results = chrono.parse(text, ref, { forwardDate: true });
  if (!results.length) return null;
  const first = results[0];
  const start = first.start;
  const date = start.date();
  const isoDate = date.toISOString().slice(0, 10);
  let hasTime = start.isCertain('hour');
  let hours = date.getHours();
  let minutes = date.getMinutes();

  if (!hasTime) {
    const fallback = parseTimeFromSegment(text);
    if (fallback) {
      hasTime = true;
      hours = fallback.hours;
      minutes = fallback.minutes;
    }
  }

  const time = hasTime
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
    : undefined;
  const datetime = hasTime
    ? (() => {
        const d = new Date(isoDate + 'T00:00:00');
        d.setHours(hours, minutes, 0, 0);
        return d.toISOString();
      })()
    : undefined;
  return { date: isoDate, time, datetime };
}

/**
 * Extract events (title + date/time) from raw syllabus text.
 * Handles tables, bullets, and paragraphs by line-based and chunk-based parsing.
 */
export function extractEventsFromText(
  rawText: string,
  options: { courseName?: string } = {}
): ExtractedEvent[] {
  const events: ExtractedEvent[] = [];
  const seen = new Set<string>();
  const courseName = options.courseName || 'Course';

  // Normalize: replace multiple spaces/newlines with single newline, split into lines
  const normalized = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/ +/g, ' ')
    .trim();
  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);

  // Also consider chunks joined by " | " or "  " (table-like)
  const chunks: string[] = [];
  for (const line of lines) {
    const parts = line.split(/\s*\|\s*/).map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1) {
      parts.forEach((p) => chunks.push(p));
      chunks.push(line); // full line might contain "Event | Date"
    } else {
      chunks.push(line);
    }
  }

  const toProcess = [...lines, ...chunks];
  for (const segment of toProcess) {
    if (segment.length < 5) continue;
    const parsed = parseDateFromText(segment);
    if (!parsed) continue;
    if (!isEventLike(segment)) continue;

    // Derive title: use "course midterm"/"course final" for exams, else clean up segment
    const title = deriveTitle(segment, parsed, courseName);
    const key = `${title}|${parsed.date}|${parsed.time ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);

    events.push({
      id: `evt-${events.length}-${Date.now()}`,
      title: normalizeTitle(title),
      date: parsed.date,
      time: parsed.time,
      datetime: parsed.datetime,
      description: 'Imported from syllabus',
      raw: segment.slice(0, 300),
    });
  }

  // Dedupe by (date, title) and sort by date
  const byKey = new Map<string, ExtractedEvent>();
  for (const e of events) {
    const k = `${e.date}-${e.title}`;
    if (!byKey.has(k)) byKey.set(k, e);
  }
  const sorted = Array.from(byKey.values()).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return sorted;
}

type EventType = 'midterm' | 'final' | null;

function detectEventType(segment: string): EventType {
  const lower = segment.toLowerCase();
  // Check "final" first (handles "final exam", "cumulative final", OCR without spaces like "finalexam")
  if (/\bfinal\b/.test(lower) || lower.includes('finalexam')) {
    return 'final';
  }
  if (/\bmidterm\b/.test(lower) || lower.includes('midtermexam')) {
    return 'midterm';
  }
  return null;
}

function deriveTitle(
  segment: string,
  parsed: { date: string; time?: string },
  courseName: string
): string {
  const eventType = detectEventType(segment);
  if (eventType === 'midterm') {
    return `${courseName} midterm`;
  }
  if (eventType === 'final') {
    return `${courseName} final`;
  }

  // For other event types, try to remove date parts for a cleaner title
  let t = segment;
  const datePatterns = [
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s*\d{4}\b/gi,
    /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
    /\b\d{4}-\d{2}-\d{2}\b/g,
    /\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*\.?,?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s*\d{4}\b/gi,
    /\b\d{1,2}:\d{2}\s*(AM|PM)?\b/gi,
  ];
  for (const p of datePatterns) {
    t = t.replace(p, ' ');
  }
  t = t.replace(/\s+/g, ' ').trim();
  return t.length >= 3 ? t : segment;
}
