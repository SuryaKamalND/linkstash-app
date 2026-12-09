const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validateObjectId = require('../middleware/validateObjectId');
const links = require('../controllers/linkController');

const router = express.Router();

router.post('/', asyncHandler(links.create));
router.get('/', asyncHandler(links.list));
router.post('/import', asyncHandler(links.importLinks)); // before "/:id" routes
router.get('/:id', validateObjectId, asyncHandler(links.getOne));
router.patch('/:id', validateObjectId, asyncHandler(links.update));
router.delete('/:id', validateObjectId, asyncHandler(links.remove));
router.post('/:id/refresh-preview', validateObjectId, asyncHandler(links.refreshPreview));

module.exports = router;
