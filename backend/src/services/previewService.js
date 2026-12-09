// CONCEPT: 3rd-party API integration + async/await
const env = require('../config/env');
const { hostnameOf } = require('../utils/urlUtils');

const MICROLINK_ENDPOINT = 'https://api.microlink.io/';

/**
 * Asks the Microlink API for a page's title, description, image and site name.
 * NEVER throws: if Microlink is slow, down, or over its rate limit, we return a
 * fallback preview (hostname as title) with previewStatus "failed".
 * Saving the link matters more than its thumbnail.
 */
async function getPreview(url) {
  const controller = new AbortController();
  // Give up after PREVIEW_TIMEOUT_MS so a slow website can't block saving.
  const timer = setTimeout(() => controller.abort(), env.PREVIEW_TIMEOUT_MS);

  try {
    // The page URL is a query parameter, so it must be encoded (& ? # would break it).
    const endpoint = `${MICROLINK_ENDPOINT}?url=${encodeURIComponent(url)}`;
    const headers = env.MICROLINK_API_KEY ? { 'x-api-key': env.MICROLINK_API_KEY } : {};

    const res = await fetch(endpoint, { signal: controller.signal, headers });
    if (!res.ok) throw new Error(`Microlink HTTP ${res.status}`);

    const body = await res.json();
    if (body.status !== 'success') throw new Error(`Microlink status ${body.status}`);

    // Map THEIR response shape to OUR shape.
    const d = body.data || {};
    return {
      title: (d.title || hostnameOf(url)).slice(0, 300),
      description: (d.description || '').slice(0, 1000),
      imageUrl: d.image?.url || d.logo?.url || '',
      siteName: d.publisher || hostnameOf(url),
      previewStatus: 'ok',
    };
  } catch (err) {
    const reason = err.name === 'AbortError' ? `timeout after ${env.PREVIEW_TIMEOUT_MS}ms` : err.message;
    console.warn(`preview failed for ${url}: ${reason}`);
    return fallbackPreview(url);
  } finally {
    clearTimeout(timer); // always clean up the timer, success or failure
  }
}

function fallbackPreview(url) {
  return {
    title: hostnameOf(url),
    description: '',
    imageUrl: '',
    siteName: hostnameOf(url),
    previewStatus: 'failed',
  };
}

module.exports = { getPreview };
