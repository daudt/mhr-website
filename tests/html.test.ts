import { describe, it, expect } from 'vitest';
const { escapeHtml, safeUrl, linkHtml } = require('../lib/html');
const { formatWorkout } = require('../lib/workouts');

const SCRIPT = '<img src=x onerror=alert(1)>';

describe('html helpers', () => {
  it('escapes text, including quotes, and treats missing values as empty', () => {
    expect(escapeHtml(`<b>"Tom" & 'Al'</b>`)).toBe('&lt;b&gt;&quot;Tom&quot; &amp; &#39;Al&#39;&lt;/b&gt;');
    expect(escapeHtml(undefined)).toBe('');
  });

  it('accepts http(s) links only', () => {
    expect(safeUrl('https://example.com/a?b=1')).toBe('https://example.com/a?b=1');
    for (const url of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', 'not a url', null]) {
      expect(safeUrl(url)).toBeNull();
    }
  });

  it('cannot be broken out of an href, and shows only the label for an unsafe link', () => {
    expect(linkHtml('https://x.com/" onclick="alert(1)', 'Map')).not.toContain('" onclick');
    expect(linkHtml('javascript:alert(1)', 'Map')).toBe('Map');
  });
});

describe('formatWorkout', () => {
  const workout = {
    date: '2026-12-26', time: '7:00 AM', description: 'Easy <5k\n2 mi',
    location: { name: 'St. Vrain', address: 'Longmont', map_link: 'https://maps.app.goo.gl/x' },
    google_calendar_link: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=a',
    apple_calendar_link: 'data:text/calendar;base64,QUJD',
  };

  it('shows a practice with its map and calendar links', () => {
    const html = formatWorkout(workout);
    expect(html).toContain('<h3>Saturday, December 26, 2026 – 7:00 AM</h3>');
    expect(html).toContain('href="https://maps.app.goo.gl/x"');
    expect(html).toContain('Easy &lt;5k\n2 mi');
    expect(html).toContain('>Google</a> | <a href="data:text/calendar;base64,QUJD"');
    expect(formatWorkout(workout, { keepLineBreaks: true })).toContain('Easy &lt;5k<br>2 mi');
  });

  it('shows the reason and no calendar links when cancelled', () => {
    const html = formatWorkout({ ...workout, cancelled: true, cancellation_reason: 'Cold & windy' });
    expect(html).toContain('Cold &amp; windy');
    expect(html).not.toContain('calendar-links');
  });

  it('never outputs HTML or unsafe links from the data', () => {
    const html = formatWorkout({
      date: '2026-12-26', time: SCRIPT, description: SCRIPT, cancelled: true, cancellation_reason: SCRIPT,
      location: { name: SCRIPT, address: SCRIPT, map_link: 'javascript:alert(1)' },
    }) + formatWorkout({
      ...workout, google_calendar_link: 'javascript:alert(1)', apple_calendar_link: 'data:text/calendar;base64,x" onclick="alert(1)',
    });
    expect(html).not.toContain('<img');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('onclick');
  });
});
