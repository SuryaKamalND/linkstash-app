// Turns user search text into a safe literal for a RegExp.
// Without this, typing ".*" would match everything, and some patterns can make
// the regex engine extremely slow (ReDoS).
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = escapeRegex;
