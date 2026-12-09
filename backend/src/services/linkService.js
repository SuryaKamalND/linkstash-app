// CONCEPT: CRUD operations (Mongo)
const Link = require('../models/Link');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');
const { normalizeUrl } = require('../utils/urlUtils');
const { getPreview } = require('./previewService');

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  title: { title: 1 },
};

const EDITABLE_FIELDS = ['note', 'tags', 'isRead', 'isFavorite'];

// CREATE
async function createLink({ url, tags = [], note = '' }) {
  const cleanUrl = normalizeUrl(url);

  // Friendly 409 before calling the preview API.
  // (The unique index still protects us if two requests race.)
  if (await Link.exists({ url: cleanUrl })) {
    throw new AppError(409, 'Link already saved');
  }

  const preview = await getPreview(cleanUrl);
  return Link.create({ url: cleanUrl, tags: cleanTags(tags), note, ...preview });
}

// READ many: search + filters + sort
async function listLinks(query = {}) {
  const filter = buildFilter(query);
  const sort = SORTS[query.sort] || SORTS.newest;
  const links = await Link.find(filter).sort(sort).limit(200).lean();
  return { count: links.length, links };
}

function buildFilter({ search, tag, unread, favorite }) {
  const filter = {};
  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i'); // case-insensitive, user text escaped
    filter.$or = [{ title: rx }, { note: rx }, { url: rx }];
  }
  if (tag) filter.tags = String(tag).toLowerCase();       // matches if the array contains the tag
  if (unread === 'true') filter.isRead = false;
  if (favorite === 'true') filter.isFavorite = true;
  return filter;
}

// READ one
async function getLink(id) {
  const link = await Link.findById(id).lean();
  if (!link) throw new AppError(404, 'Link not found');
  return link;
}

// UPDATE (only whitelisted fields; everything else in the body is ignored)
async function updateLink(id, body) {
  const updates = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) updates[field] = body[field];
  }
  if (updates.tags !== undefined) {
    if (!Array.isArray(updates.tags)) throw new AppError(400, 'tags must be an array');
    updates.tags = cleanTags(updates.tags);
  }

  const link = await Link.findByIdAndUpdate(id, updates, {
    new: true,           // return the document AFTER the update
    runValidators: true, // apply schema validation (max 10 tags, note length) to updates too
  }).lean();
  if (!link) throw new AppError(404, 'Link not found');
  return link;
}

// DELETE
async function deleteLink(id) {
  const deleted = await Link.findByIdAndDelete(id);
  if (!deleted) throw new AppError(404, 'Link not found');
}

// Re-run the preview API for one link (used by "Retry preview" and by bulk import)
async function refreshPreview(id) {
  const link = await Link.findById(id);
  if (!link) throw new AppError(404, 'Link not found');
  Object.assign(link, await getPreview(link.url));
  await link.save();
  return link.toObject();
}

// All distinct tags in use, for the filter dropdown
async function listTags() {
  const tags = await Link.distinct('tags');
  return tags.sort();
}

// "React, react , ,exam" -> ["react", "exam"]
function cleanTags(tags) {
  return [...new Set(tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];
}

module.exports = { createLink, listLinks, getLink, updateLink, deleteLink, refreshPreview, listTags };
