import { describe, it, expect } from 'vitest';
const { googleSubscribeUrl, isAndroid } = require('../lib/google-calendar-link');

const FEED = 'https://milehighrunners.com/calendar.ics';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1';
const DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36';

describe('googleSubscribeUrl', () => {
  it('gives browsers an unencoded webcal:// cid', () => {
    for (const ua of [IPHONE, DESKTOP, undefined]) {
      expect(googleSubscribeUrl(FEED, ua)).toBe(
        'https://calendar.google.com/calendar/r?cid=webcal://milehighrunners.com/calendar.ics');
    }
  });

  it('gives Android a base64 cid that decodes to the webcal:// URL', () => {
    const url = googleSubscribeUrl(FEED, ANDROID);
    const cid = decodeURIComponent(new URL(url).searchParams.get('cid') ?? '');
    expect(url.startsWith('https://calendar.google.com/calendar/r?cid=')).toBe(true);
    expect(cid).not.toContain('=');
    expect(cid).not.toContain(':');
    expect(Buffer.from(cid, 'base64').toString('utf8')).toBe('webcal://milehighrunners.com/calendar.ics');
  });

  it('works for the races feed too', () => {
    const cid = new URL(googleSubscribeUrl('https://milehighrunners.com/data/races.ics', ANDROID)).searchParams.get('cid');
    expect(Buffer.from(cid ?? '', 'base64').toString('utf8')).toBe('webcal://milehighrunners.com/data/races.ics');
  });
});

describe('isAndroid', () => {
  it('detects Android user agents only', () => {
    expect(isAndroid(ANDROID)).toBe(true);
    expect(isAndroid(IPHONE)).toBe(false);
    expect(isAndroid(DESKTOP)).toBe(false);
    expect(isAndroid('')).toBe(false);
  });
});
