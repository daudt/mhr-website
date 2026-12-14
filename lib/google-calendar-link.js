/**
 * "Subscribe with Google Calendar" links for our .ics feeds.
 *
 * On a computer or an iPhone the link opens calendar.google.com, which takes
 * the feed as an unencoded webcal:// URL in cid= (see
 * e2e/calendar-subscribe.spec.ts for why not https or percent-encoded).
 *
 * On Android the link opens the Google Calendar app instead, and the app
 * base64-decodes cid (Google's own calendar share links carry base64 calendar
 * IDs). A plain webcal:// URL turns into garbage there: 'Add calendar
 * "���jY���b..." to your account?'. So on Android the cid is the base64 of the
 * same webcal:// URL, unpadded like Google's own links.
 *
 * The pages keep the browser form in their HTML (it works without JavaScript)
 * and this script swaps in the Android form when it applies.
 *
 * Loaded by calendar.html and races.html with a plain <script> tag and
 * required by the tests.
 */

const GOOGLE_RENDER_URL = 'https://calendar.google.com/calendar/r?cid=';

function toBase64(text) {
  if (typeof btoa === 'function') return btoa(text);
  return Buffer.from(text, 'utf8').toString('base64'); // Node, for the tests
}

function isAndroid(userAgent) {
  return /Android/i.test(userAgent || '');
}

function googleSubscribeUrl(feedUrl, userAgent) {
  const webcal = feedUrl.replace(/^https?:\/\//, 'webcal://');
  if (!isAndroid(userAgent)) return GOOGLE_RENDER_URL + webcal;
  const cid = toBase64(webcal).replace(/=+$/, '');
  return GOOGLE_RENDER_URL + encodeURIComponent(cid);
}

function updateGoogleSubscribeLinks(doc, userAgent) {
  doc.querySelectorAll('a.google-btn[data-feed-url]').forEach((link) => {
    link.href = googleSubscribeUrl(link.dataset.feedUrl, userAgent);
  });
}

if (typeof document !== 'undefined') {
  const run = () => updateGoogleSubscribeLinks(document, navigator.userAgent);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
}

if (typeof module !== 'undefined') {
  module.exports = { googleSubscribeUrl, isAndroid, updateGoogleSubscribeLinks };
}
