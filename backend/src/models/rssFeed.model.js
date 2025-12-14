const mongoose = require("mongoose");

const rssFeedItemSchema = new mongoose.Schema(
  {
    // RSS Feed Item ID (from the feed itself)
    feedItemId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    
    // Basic information
    url: {
      type: String,
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      index: true
    },
    content_text: {
      type: String,
      default: ""
    },
    content_html: {
      type: String,
      default: ""
    },
    date_published: {
      type: Date,
      required: true,
      index: true
    },
    
    // Authors
    authors: [{
      name: {
        type: String,
        required: true
      }
    }],
    
    // Media
    image: {
      type: String,
      default: ""
    },
    attachments: [{
      url: {
        type: String,
        required: true
      }
    }],
    
    // Extracted tags
    tags: [{
      type: String
    }],
    
    // Source feed information
    sourceFeed: {
      type: String,
      default: ""
    },

    // Validation
    isValidated: {
      type: Boolean,
      default: false,
      index: true
    },
    validatedAt: {
      type: Date
    },
    validatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    // Cached AI summary/GIST for this item
    aiSummary: {
      summary: { type: String },
      keyPoints: [{ type: String }],
      tags: [{ type: String }],
      tone: { type: String },
      sentiment: { type: String },
      actionItems: [{ type: String }],
      wordCount: { type: Number },
      model: { type: String },
      generatedAt: { type: Date },
      raw: { type: mongoose.Schema.Types.Mixed }
    },

    // Cached AI-generated MCQ for this item
    aiMcq: {
      question: { type: String },
      options: [{ type: String }],
      correctOption: { type: Number },
      explanation: { type: String },
      model: { type: String },
      generatedAt: { type: Date },
      raw: { type: mongoose.Schema.Types.Mixed }
    },
    
    // Metadata
    lastFetched: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: true }
  }
);

// Indexes for better query performance
rssFeedItemSchema.index({ date_published: -1 }); // For sorting by date
rssFeedItemSchema.index({ feedItemId: 1 }); // For unique lookups
rssFeedItemSchema.index({ tags: 1 }); // For tag filtering
rssFeedItemSchema.index({ isValidated: 1 });
rssFeedItemSchema.index({ title: 'text', content_text: 'text' }); // For text search

// Method to check if item is recent (within last 30 days)
rssFeedItemSchema.methods.isRecent = function() {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return this.date_published >= thirtyDaysAgo;
};

// Static method to find recent items
rssFeedItemSchema.statics.findRecent = function(days = 30) {
  const dateThreshold = new Date();
  dateThreshold.setDate(dateThreshold.getDate() - days);
  return this.find({ date_published: { $gte: dateThreshold } })
    .sort({ date_published: -1 });
};

// Static method to upsert items (update if exists, insert if not)
rssFeedItemSchema.statics.upsertItems = async function(items) {
  const operations = items.map(item => ({
    updateOne: {
      filter: { feedItemId: item.id || item.feedItemId },
      update: {
        $set: {
          feedItemId: item.id || item.feedItemId,
          url: item.url,
          title: item.title,
          content_text: item.content_text || "",
          content_html: item.content_html || "",
          date_published: new Date(item.date_published),
          authors: item.authors || [],
          image: item.image || "",
          attachments: item.attachments || [],
          tags: item.tags || [],
          sourceFeed: item.sourceFeed || "",
          lastFetched: new Date()
        }
      },
      upsert: true
    }
  }));
  
  return this.bulkWrite(operations);
};

module.exports = mongoose.model("RSSFeedItem", rssFeedItemSchema);

