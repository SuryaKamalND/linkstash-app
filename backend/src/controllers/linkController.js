const linkService = require('../services/linkService');
const { startImport } = require('../services/importService');
const AppError = require('../utils/AppError');

async function create(req, res) {
  const { url, tags, note } = req.body || {};
  if (!url || typeof url !== 'string') throw new AppError(400, 'url is required');
  if (tags !== undefined && !Array.isArray(tags)) throw new AppError(400, 'tags must be an array of strings');
  const link = await linkService.createLink({ url, tags, note });
  res.status(201).json(link);
}

async function list(req, res) {
  res.json(await linkService.listLinks(req.query));
}

async function getOne(req, res) {
  res.json(await linkService.getLink(req.params.id));
}

async function update(req, res) {
  res.json(await linkService.updateLink(req.params.id, req.body || {}));
}

async function remove(req, res) {
  await linkService.deleteLink(req.params.id);
  res.status(204).end();
}

async function refreshPreview(req, res) {
  res.json(await linkService.refreshPreview(req.params.id));
}

// 202 Accepted: the work has been accepted and will finish in the background.
async function importLinks(req, res) {
  const { urls } = req.body || {};
  if (!Array.isArray(urls) || urls.length === 0 || urls.length > 50) {
    throw new AppError(400, 'urls must be an array of 1 to 50 URLs');
  }
  res.status(202).json(await startImport(urls));
}

async function tags(req, res) {
  res.json(await linkService.listTags());
}

module.exports = { create, list, getOne, update, remove, refreshPreview, importLinks, tags };
