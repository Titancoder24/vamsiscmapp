const RSSFeedItem = require("../../../models/rssFeed.model");
const { sendSuccess, sendError } = require("../../../utils/response");
const httpStatus = require("../../../constants/httpStatus");
const fetch = require("node-fetch");
const aiService = require("../../../services/ai.service");
const { PROMPTS } = require("../../../config/prompts");
const { parseJSONResponse } = require("../../../utils/aiResponseParser");

const MAX_PROMPT_CONTENT = 6000; // characters

const sanitizeText = (text = "") =>
  (text || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const truncateContent = (text = "", limit = MAX_PROMPT_CONTENT) => {
  if (!text) return "";
  return text.length > limit ? `${text.slice(0, limit)}...` : text;
};

const formatRSSItem = (item) => {
  const createdAt = item.createdAt ? new Date(item.createdAt) : null;
  const isNew =
    createdAt && Date.now() - createdAt.getTime() <= 1000 * 60 * 60 * 24;

  return {
    id: item.feedItemId,
    url: item.url,
    title: item.title,
    content_text: item.content_text,
    content_html: item.content_html,
    date_published: item.date_published,
    authors: item.authors,
    image: item.image,
    attachments: item.attachments,
    tags: item.tags,
    aiSummary: item.aiSummary || undefined,
    aiMcq: item.aiMcq || undefined,
    isNew: !!isNew,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
};

// Internal function to fetch fresh feeds (without sending response)
const fetchFreshFeedsInternal = async () => {
  try {
    const RSS_APP_FEED_URL = "https://rss.app/feeds/v1.1/_dch2FRDs3ofbHXme.json";
    
    console.log(`[Auto-Fetch] Fetching latest RSS feeds from rss.app...`);
    const fetchStartTime = Date.now();
    
    const response = await fetch(RSS_APP_FEED_URL, {
      headers: {
        'User-Agent': 'UPSC-Admin-RSS-Fetcher/1.0',
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch feed: ${response.status} ${response.statusText}`);
    }

    const feedData = await response.json();

    if (!feedData.items || !Array.isArray(feedData.items)) {
      throw new Error("Invalid feed format: items array not found");
    }
    
    console.log(`[Auto-Fetch] Received ${feedData.items.length} items from rss.app`);

    // Map JSON Feed items to our database format
    const itemsToSave = feedData.items
      .filter(item => item && item.id && item.url && item.title)
      .map(item => {
        let imageUrl = item.image || "";
        if (!imageUrl && item.attachments && item.attachments.length > 0) {
          const imageAttachment = item.attachments.find(att => 
            att.mime_type?.startsWith('image/') || 
            att.url?.match(/\.(jpg|jpeg|png|gif|webp)$/i)
          );
          if (imageAttachment) {
            imageUrl = imageAttachment.url;
          }
        }

        const tags = [];
        const contentText = `${item.title} ${item.content_text || ''}`.toLowerCase();
        
        if (contentText.includes('upsc') || contentText.includes('civil service')) tags.push('UPSC');
        if (contentText.includes('prelims')) tags.push('Prelims');
        if (contentText.includes('mains')) tags.push('Mains');
        if (contentText.includes('current affairs')) tags.push('Current Affairs');
        if (contentText.includes('editorial')) tags.push('Editorial');
        if (contentText.includes('quiz')) tags.push('Quiz');
        if (contentText.includes('gs1') || contentText.includes('general studies 1')) tags.push('GS1');
        if (contentText.includes('gs2') || contentText.includes('general studies 2')) tags.push('GS2');
        if (contentText.includes('gs3') || contentText.includes('general studies 3')) tags.push('GS3');
        if (contentText.includes('gs4') || contentText.includes('general studies 4')) tags.push('GS4');
        if (contentText.includes('state pcs') || contentText.includes('pcs')) tags.push('State PCS');

        return {
          feedItemId: item.id,
          url: item.url,
          title: item.title,
          content_text: item.content_text || "",
          content_html: item.content_html || "",
          date_published: item.date_published || new Date().toISOString(),
          authors: Array.isArray(item.authors) 
            ? item.authors.map(a => ({ name: a.name || a }))
            : item.authors 
              ? [{ name: item.authors }]
              : [],
          image: imageUrl,
          attachments: Array.isArray(item.attachments)
            ? item.attachments.map(att => ({ url: att.url }))
            : [],
          tags: tags,
          sourceFeed: RSS_APP_FEED_URL
        };
      });

    let inserted = 0;
    let modified = 0;

    for (const itemData of itemsToSave) {
      const existingItem = await RSSFeedItem.findOne({ feedItemId: itemData.feedItemId });
      
      if (existingItem) {
        // Update existing item
        Object.assign(existingItem, itemData);
        await existingItem.save();
        modified++;
      } else {
        // Insert new item
        await RSSFeedItem.create(itemData);
        inserted++;
      }
    }

    const fetchDuration = Date.now() - fetchStartTime;
    console.log(`[Auto-Fetch] Completed: ${inserted} new items, ${modified} updated items (${fetchDuration}ms)`);
    
    return { inserted, modified, total: itemsToSave.length };
  } catch (error) {
    console.error("[Auto-Fetch] Error fetching fresh feeds:", error.message);
    throw error;
  }
};

// Get all RSS feed items from database with pagination
// Returns MongoDB items immediately, then fetches fresh feeds in background
exports.getRSSFeedItems = async (req, res, next) => {
  try {
    const { limit = 20, page = 1 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // No filters - show all items
    const filters = {};

    // Get total count for pagination
    const totalCount = await RSSFeedItem.countDocuments(filters);

    // Fetch paginated items from database immediately (optimistic loading)
    const items = await RSSFeedItem.find(filters)
      .sort({ date_published: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Transform items to match frontend format
    const transformedItems = items.map(formatRSSItem);

    // Calculate stats
    const newItemsCount = await RSSFeedItem.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });

    // Get feed info from the most recent item (if available)
    const latestItem = await RSSFeedItem.findOne(filters)
      .sort({ date_published: -1 })
      .lean();
    
    const stats = {
      totalItems: totalCount,
      inserted: newItemsCount,
      modified: 0,
      matched: totalCount,
      feedTitle: latestItem?.title || "RSS Feed",
      feedDescription: latestItem?.content_text?.substring(0, 200) || "No description available"
    };

    // Return MongoDB items immediately
    const response = sendSuccess(
      res,
      "RSS feed items retrieved successfully",
      {
        items: transformedItems,
        count: transformedItems.length,
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum),
        stats: stats
      }
    );

    // Fetch fresh feeds in background (non-blocking)
    // This ensures feeds are updated for next request without blocking current response
    fetchFreshFeedsInternal().catch((fetchError) => {
      console.warn(`[Auto-Fetch] Background refresh failed:`, fetchError.message);
    });

    return response;
  } catch (error) {
    console.error("Error fetching RSS feed items:", error);
    return sendError(
      res,
      error.message || "Failed to fetch RSS feed items",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Get single RSS feed item by feedItemId
exports.getRSSFeedItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await RSSFeedItem.findOne({ feedItemId: id }).lean();

    if (!item) {
      return sendError(res, "RSS feed item not found", null, httpStatus.NOT_FOUND);
    }

    return sendSuccess(res, "RSS feed item retrieved successfully", {
      item: formatRSSItem(item),
    });
  } catch (error) {
    console.error("Error fetching RSS feed item:", error);
    return sendError(
      res,
      error.message || "Failed to fetch RSS feed item",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

const ensureAIConfigured = () => {
  if (!aiService.isConfigured()) {
    throw new Error(
      "AI service is not configured. Please add an OpenRouter API key on the server."
    );
  }
};

const shouldUseCache = (force) => {
  if (typeof force === "string") {
    return !["true", "1", "yes"].includes(force.toLowerCase());
  }
  return !force;
};

const buildNewsPromptPayload = (item) => {
  const content =
    truncateContent(
      sanitizeText(item.content_text || "") ||
        sanitizeText(item.content_html || "") ||
        item.title,
      MAX_PROMPT_CONTENT
    ) || "No content provided.";

  return {
    title: item.title || "Untitled Article",
    date: item.date_published
      ? new Date(item.date_published).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    tags: (item.tags || []).join(", ") || "General Studies",
    source: item.url || "Not provided",
    content,
  };
};

// Generate / refresh AI gist summary for a feed item
exports.generateRSSGist = async (req, res) => {
  try {
    ensureAIConfigured();
    const { id } = req.params;
    const force = req.query.force;

    const rssItem = await RSSFeedItem.findOne({ feedItemId: id });

    if (!rssItem) {
      return sendError(res, "RSS feed item not found", null, httpStatus.NOT_FOUND);
    }

    if (shouldUseCache(force) && rssItem.aiSummary?.summary) {
      return sendSuccess(res, "GIST already available", {
        gist: rssItem.aiSummary,
        cached: true,
        item: formatRSSItem(rssItem),
      });
    }

    const placeholders = buildNewsPromptPayload(rssItem);

    const prompt = PROMPTS.NEWS_ANALYSIS.DAILY_GIST.replace(
      /{title}|{date}|{tags}|{source}|{content}/g,
      (match) => placeholders[match.replace(/[{}]/g, "")] || ""
    );

    const aiRaw = await aiService.callAIService(prompt);
    const parsed = parseJSONResponse(aiRaw);

    const normalizedGist = {
      summary: parsed.summary || parsed.gist || "",
      keyPoints: parsed.keyPoints || parsed.key_points || [],
      tags:
        parsed.tags && Array.isArray(parsed.tags)
          ? parsed.tags
          : rssItem.tags || [],
      tone: parsed.tone || "Informative",
      sentiment: parsed.sentiment || "Neutral",
      actionItems: parsed.actionItems || parsed.action_items || [],
      wordCount:
        Number(parsed.wordCount || parsed.word_count) ||
        (parsed.summary ? parsed.summary.split(/\s+/).length : undefined),
      model: aiService.model,
      generatedAt: new Date(),
      raw: parsed,
    };

    rssItem.aiSummary = normalizedGist;
    await rssItem.save();

    return sendSuccess(res, "GIST generated successfully", {
      gist: normalizedGist,
      cached: false,
      item: formatRSSItem(rssItem),
    });
  } catch (error) {
    console.error("Error generating RSS gist:", error);
    const status =
      error.statusCode ||
      (error.message?.includes("not configured") ||
      error.message?.includes("API")
        ? httpStatus.SERVICE_UNAVAILABLE
        : httpStatus.INTERNAL_SERVER_ERROR);

    return sendError(
      res,
      error.message || "Failed to generate GIST",
      null,
      status
    );
  }
};

// Generate / refresh AI MCQ for a feed item
// Uses GIST if available, otherwise uses article content
// Saves MCQ to user's collection for test creation
exports.generateRSSMCQ = async (req, res) => {
  try {
    ensureAIConfigured();
    const { id } = req.params;
    const force = req.query.force;
    const userId = req.user?.id || req.user?._id; // Get user ID from auth middleware

    const rssItem = await RSSFeedItem.findOne({ feedItemId: id });

    if (!rssItem) {
      return sendError(res, "RSS feed item not found", null, httpStatus.NOT_FOUND);
    }

    if (shouldUseCache(force) && rssItem.aiMcq?.question) {
      return sendSuccess(res, "MCQ already available", {
        mcq: rssItem.aiMcq,
        cached: true,
        item: formatRSSItem(rssItem),
      });
    }

    // Use GIST summary if available, otherwise use article content
    let sourceContent;
    if (rssItem.aiSummary?.summary) {
      // Use GIST summary + key points for better MCQ generation
      const gistParts = [
        rssItem.aiSummary.summary,
        ...(rssItem.aiSummary.keyPoints || []),
      ].filter(Boolean);
      sourceContent = gistParts.join("\n\n");
    } else {
      // Fallback to article content
      sourceContent = [
        rssItem.title,
        rssItem.content_text,
        sanitizeText(rssItem.content_html || ""),
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    const QuestionService = require("../services/question.service");
    const topic = (rssItem.tags && rssItem.tags[0]) || "Daily News";
    
    // Generate MCQ using QuestionService (saves to user's collection automatically)
    const questions = await QuestionService.generateMCQFromContent(
      {
        topic,
        difficulty: "Medium",
        numQuestions: 1,
        sourceContent: truncateContent(sourceContent),
        sourceType: "Text",
        includeCurrentAffairs: true,
        singleCorrectOnly: true,
        avoidDuplicate: false,
        language: "English",
      },
      userId || "system", // Use user ID if authenticated, otherwise "system"
      req.user?.role || "User"
    );

    if (!questions || !questions.length) {
      throw new Error("AI did not return any MCQs.");
    }

    const savedQuestion = questions[0];
    const options = (savedQuestion.options || []).map((opt) => opt.text || "");
    const correctOptionIndex = (savedQuestion.options || []).findIndex(
      (opt) => opt.isCorrect
    );

    // Also save to RSS item for caching
    const normalizedMcq = {
      question: savedQuestion.questionText || "",
      options,
      correctOption: correctOptionIndex >= 0 ? correctOptionIndex : 0,
      explanation: savedQuestion.explanation || "Explanation not provided",
      model: aiService.model,
      generatedAt: new Date(),
      raw: savedQuestion.toObject(),
      questionId: savedQuestion._id.toString(), // Link to saved question
    };

    rssItem.aiMcq = normalizedMcq;
    await rssItem.save();

    return sendSuccess(res, "MCQ generated successfully", {
      mcq: normalizedMcq,
      cached: false,
      item: formatRSSItem(rssItem),
      savedQuestionId: savedQuestion._id.toString(), // Return saved question ID
    });
  } catch (error) {
    console.error("Error generating RSS MCQ:", error);
    const status =
      error.statusCode ||
      (error.message?.includes("not configured") ||
      error.message?.includes("API")
        ? httpStatus.SERVICE_UNAVAILABLE
        : httpStatus.INTERNAL_SERVER_ERROR);

    return sendError(
      res,
      error.message || "Failed to generate MCQ",
      null,
      status
    );
  }
};

// Bulk validate / unvalidate RSS feed items
exports.validateRSSFeedItems = async (req, res) => {
  try {
    const { ids, isValidated = true } = req.body || {};

    if (!Array.isArray(ids) || ids.length === 0) {
      return sendError(
        res,
        "ids must be a non-empty array",
        null,
        httpStatus.BAD_REQUEST
      );
    }

    const update = {
      isValidated,
      validatedAt: isValidated ? new Date() : null,
      validatedBy: isValidated && req.user ? req.user._id : null,
    };

    const result = await RSSFeedItem.updateMany(
      { feedItemId: { $in: ids } },
      { $set: update }
    );

    const updatedItems = await RSSFeedItem.find({
      feedItemId: { $in: ids },
    })
      .sort({ date_published: -1 })
      .lean();

    return sendSuccess(res, "RSS feed items updated successfully", {
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
      isValidated,
      items: updatedItems.map(formatRSSItem),
    });
  } catch (error) {
    console.error("Error validating RSS feed items:", error);
    return sendError(
      res,
      error.message || "Failed to validate RSS feed items",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Fetch RSS feeds from rss.app JSON feed URL and save to database
exports.fetchRSSFeedFromRSSApp = async (req, res, next) => {
  try {
    console.log(`Fetching RSS feed from rss.app`);
    
    const result = await fetchFreshFeedsInternal();

    // Fetch all saved items from database to return (sorted by date, newest first)
    const savedItems = await RSSFeedItem.find({})
      .sort({ date_published: -1 })
      .limit(500)
      .lean();

    // Transform items to match frontend format
    const transformedItems = savedItems.map(formatRSSItem);

    return sendSuccess(
      res,
      `Successfully fetched and saved RSS feed items from rss.app`,
      {
        items: transformedItems,
        stats: {
          inserted: result.inserted,
          modified: result.modified,
          total: result.total,
          feedTitle: "UPSC RSS Feed",
          feedDescription: ""
        }
      }
    );
  } catch (error) {
    console.error("Error fetching RSS feed from rss.app:", error);
    return sendError(
      res,
      error.message || "Failed to fetch RSS feed from rss.app",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Delete RSS feed item by ID
exports.deleteRSSFeedItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    const deletedItem = await RSSFeedItem.findOneAndDelete({ feedItemId: id });

    if (!deletedItem) {
      return sendError(
        res,
        "RSS feed item not found",
        null,
        httpStatus.NOT_FOUND
      );
    }

    return sendSuccess(
      res,
      "RSS feed item deleted successfully",
      { deletedItem: { id: deletedItem.feedItemId, title: deletedItem.title } }
    );
  } catch (error) {
    console.error("Error deleting RSS feed item:", error);
    return sendError(
      res,
      error.message || "Failed to delete RSS feed item",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};

// Delete multiple RSS feed items
exports.deleteMultipleRSSFeedItems = async (req, res, next) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return sendError(
        res,
        "ids must be a non-empty array",
        null,
        httpStatus.BAD_REQUEST
      );
    }

    const result = await RSSFeedItem.deleteMany({ feedItemId: { $in: ids } });

    return sendSuccess(
      res,
      `Successfully deleted ${result.deletedCount} RSS feed item(s)`,
      { deletedCount: result.deletedCount }
    );
  } catch (error) {
    console.error("Error deleting RSS feed items:", error);
    return sendError(
      res,
      error.message || "Failed to delete RSS feed items",
      null,
      httpStatus.INTERNAL_SERVER_ERROR
    );
  }
};


