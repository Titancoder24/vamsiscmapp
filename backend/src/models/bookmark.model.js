const mongoose = require("mongoose");

const bookmarkSchema = new mongoose.Schema(
  {
    bookmarkId: {
      type: String,
      required: false, // Auto-generated in pre-save hook
      unique: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    itemId: {
      type: String,
      required: true,
      index: true,
    },
    itemType: {
      type: String,
      required: true,
      enum: ["rss", "article"],
      default: "rss",
    },
    title: {
      type: String,
      required: true,
    },
    url: {
      type: String,
    },
    content: {
      type: String,
    },
    content_text: {
      type: String,
    },
    content_html: {
      type: String,
    },
    tags: [String],
    authors: [
      {
        name: String,
      },
    ],
    image: {
      type: String,
    },
    source: {
      type: String,
    },
    date: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

// Index for efficient queries
bookmarkSchema.index({ student: 1, createdAt: -1 });
bookmarkSchema.index({ student: 1, itemId: 1 }, { unique: true });

// Pre-save middleware to generate bookmarkId
bookmarkSchema.pre("save", function (next) {
  if (!this.bookmarkId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    this.bookmarkId = `BM${timestamp}${random}`;
  }
  next();
});

const Bookmark = mongoose.model("Bookmark", bookmarkSchema);

module.exports = Bookmark;

