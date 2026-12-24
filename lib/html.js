/**
 * Helpers for putting data into HTML strings.
 *
 * The JSON files behind the pages are filled from emails and web pages, so
 * their text must never be treated as HTML: a script in it would run on the
 * same origin as the admin page.
 *
 * Loaded by the pages with a plain <script> tag and required by the tests, so
 * it must stay free of browser- or Node-only APIs.
 */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** The URL if it is http(s), otherwise null (javascript:, data:, not a URL). */
function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch (e) {
    return null;
  }
}

/**
 * A link to url, or just the label if url is not http(s).
 * labelHtml and attributes are HTML: escape any data in them first.
 */
function linkHtml(url, labelHtml, attributes = '') {
  const safe = safeUrl(url);
  if (!safe) return labelHtml;
  return `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener"${attributes ? ` ${attributes}` : ''}>${labelHtml}</a>`;
}

if (typeof module !== 'undefined') {
  module.exports = { escapeHtml, safeUrl, linkHtml };
}
