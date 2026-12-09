const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const links = require('../controllers/linkController');

const router = express.Router();

router.get('/', asyncHandler(links.tags));

module.exports = router;
