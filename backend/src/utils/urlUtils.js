// CONCEPT: Hoisting
const AppError = require('./AppError');

// These exports appear BEFORE the function definitions below, and that works.
// Function declarations are hoisted: JavaScript creates the whole function when
// the module starts, before any line of code runs.
module.exports = { normalizeUrl, isValidUrl, hostnameOf, safeNormalize };

/**
 * Turns small variations of the same address into one canonical URL, so
 * "https://x.com/a/", "https://x.com/a#top" and "https://x.com/a?utm_source=wa"
 * are all saved as "https://x.com/a".
 */
function normalizeUrl(input) {
  if (!isValidUrl(input)) {
    // isValidUrl is also hoisted, even though it is defined further down.
    throw new AppError(400, 'Invalid URL. Use a full address starting with http:// or https://');
  }
  const u = new URL(String(input).trim());
  u.hash = '';
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'si'].forEach((p) =>
    u.searchParams.delete(p)
  );
  let out = u.toString();
  if (out.endsWith('/') && u.pathname !== '/' && !u.search) out = out.slice(0, -1);
  return out;
}

function isValidUrl(input) {
  try {
    const u = new URL(String(input).trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

// Same as normalizeUrl, but returns null instead of throwing (used for bulk import).
function safeNormalize(input) {
  try {
    return normalizeUrl(input);
  } catch {
    return null;
  }
}

// If these were written as:   const normalizeUrl = (input) => { ... };
// the module.exports line at the top would throw:
//   ReferenceError: Cannot access 'normalizeUrl' before initialization
// because let/const are hoisted too, but stay in the "temporal dead zone" (TDZ)
// until their line runs. A `var` would be hoisted as `undefined` instead.
