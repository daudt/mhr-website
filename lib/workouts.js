/**
 * Formats one practice for index.html and calendar.html.
 *
 * Loaded after lib/html.js with a plain <script> tag and required by the
 * tests, so it must stay free of browser- or Node-only APIs.
 */

if (typeof module !== 'undefined') {
  var { escapeHtml, safeUrl, linkHtml } = require('./html');
}

const ICS_LINK = /^data:text\/calendar;base64,[A-Za-z0-9+/=]+$/;

function formatWorkout(workout, { keepLineBreaks = false } = {}) {
  // Parse date as local time (not UTC) to avoid timezone shift issues
  const [year, month, day] = workout.date.split('-').map(Number);
  const dateStr = new Date(year, month - 1, day).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const isCancelled = workout.cancelled === true;
  let html = `<div class="workout-item${isCancelled ? ' workout-cancelled' : ''}">`;

  if (isCancelled) {
    const reason = workout.cancellation_reason || 'Practice cancelled';
    html += `<div class="cancelled-banner"><i class="fas fa-ban"></i> ${escapeHtml(reason)}</div>`;
  }

  html += `<h3>${dateStr} – ${escapeHtml(workout.time)}</h3>`;

  const location = workout.location;
  if (location && location.name) {
    html += `<p><strong>Location:</strong> ${linkHtml(location.map_link, escapeHtml(location.name))}`;
    if (location.address) {
      html += `<br><span class="location-address">${escapeHtml(location.address)}</span>`;
    }
    html += '</p>';
  }

  if (workout.description) {
    const description = escapeHtml(workout.description);
    html += `<p>${keepLineBreaks ? description.replace(/\n/g, '<br>') : description}</p>`;
  }

  // Add calendar links if available (skip for cancelled workouts)
  const links = [];
  if (safeUrl(workout.google_calendar_link)) {
    links.push(linkHtml(workout.google_calendar_link, 'Google', 'title="Add to Google Calendar"'));
  }
  if (ICS_LINK.test(workout.apple_calendar_link)) {
    links.push(`<a href="${workout.apple_calendar_link}" download="workout.ics" title="Add to Apple Calendar / Outlook">Apple/Outlook</a>`);
  }
  if (!isCancelled && links.length) {
    html += `<p class="calendar-links"><i class="fas fa-calendar-plus"></i> Add to calendar: ${links.join(' | ')}</p>`;
  }

  return html + '</div>';
}

if (typeof module !== 'undefined') {
  module.exports = { formatWorkout };
}
