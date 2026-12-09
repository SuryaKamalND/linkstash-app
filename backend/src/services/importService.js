// CONCEPT: Event loop
const Link = require('../models/Link');
const { safeNormalize, hostnameOf } = require('../utils/urlUtils');
const { refreshPreview } = require('./linkService');

const BATCH_SIZE = 5;

/**
 * Bulk import. Saves every new URL immediately as "pending", then fills in the
 * previews AFTER the HTTP response has been sent.
 *
 * Why: 20 previews x up to 8 seconds each could take minutes. If we awaited
 * them, the browser would wait (or time out). Instead the client gets 202 Accepted
 * in milliseconds and the cards fill in over the next few seconds.
 */
async function startImport(rawUrls) {
  const normalized = rawUrls.map(safeNormalize).filter(Boolean);
  const valid = [...new Set(normalized)]; // drop repeats inside the list

  const existing = await Link.distinct('url', { url: { $in: valid } });
  const toInsert = valid.filter((u) => !existing.includes(u));

  const docs = await Link.insertMany(
    toInsert.map((url) => ({ url, title: hostnameOf(url), siteName: hostnameOf(url) })) // previewStatus defaults to 'pending'
  );

  // Do NOT await this. setImmediate schedules the callback for the "check" phase
  // of the event loop, which runs after the current work (sending the 202 response)
  // is finished. The request handler returns right away.
  setImmediate(() => {
    processInBatches(docs.map((d) => d._id)).catch((err) => console.error('import failed:', err.message));
  });

  return {
    queued: docs.length,
    skipped: {
      invalid: rawUrls.length - normalized.length,
      duplicates: normalized.length - docs.length, // repeats in the list + links already saved
    },
  };
}

async function processInBatches(ids) {
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batch = ids.slice(i, i + BATCH_SIZE);

    // 5 preview requests run at the same time. While they wait on the network,
    // Node's single JavaScript thread is free: the event loop keeps serving other
    // HTTP requests. When a response arrives, its callback is queued and runs as
    // soon as the call stack is empty.
    // allSettled (not all): one failed link must not stop the rest of the batch.
    const results = await Promise.allSettled(batch.map((id) => refreshPreview(id)));

    const failed = results.filter((r) => r.status === 'rejected').length;
    console.log(`import batch ${i / BATCH_SIZE + 1}: ${batch.length - failed} done, ${failed} failed`);
  }
}

module.exports = { startImport };
