const mongoose = require("mongoose");

const rssWidgetSchema = new mongoose.Schema(
  {
    widgetId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    name: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    type: {
      type: String,
      required: true,
      enum: ['wall', 'list', 'carousel', 'imageboard', 'ticker', 'magazine', 'feed']
    },
    enabled: {
      type: Boolean,
      default: true
    },
    order: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

// Static method to get enabled widgets
rssWidgetSchema.statics.getEnabledWidgets = async function() {
  return await this.find({ enabled: true }).sort({ order: 1 });
};

// Static method to get all widgets
rssWidgetSchema.statics.getAllWidgets = async function() {
  return await this.find({}).sort({ order: 1 });
};

// Static method to update widget status
rssWidgetSchema.statics.updateWidgetStatus = async function(widgetId, enabled) {
  return await this.findOneAndUpdate(
    { widgetId },
    { enabled },
    { new: true }
  );
};

// Static method to bulk update widget statuses
rssWidgetSchema.statics.bulkUpdateWidgetStatuses = async function(widgetStatuses) {
  const operations = widgetStatuses.map(({ widgetId, enabled }) => ({
    updateOne: {
      filter: { widgetId },
      update: { enabled }
    }
  }));
  
  return await this.bulkWrite(operations);
};

module.exports = mongoose.model("RSSWidget", rssWidgetSchema);

