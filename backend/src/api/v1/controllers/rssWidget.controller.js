const RSSWidget = require("../../../models/rssWidget.model");
const { sendSuccess, sendError } = require("../../../utils/response");
const httpStatus = require("../../../constants/httpStatus");

// Initialize default widgets if they don't exist
const initializeDefaultWidgets = async () => {
  const defaultWidgets = [
    { widgetId: 'wall', name: 'News Wall', url: 'https://rss.app/embed/v1/wall/_dch2FRDs3ofbHXme', type: 'wall' },
    { widgetId: 'list', name: 'List', url: 'https://rss.app/embed/v1/list/_dch2FRDs3ofbHXme', type: 'list' },
    { widgetId: 'carousel', name: 'Carousel', url: 'https://rss.app/embed/v1/carousel/_dch2FRDs3ofbHXme', type: 'carousel' },
    { widgetId: 'imageboard', name: 'ImageBoard', url: 'https://rss.app/embed/v1/imageboard/_dch2FRDs3ofbHXme', type: 'imageboard' },
    { widgetId: 'ticker', name: 'Ticker', url: 'https://rss.app/embed/v1/ticker/_dch2FRDs3ofbHXme', type: 'ticker' },
    { widgetId: 'magazine', name: 'Magazine', url: 'https://rss.app/embed/v1/magazine/_dch2FRDs3ofbHXme', type: 'magazine' },
    { widgetId: 'feed', name: 'Feed', url: 'https://rss.app/embed/v1/feed/_dch2FRDs3ofbHXme', type: 'feed' }
  ];

  for (const widget of defaultWidgets) {
    await RSSWidget.findOneAndUpdate(
      { widgetId: widget.widgetId },
      widget,
      { upsert: true, new: true }
    );
  }
};

// Get all widgets (admin)
exports.getAllWidgets = async (req, res, next) => {
  try {
    await initializeDefaultWidgets();
    const widgets = await RSSWidget.getAllWidgets();
    
    return sendSuccess(
      res,
      "Widgets retrieved successfully",
      { widgets }
    );
  } catch (error) {
    console.error("Error fetching widgets:", error);
    return sendError(
      res,
      error.message || "Failed to fetch widgets",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Get enabled widgets (public/user)
exports.getEnabledWidgets = async (req, res, next) => {
  try {
    await initializeDefaultWidgets();
    const widgets = await RSSWidget.getEnabledWidgets();
    
    return sendSuccess(
      res,
      "Enabled widgets retrieved successfully",
      { widgets }
    );
  } catch (error) {
    console.error("Error fetching enabled widgets:", error);
    return sendError(
      res,
      error.message || "Failed to fetch enabled widgets",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Update widget status (enable/disable)
exports.updateWidgetStatus = async (req, res, next) => {
  try {
    const { widgetId } = req.params;
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return sendError(
        res,
        "enabled must be a boolean value",
        null,
        httpStatus.BAD_REQUEST
      );
    }

    const widget = await RSSWidget.updateWidgetStatus(widgetId, enabled);

    if (!widget) {
      return sendError(
        res,
        "Widget not found",
        null,
        httpStatus.NOT_FOUND
      );
    }

    return sendSuccess(
      res,
      `Widget ${enabled ? 'enabled' : 'disabled'} successfully`,
      { widget }
    );
  } catch (error) {
    console.error("Error updating widget status:", error);
    return sendError(
      res,
      error.message || "Failed to update widget status",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Bulk update widget statuses
exports.bulkUpdateWidgetStatuses = async (req, res, next) => {
  try {
    const { widgetStatuses } = req.body;

    if (!Array.isArray(widgetStatuses)) {
      return sendError(
        res,
        "widgetStatuses must be an array",
        null,
        httpStatus.BAD_REQUEST
      );
    }

    // Validate each status object
    for (const status of widgetStatuses) {
      if (!status.widgetId || typeof status.enabled !== 'boolean') {
        return sendError(
          res,
          "Each widget status must have widgetId (string) and enabled (boolean)",
          null,
          httpStatus.BAD_REQUEST
        );
      }
    }

    await RSSWidget.bulkUpdateWidgetStatuses(widgetStatuses);
    const widgets = await RSSWidget.getAllWidgets();

    return sendSuccess(
      res,
      "Widget statuses updated successfully",
      { widgets }
    );
  } catch (error) {
    console.error("Error bulk updating widget statuses:", error);
    return sendError(
      res,
      error.message || "Failed to update widget statuses",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

