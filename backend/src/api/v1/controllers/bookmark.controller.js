const Bookmark = require("../../../models/bookmark.model");
const { sendSuccess, sendError, ApiError } = require("../../../utils/response");
const httpStatus = require("../../../constants/httpStatus");

// Create or update bookmark
exports.createBookmark = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const {
      itemId,
      itemType = 'rss',
      title,
      url,
      content,
      content_text,
      content_html,
      tags = [],
      authors = [],
      image,
      source,
      date
    } = req.body;

    if (!itemId || !title) {
      return sendError(
        res,
        "Item ID and title are required",
        null,
        httpStatus.BAD_REQUEST
      );
    }

    // Check if bookmark already exists
    const existingBookmark = await Bookmark.findOne({
      student: studentId,
      itemId: itemId
    });

    if (existingBookmark) {
      // Update existing bookmark
      existingBookmark.title = title;
      existingBookmark.url = url;
      existingBookmark.content = content;
      existingBookmark.content_text = content_text;
      existingBookmark.content_html = content_html;
      existingBookmark.tags = tags;
      existingBookmark.authors = authors;
      existingBookmark.image = image;
      existingBookmark.source = source;
      existingBookmark.date = date ? new Date(date) : new Date();
      await existingBookmark.save();

      return sendSuccess(res, "Bookmark updated successfully", { bookmark: existingBookmark });
    }

    // Create new bookmark
    const bookmark = new Bookmark({
      student: studentId,
      itemId,
      itemType,
      title,
      url,
      content,
      content_text,
      content_html,
      tags,
      authors,
      image,
      source,
      date: date ? new Date(date) : new Date()
    });

    await bookmark.save();

    return sendSuccess(res, "Bookmark created successfully", { bookmark }, httpStatus.CREATED);
  } catch (error) {
    console.error("Error creating bookmark:", error);
    return sendError(
      res,
      error.message || "Failed to create bookmark",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Delete bookmark
exports.deleteBookmark = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const { itemId } = req.params;

    const bookmark = await Bookmark.findOneAndDelete({
      student: studentId,
      itemId: itemId
    });

    if (!bookmark) {
      return sendError(res, "Bookmark not found", null, httpStatus.NOT_FOUND);
    }

    return sendSuccess(res, "Bookmark deleted successfully", { bookmark });
  } catch (error) {
    console.error("Error deleting bookmark:", error);
    return sendError(
      res,
      error.message || "Failed to delete bookmark",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Get user's bookmarks
exports.getMyBookmarks = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const { limit = 50, page = 1 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const totalCount = await Bookmark.countDocuments({ student: studentId });

    const bookmarks = await Bookmark.find({ student: studentId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    return sendSuccess(res, "Bookmarks retrieved successfully", {
      bookmarks,
      count: bookmarks.length,
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(totalCount / limitNum)
    });
  } catch (error) {
    console.error("Error fetching bookmarks:", error);
    return sendError(
      res,
      error.message || "Failed to fetch bookmarks",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Check if item is bookmarked
exports.checkBookmark = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const { itemId } = req.params;

    const bookmark = await Bookmark.findOne({
      student: studentId,
      itemId: itemId
    });

    return sendSuccess(res, "Bookmark status retrieved", {
      isBookmarked: !!bookmark,
      bookmark: bookmark || null
    });
  } catch (error) {
    console.error("Error checking bookmark:", error);
    return sendError(
      res,
      error.message || "Failed to check bookmark",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

