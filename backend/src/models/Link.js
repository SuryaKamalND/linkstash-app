// CONCEPT: Schema modeling (Mongo)
const mongoose = require('mongoose');

const linkSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'URL is required'],
      unique: true, // creates a unique index: the database itself blocks duplicates
      trim: true,
      match: [/^https?:\/\/.+/i, 'URL must start with http:// or https://'],
    },

    // Filled from the Microlink preview API (may stay empty if the preview fails)
    title: { type: String, trim: true, maxlength: 300, default: '' },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    imageUrl: { type: String, default: '' },
    siteName: { type: String, default: '' },
    previewStatus: {
      type: String,
      enum: ['pending', 'ok', 'failed'],
      default: 'pending',
    },

    // Written by the user
    note: { type: String, trim: true, maxlength: [500, 'Note is too long (max 500 characters)'], default: '' },
    tags: {
      // Embedded array of strings: tags are always read together with the link,
      // so a separate Tags collection would only add an extra query.
      type: [{ type: String, lowercase: true, trim: true, maxlength: 30 }],
      validate: {
        validator: (arr) => arr.length <= 10,
        message: 'Max 10 tags',
      },
      default: [],
    },
    isRead: { type: Boolean, default: false },
    isFavorite: { type: Boolean, default: false },
  },
  { timestamps: true } // adds createdAt + updatedAt automatically
);

// Indexes for the queries the app actually runs
linkSchema.index({ tags: 1 });                  // filter by tag (multikey index on an array)
linkSchema.index({ isRead: 1, createdAt: -1 }); // "unread, newest first"

module.exports = mongoose.model('Link', linkSchema);
