/**
 * Formats one runner's line on race-results.html.
 *
 * A result can carry an `official` section, added by mhr-processor's race
 * lookup job when it found and verified the runner in the race's official
 * results. Then the official time and places are shown, with a link to the
 * results page; otherwise the line is what the coach's email said.
 *
 * Loaded by race-results.html after lib/html.js with a plain <script> tag and required by the
 * tests, so it must stay free of browser- or Node-only APIs.
 */

if (typeof module !== 'undefined') {
  var { escapeHtml, safeUrl, linkHtml } = require('./html');
}

/**
 * years.json is maintained by hand, but mhr-processor starts a new results
 * file with the year's first race. Adds the current year once its file exists.
 * hasResults(year) resolves to whether it does.
 */
async function withCurrentYear(years, currentYear, hasResults) {
  const year = String(currentYear);
  if (years.includes(year) || !(await hasResults(year).catch(() => false))) return years;
  return [year, ...years];
}

function formatResultLine(result) {
  let html = escapeHtml(result.runner || '');
  const official = result.official;

  if (!official) {
    if (result.placement) html += ` – ${escapeHtml(result.placement)}`;
    if (result.division) html += ` ${escapeHtml(result.division)}`;
    if (result.time) html += ` – ${escapeHtml(result.time)}`;
    return html;
  }

  const parts = [];
  const time = official.chip_time || official.gun_time;
  if (time) parts.push(escapeHtml(time));
  if (official.age_group_place) {
    const group = official.age_group ? ` ${escapeHtml(official.age_group)}` : ' age group';
    parts.push(`${escapeHtml(official.age_group_place)}${group}`);
  }
  if (official.overall_place) parts.push(`${escapeHtml(official.overall_place)} overall`);
  if (parts.length) html += ` – ${parts.join(' · ')}`;

  if (safeUrl(official.results_url)) {
    html += ' ' + linkHtml(official.results_url, '✓ official',
      'class="official-result" title="Verified against the official results"');
  }
  return html;
}

if (typeof module !== 'undefined') {
  module.exports = { formatResultLine, withCurrentYear };
}
