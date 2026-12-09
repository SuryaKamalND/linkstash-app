const mongoose = require('mongoose');

// Rejects malformed ids like "123" with a clean 400, before Mongoose throws a CastError.
function validateObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  next();
}

module.exports = validateObjectId;
