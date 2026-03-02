import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  extractEventsFromText,
  parseDateFromText,
} from './dateExtractor.js';

describe('parseDateFromText', () => {
  it('parses ISO-style date', () => {
    const r = parseDateFromText('2025-03-15');
    assert.ok(r);
    assert.strictEqual(r!.date, '2025-03-15');
  });

  it('parses US month/day/year', () => {
    const r = parseDateFromText('March 15, 2025');
    assert.ok(r);
    assert.strictEqual(r!.date, '2025-03-15');
  });

  it('parses date with time', () => {
    const r = parseDateFromText('Final Exam March 20, 2025 at 3:00 PM');
    assert.ok(r);
    assert.strictEqual(r!.date, '2025-03-20');
    assert.ok(r!.time);
    assert.ok(r!.datetime);
  });

  it('parses time from fallback when chrono misses it', () => {
    const r = parseDateFromText('Midterm Exam October 15, 2025, 2:00 PM');
    assert.ok(r);
    assert.strictEqual(r!.date, '2025-10-15');
    assert.ok(r!.time, 'time should be extracted');
    assert.ok(r!.datetime, 'datetime should be set for calendar');
  });

  it('parses "Due Oct 10"', () => {
    const r = parseDateFromText('Project due Oct 10');
    assert.ok(r);
    assert.match(r!.date, /^\d{4}-10-10$/);
  });

  it('returns null for non-dates', () => {
    assert.strictEqual(parseDateFromText('Hello world'), null);
    assert.strictEqual(parseDateFromText('Chapter 5'), null);
  });
});

describe('extractEventsFromText', () => {
  it('extracts midterm and final from syllabus-like text', () => {
    const text = `
      Midterm Exam: March 10, 2025
      Final Exam: May 15, 2025 2:00 PM
    `;
    const events = extractEventsFromText(text);
    assert.ok(events.length >= 2);
    const titles = events.map((e) => e.title);
    assert.ok(titles.some((t) => /midterm/i.test(t)));
    assert.ok(titles.some((t) => /final/i.test(t)));
    assert.ok(events.every((e) => e.date && /^\d{4}-\d{2}-\d{2}$/.test(e.date)));
  });

  it('extracts deadlines and due dates', () => {
    const text = `
      Assignment 1 due February 14, 2025
      Project deadline: March 1, 2025
    `;
    const events = extractEventsFromText(text);
    assert.ok(events.length >= 1);
    assert.ok(events.every((e) => e.id && e.title && e.date));
  });

  it('handles table-like content', () => {
    const text = `
      Event          | Date
      Midterm        | March 10, 2025
      Final          | May 15, 2025
    `;
    const events = extractEventsFromText(text);
    assert.ok(events.length >= 1);
  });

  it('assigns description', () => {
    const text = 'Midterm Exam March 10, 2025';
    const events = extractEventsFromText(text, { courseName: 'CS 101' });
    assert.ok(events.length >= 1);
    assert.strictEqual(events[0].description, 'Imported from syllabus');
  });

  it('returns empty array for text with no dates', () => {
    const text = 'Welcome to the course. Read chapter 1.';
    const events = extractEventsFromText(text);
    assert.deepStrictEqual(events, []);
  });
});
