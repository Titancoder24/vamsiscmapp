import { toast } from "@/hooks/use-toast";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import {
  FiBookmark,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiSearch,
  FiShare2,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { apiService } from "../services/api";
import type { RSSFeedItem } from "../types/news";

// Define interfaces
interface Article {
  _id: string;
  title: string;
  summary: string;
  newspaper: string;
  date: string;
  tags: string[];
  fullText?: string; // Add fullText for modal content
}

interface BookmarkItem {
  id: string;
  type: "article" | "rss";
  title: string;
  content?: string;
  url?: string;
  tags: string[];
  date: string;
  source?: string;
  authors?: Array<{ name: string }>;
  image?: string;
  // For articles
  summary?: string;
  newspaper?: string;
  // For RSS items
  content_text?: string;
  content_html?: string;
}

type BookmarkRecord = {
  itemType: string;
  itemId: string;
};

interface PersonalizedSuggestion {
  id: string;
  title: string;
  readTime: string;
  url?: string;
  type?: "article" | "rss";
  date?: string;
}

// RSSFeedItem type imported from ../types/news

// --- HELPER FUNCTIONS ---

// Extract tags from RSS feed item based on keywords
const extractTagsFromRSSItem = (item: RSSFeedItem): string[] => {
  const tags: string[] = [];
  // Combine title, content_text, and content_html for better tag extraction
  const text = `${item.title} ${item.content_text || ""} ${
    item.content_html || ""
  }`.toLowerCase();

  // Keyword mapping for tag extraction (expanded for better coverage)
  const keywordMap: { [key: string]: string } = {
    // GS1 related
    quiz: "GS1",
    history: "GS1",
    geography: "GS1",
    culture: "GS1",
    art: "GS1",
    heritage: "GS1",

    // GS2 related
    editorial: "GS2",
    "current affairs": "GS2",
    mains: "GS2",
    "practice question": "GS2",
    yojana: "GS2",
    pib: "GS2",
    "government scheme": "GS2",
    "government schemes": "GS2",

    // Polity related
    "state pcs": "Polity",
    polity: "Polity",
    constitution: "Polity",
    governance: "Polity",
    parliament: "Polity",
    judiciary: "Polity",
    electoral: "Polity",
    upsc: "Polity",
    "civil service": "Polity",
    "civil services": "Polity",

    // Economy related
    economy: "Economy",
    economic: "Economy",
    fiscal: "Economy",
    monetary: "Economy",
    banking: "Economy",
    finance: "Economy",
    gdp: "Economy",
    inflation: "Economy",

    // Sci-Tech related
    technology: "Sci-Tech",
    science: "Sci-Tech",
    tech: "Sci-Tech",
    innovation: "Sci-Tech",
    ai: "Sci-Tech",
    "artificial intelligence": "Sci-Tech",
    space: "Sci-Tech",
    nuclear: "Sci-Tech",

    // Environment related
    environment: "Environment",
    climate: "Environment",
    pollution: "Environment",
    conservation: "Environment",
    biodiversity: "Environment",
    renewable: "Environment",

    // Security related
    security: "Security",
    defense: "Security",
    defence: "Security",
    military: "Security",
    terrorism: "Security",
    "cyber security": "Security",

    // IR related
    international: "IR",
    diplomacy: "IR",
    "foreign policy": "IR",
    bilateral: "IR",
    multilateral: "IR",
    "trade agreement": "IR",
  };

  // Check for keywords and add corresponding tags
  Object.keys(keywordMap).forEach((keyword) => {
    if (text.includes(keyword)) {
      const tag = keywordMap[keyword];
      if (!tags.includes(tag)) {
        tags.push(tag);
      }
    }
  });

  // If no tags found, add default based on content
  if (tags.length === 0) {
    if (
      text.includes("quiz") ||
      text.includes("question") ||
      text.includes("practice")
    ) {
      tags.push("GS2");
    } else if (
      text.includes("study") ||
      text.includes("guide") ||
      text.includes("syllabus")
    ) {
      tags.push("GS2");
    } else {
      tags.push("GS2"); // Default tag
    }
  }

  return tags;
};

// Get all unique tags from articles and RSS feed
const getAllAvailableTags = (
  articles: Article[],
  rssItems: RSSFeedItem[]
): string[] => {
  const tagSet = new Set<string>();

  articles.forEach((article) => {
    article.tags.forEach((tag) => tagSet.add(tag));
  });

  rssItems.forEach((item) => {
    if (item.tags) {
      item.tags.forEach((tag) => tagSet.add(tag));
    }
  });

  return Array.from(tagSet).sort();
};

// --- HELPER COMPONENTS ---

const NewsDetailModal: React.FC<{
  article: Article;
  onClose: () => void;
}> = ({ article, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-[#111132] rounded-xl w-full max-w-3xl mx-auto p-8 relative max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-700">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white hover:bg-[#1b1b46] rounded p-1 transition-colors cursor-pointer"
        >
          <X size={24} />
        </button>

        <div className="flex items-center space-x-4 mb-4">
          <div className="bg-gradient-to-r from-pink-500 to-purple-500 p-3 rounded-xl">
            <FileText size={24} className="text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white leading-tight">
              {article.newspaper}
            </h2>
            <p className="text-gray-400 text-sm">
              {new Date(article.date).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {article.tags.map((tag, index) => (
            <span
              key={index}
              className="bg-[#0B0A1F] text-purple-400 text-xs px-3 py-1 rounded-full border border-purple-900/50"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="text-gray-300 space-y-4 text-sm leading-relaxed whitespace-pre-wrap">
          {/* Display the full text, defaulting to summary if fullText is not available */}
          <p>{article.fullText || article.summary}</p>
        </div>
      </div>
    </div>
  );
};

const RSSFeedCard: React.FC<{
  item: RSSFeedItem;
  isBookmarked: boolean;
  onBookmark: (item: RSSFeedItem) => void;
  onShare: (item: RSSFeedItem) => void;
  onReadMore?: (item: RSSFeedItem) => void;
}> = ({ item, isBookmarked, onBookmark, onShare, onReadMore }) => {
  const handleOpenLink = () => {
    if (onReadMore) {
      onReadMore(item);
    } else {
      window.open(item.url, "_blank");
    }
  };

  // Get image URL from item.image or first attachment
  const imageUrl =
    item.image ||
    (item.attachments && item.attachments.length > 0
      ? item.attachments[0].url
      : null);

  return (
    <div className="bg-[#111132] rounded-xl p-6 border border-gray-700 shadow-lg h-full flex flex-col hover:bg-[#1b1b46] transition-colors duration-200">
      <div className="flex justify-between items-center mb-3">
        <p className="text-gray-400 text-sm flex items-center">
          <FiClock className="mr-2 text-purple-400" size={16} />
          {new Date(item.date_published).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>
        <div className="flex space-x-3 text-gray-400">
          <FiBookmark
            className={`cursor-pointer transition-colors ${
              isBookmarked
                ? "text-pink-500 fill-pink-500"
                : "hover:text-white hover:bg-[#1b1b46] rounded p-1"
            }`}
            size={20}
            onClick={() => onBookmark(item)}
          />
          <FiShare2
            className="cursor-pointer hover:text-white hover:bg-[#1b1b46] rounded p-1 transition-colors"
            size={20}
            onClick={() => onShare(item)}
          />
        </div>
      </div>

      {/* Image section with fixed height to maintain consistency */}
      <div className="mb-4 rounded-lg overflow-hidden h-40 relative">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.title}
            className="w-fit mx-auto h-full object-contain rounded-lg"
            onError={(e) => {
              // Hide image on error and show placeholder
              e.currentTarget.style.display = "none";
              const parent = e.currentTarget.parentElement;
              if (parent) {
                const titleWords = item.title.split(" ").slice(0, 2).join(" ");
                parent.innerHTML = `
                  <div class="w-full h-full bg-gradient-to-br from-purple-600 via-pink-500 to-purple-700 flex items-center justify-center p-4 rounded-lg">
                    <div class="text-white text-xl font-bold text-center leading-tight break-words px-2">${titleWords}</div>
                  </div>
                `;
              }
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-600 via-pink-500 to-purple-700 flex items-center justify-center p-4 rounded-lg shadow-lg">
            <div className="text-white text-xl font-bold text-center leading-tight break-words px-2">
              {item.title.split(" ").slice(0, 2).join(" ")}
            </div>
          </div>
        )}
      </div>

      <h3 className="text-xl font-semibold text-white mb-2 leading-relaxed line-clamp-2">
        {item.title}
      </h3>
      {item.authors && item.authors.length > 0 && (
        <p className="text-gray-400 text-sm mb-2">
          By {item.authors.map((a) => a.name).join(", ")}
        </p>
      )}
      {item.tags && item.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {item.tags.map((tag, index) => (
            <span
              key={index}
              className="bg-[#0B0A1F] text-purple-400 text-xs px-3 py-1 rounded-full border border-purple-900/50"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Content text with fixed height */}
      <div className="flex-grow mb-4">
        {item.content_text ? (
          <p className="text-gray-300 line-clamp-2 text-sm">
            {item.content_text}
          </p>
        ) : (
          <p className="text-gray-500 text-sm italic">
            No description available
          </p>
        )}
      </div>

      {/* Button at the bottom */}
      <button
        onClick={handleOpenLink}
        className="text-pink-500 hover:underline hover:text-pink-400 text-sm font-medium mt-auto transition-colors"
      >
        Read More &rarr;
      </button>
    </div>
  );
};

const PersonalizedSuggestionCard: React.FC<{
  suggestion: PersonalizedSuggestion;
  onClick?: () => void;
}> = ({ suggestion, onClick }) => {
  return (
    <div
      className="flex items-start bg-[#111132] rounded-lg p-4 mb-3 border border-gray-700 hover:bg-[#1b1b46] transition-colors cursor-pointer"
      onClick={onClick}
    >
      <div className="bg-purple-900/30 p-2 rounded-md mr-3 flex-shrink-0">
        <FiBookmark className="text-purple-400" size={20} />
      </div>
      <div className="flex-1">
        <h4 className="text-white text-base font-medium leading-tight">
          {suggestion.title}
        </h4>
        <div className="flex items-center justify-between mt-1">
          <p className="text-gray-400 text-xs flex items-center">
            <FiClock className="mr-1 text-gray-500" size={12} />
            {suggestion.readTime}
          </p>
          {suggestion.date && (
            <p className="text-gray-500 text-xs">
              {new Date(suggestion.date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// --- MAIN COMPONENT ---

const DailyNews: React.FC = () => {
  const navigate = useNavigate();
  const [newsArticles] = useState<Article[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const [currentPage, setCurrentPage] = useState(1);
  const articlesPerPage = 9;

  // State for the modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

  // State for tabs and RSS feed
  const [activeTab, setActiveTab] = useState<"rss" | "bookmarks">("rss");
  const [rssFeed, setRssFeed] = useState<RSSFeedItem[]>([]);
  const [rssLoading, setRssLoading] = useState<boolean>(false);
  const [rssError, setRssError] = useState<string | null>(null);

  // Bookmark state management
  const [bookmarkedArticles, setBookmarkedArticles] = useState<Set<string>>(
    new Set()
  );
  const [bookmarkedRSSItems, setBookmarkedRSSItems] = useState<Set<string>>(
    new Set()
  );

  // Recent Bookmarks state
  const [recentBookmarks, setRecentBookmarks] = useState<BookmarkItem[]>([]);

  // Widget state
  const [availableWidgets, setAvailableWidgets] = useState<
    Array<{
      _id: string;
      widgetId: string;
      name: string;
      url: string;
      type: string;
    }>
  >([]);
  const [selectedWidgets, setSelectedWidgets] = useState<string[]>([]);
  const [showWidgetSelector, setShowWidgetSelector] = useState(false);

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedArticle(null);
  };

  const fetchRSSFeed = useCallback(async () => {
    setRssLoading(true);
    setRssError(null);
    try {
      // Load RSS feeds from database (public route, no auth required)
      const savedData = await apiService.getRSSFeedItems(500);
      if (savedData.items && savedData.items.length > 0) {
        const items = savedData.items as RSSFeedItem[];
        // Ensure tags are extracted for items if they don't have tags
        const itemsWithTags = items.map((item) => ({
          ...item,
          tags:
            item.tags && item.tags.length > 0
              ? item.tags
              : extractTagsFromRSSItem(item),
        }));
        setRssFeed(itemsWithTags);
      } else {
        setRssFeed([]);
      }
    } catch (err) {
      console.error("Failed to fetch RSS feed from database:", err);
      setRssError(
        err instanceof Error
          ? err.message
          : "Failed to fetch RSS feed. Please try again."
      );
      setRssFeed([]);
    } finally {
      setRssLoading(false);
    }
  }, []);

  // Note: Feeds are automatically refreshed on every API call via backend auto-fetch
  // No manual refresh needed - backend fetches latest feeds from rss.app automatically

  // Load bookmarks from backend and localStorage on mount
  useEffect(() => {
    const loadBookmarks = async () => {
      try {
        // Load from backend
        const backendBookmarks = await apiService.getMyBookmarks(1, 1000);
        const bookmarkRecords = backendBookmarks.bookmarks as BookmarkRecord[];
        const rssBookmarkIds = new Set(
          bookmarkRecords
            .filter((bookmark) => bookmark.itemType === "rss")
            .map((bookmark) => bookmark.itemId)
        );
        setBookmarkedRSSItems(rssBookmarkIds);

        // Also sync to localStorage for backward compatibility
        localStorage.setItem(
          "bookmarkedRSSItems",
          JSON.stringify(Array.from(rssBookmarkIds))
        );
      } catch (error) {
        console.error("Failed to load bookmarks from backend", error);
        // Fallback to localStorage if backend fails
        const savedArticleBookmarks =
          localStorage.getItem("bookmarkedArticles");
        const savedRSSBookmarks = localStorage.getItem("bookmarkedRSSItems");

        if (savedArticleBookmarks) {
          setBookmarkedArticles(new Set(JSON.parse(savedArticleBookmarks)));
        }
        if (savedRSSBookmarks) {
          setBookmarkedRSSItems(new Set(JSON.parse(savedRSSBookmarks)));
        }
      }
    };

    loadBookmarks();
  }, []);

  const handleBookmarkRSSItem = async (item: RSSFeedItem) => {
    const isCurrentlyBookmarked = bookmarkedRSSItems.has(item.id);

    try {
      if (isCurrentlyBookmarked) {
        // Unbookmark - delete from backend
        await apiService.deleteBookmark(item.id);
      } else {
        // Bookmark - save to backend
        await apiService.createBookmark({
          itemId: item.id,
          itemType: "rss",
          title: item.title,
          url: item.url,
          content_text: item.content_text,
          content_html: item.content_html,
          tags: item.tags || [],
          authors: item.authors || [],
          image: item.image,
          date: item.date_published,
        });
      }

      // Update local state
      setBookmarkedRSSItems((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(item.id)) {
          newSet.delete(item.id);
        } else {
          newSet.add(item.id);
        }
        // Keep localStorage in sync for backward compatibility
        localStorage.setItem(
          "bookmarkedRSSItems",
          JSON.stringify(Array.from(newSet))
        );
        return newSet;
      });
    } catch (error) {
      console.error("Failed to update bookmark:", error);
      toast({
        title: "Error",
        description: "Failed to update bookmark. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleShareRSSItem = (item: RSSFeedItem) => {
    if (navigator.share) {
      navigator
        .share({
          title: item.title,
          text: item.content_text || "",
          url: item.url,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(`${item.title}\n${item.url}`);
      alert("Link copied to clipboard!");
    }
  };

  // Generate recent bookmarks from bookmarked items
  useEffect(() => {
    const bookmarks: BookmarkItem[] = [];

    // Process bookmarked articles
    bookmarkedArticles.forEach((articleId) => {
      const article = newsArticles.find((a) => a._id === articleId);
      if (article) {
        bookmarks.push({
          id: `article-${article._id}`,
          type: "article",
          title: article.title,
          content: article.summary || article.fullText,
          tags: article.tags || [],
          date: article.date,
          source: article.newspaper,
          summary: article.summary,
          newspaper: article.newspaper,
        });
      }
    });

    // Process bookmarked RSS items
    bookmarkedRSSItems.forEach((rssId) => {
      const item = rssFeed.find((r) => r.id === rssId);
      if (item) {
        bookmarks.push({
          id: `rss-${item.id}`,
          type: "rss",
          title: item.title,
          content: item.content_text,
          url: item.url,
          tags: item.tags || [],
          date: item.date_published,
          authors: item.authors,
          image: item.image,
          content_text: item.content_text,
          content_html: item.content_html,
        });
      }
    });

    // Sort by date (most recent first)
    bookmarks.sort((a, b) => {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    setRecentBookmarks(bookmarks);
  }, [bookmarkedArticles, bookmarkedRSSItems, newsArticles, rssFeed]);

  // Load available widgets
  const loadWidgets = useCallback(async () => {
    try {
      const response = await apiService.getEnabledWidgets();
      setAvailableWidgets(response.widgets || []);

      // Load user's selected widgets from localStorage
      const savedWidgets = localStorage.getItem("selectedRSSWidgets");
      if (savedWidgets) {
        const saved = JSON.parse(savedWidgets);
        // Only keep widgets that are still enabled
        const validWidgets = saved.filter((id: string) =>
          response.widgets.some((w) => w.widgetId === id)
        );
        setSelectedWidgets(validWidgets);
      } else if (response.widgets.length > 0) {
        // Default to first widget if none selected
        setSelectedWidgets([response.widgets[0].widgetId]);
      }
    } catch (error) {
      console.error("Failed to load widgets:", error);
    }
  }, []);

  // Save selected widgets to localStorage
  useEffect(() => {
    if (selectedWidgets.length > 0) {
      localStorage.setItem(
        "selectedRSSWidgets",
        JSON.stringify(selectedWidgets)
      );
    }
  }, [selectedWidgets]);

  useEffect(() => {
    if (activeTab === "rss") {
      fetchRSSFeed();
      loadWidgets();
    }
  }, [activeTab, fetchRSSFeed, loadWidgets]);

  const handleTagClick = (tag: string) => {
    setSelectedTags((prevTags) =>
      prevTags.includes(tag)
        ? prevTags.filter((t) => t !== tag)
        : [...prevTags, tag]
    );
  };

  // Pagination logic
  const indexOfLastArticle = currentPage * articlesPerPage;
  const indexOfFirstArticle = indexOfLastArticle - articlesPerPage;

  // Get all available tags dynamically
  const availableTags = getAllAvailableTags(newsArticles, rssFeed);
  const displayTags = availableTags;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [selectedDate, setSelectedDate] = useState<Date | null>(today);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const startOfMonth = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth(),
    1
  );
  const daysInMonth = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth() + 1,
    0
  ).getDate();
  const leadingBlankDays = (startOfMonth.getDay() + 6) % 7; // Monday-first layout

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  // Helper function to check if date matches filter
  const matchesDateFilter = (dateString: string): boolean => {
    const itemDate = new Date(dateString);
    const normalizedItemDate = new Date(
      itemDate.getFullYear(),
      itemDate.getMonth(),
      itemDate.getDate()
    );

    if (selectedDate) {
      return isSameDay(normalizedItemDate, selectedDate);
    }

    const daysDiff = Math.floor(
      (today.getTime() - normalizedItemDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    switch (activeFilter) {
      case "All":
        return true;
      case "Today":
        return daysDiff === 0;
      case "3 Days":
        return daysDiff >= 0 && daysDiff <= 3;
      case "7 Days":
        return daysDiff >= 0 && daysDiff <= 7;
      case "Older":
        return daysDiff > 7;
      default:
        return true;
    }
  };
  const nowUtc = new Date();
const normalizedNow = new Date(
  nowUtc.getUTCFullYear(),
  nowUtc.getUTCMonth(),
  nowUtc.getUTCDate(),
  nowUtc.getUTCHours(),
  nowUtc.getUTCMinutes(),
  nowUtc.getUTCSeconds()
);

const visibleRssFeed = rssFeed.filter((item) => {
  const published = new Date(item.date_published);
  return published <= normalizedNow;
});

  // Filter RSS feed based on search term, selected tags, and date filter
  const filteredRSSFeed = visibleRssFeed.filter((item) => {
    // Date filter
    if (!matchesDateFilter(item.date_published)) {
      return false;
    }

    // If no search term and no tags selected, show all items that match date filter
    if (!searchTerm && selectedTags.length === 0) {
      return true;
    }

    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      item.title.toLowerCase().includes(searchLower) ||
      (item.content_text &&
        item.content_text.toLowerCase().includes(searchLower)) ||
      (item.tags &&
        item.tags.some((tag) => tag.toLowerCase().includes(searchLower)));

    const matchesTags =
      selectedTags.length === 0 ||
      (item.tags && selectedTags.some((tag) => item.tags!.includes(tag)));

    return matchesSearch && matchesTags;
  });

  // Filter recent bookmarks based on search term, selected tags, and date filter
  const filteredBookmarks = recentBookmarks.filter((bookmark) => {
    // Date filter
    if (!matchesDateFilter(bookmark.date)) {
      return false;
    }

    // If no search term and no tags selected, show all items that match date filter
    if (!searchTerm && selectedTags.length === 0) {
      return true;
    }

    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      bookmark.title.toLowerCase().includes(searchLower) ||
      (bookmark.content &&
        bookmark.content.toLowerCase().includes(searchLower)) ||
      bookmark.tags.some((tag) => tag.toLowerCase().includes(searchLower));

    const matchesTags =
      selectedTags.length === 0 ||
      selectedTags.some((tag) => bookmark.tags.includes(tag));

    return matchesSearch && matchesTags;
  });

  const currentRSSItems = filteredRSSFeed.slice(
    indexOfFirstArticle,
    indexOfLastArticle
  );
  const currentBookmarks = filteredBookmarks.slice(
    indexOfFirstArticle,
    indexOfLastArticle
  );

  const getTotalPages = () => {
    if (activeTab === "rss")
      return Math.ceil(filteredRSSFeed.length / articlesPerPage);
    return Math.ceil(filteredBookmarks.length / articlesPerPage);
  };

  const totalPages = getTotalPages();

  // Generate personalized suggestions from bookmarked items (recent first)
  const generatePersonalizedSuggestions = (): PersonalizedSuggestion[] => {
    const suggestions: PersonalizedSuggestion[] = [];

    // Get bookmarked RSS items (most recent first)
    const bookmarkedRSSList = visibleRssFeed
      .filter((item) => bookmarkedRSSItems.has(item.id))
      .sort((a, b) => {
        return (
          new Date(b.date_published).getTime() -
          new Date(a.date_published).getTime()
        );
      })
      .slice(0, 5); // Get 5 most recent

    bookmarkedRSSList.forEach((item) => {
      const contentLength = item.content_text?.length || 0;
      const readTime = Math.max(1, Math.ceil(contentLength / 200));

      suggestions.push({
        id: `rss-${item.id}`,
        title:
          item.title.length > 60
            ? item.title.substring(0, 60) + "..."
            : item.title,
        readTime: `${readTime} min read`,
        url: item.url,
        type: "rss",
        date: item.date_published,
      });
    });

    return suggestions;
  };

  const personalizedSuggestions = generatePersonalizedSuggestions();

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#0B0A1F] text-white p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-gray-700">
        <div className="flex items-center">
          <div className="bg-gradient-to-r from-pink-500 to-purple-500 p-3 rounded-xl">
            <FileText size={24} className="text-white" />
          </div>
          <div className="ml-4">
            <h1 className="text-2xl font-bold">
              Daily News GIST + Recent Bookmarks
            </h1>
            <span className="text-gray-400 text-sm">
              Summarized current affairs, tagged and evaluated for UPSC prep
            </span>
          </div>
        </div>
      </div>

      {/* Widget Selector */}
      {availableWidgets.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">RSS Widgets</h3>
            <button
              onClick={() => setShowWidgetSelector(!showWidgetSelector)}
              className="px-4 py-2 bg-[#111132] border border-gray-700 rounded-lg hover:bg-[#1b1b46] text-sm transition-colors"
            >
              {showWidgetSelector ? "Hide Selector" : "Select Widgets"}
            </button>
          </div>

          {showWidgetSelector && (
            <div className="bg-[#111132] border border-gray-700 rounded-xl p-4 mb-4">
              <p className="text-sm text-gray-400 mb-3">
                Select widgets to display (multiple selection allowed):
              </p>
              <div className="flex flex-wrap gap-2">
                {availableWidgets.map((widget) => {
                  const isSelected = selectedWidgets.includes(widget.widgetId);
                  return (
                    <button
                      key={widget._id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedWidgets((prev) =>
                            prev.filter((id) => id !== widget.widgetId)
                          );
                        } else {
                          setSelectedWidgets((prev) => [
                            ...prev,
                            widget.widgetId,
                          ]);
                        }
                      }}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isSelected
                          ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                          : "bg-[#0B0A1F] text-gray-400 border border-gray-700 hover:bg-[#1b1b46] hover:text-white"
                      }`}
                    >
                      {widget.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Display Selected Widgets */}
          {selectedWidgets.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
              {selectedWidgets.map((widgetId) => {
                const widget = availableWidgets.find(
                  (w) => w.widgetId === widgetId
                );
                if (!widget) return null;

                return (
                  <div
                    key={widget._id}
                    className="bg-[#111132] border border-gray-700 rounded-xl p-4"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-semibold text-white">
                        {widget.name}
                      </h4>
                      <button
                        onClick={() =>
                          setSelectedWidgets((prev) =>
                            prev.filter((id) => id !== widgetId)
                          )
                        }
                        className="text-gray-400 hover:text-white text-sm"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="w-full" style={{ minHeight: "400px" }}>
                      <iframe
                        src={widget.url}
                        className="w-full border-0 rounded-lg"
                        style={{ minHeight: "400px", height: "600px" }}
                        title={widget.name}
                        loading="lazy"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex space-x-8">
        {/* Left Column - GIST Generation and News Feed */}
        <div className="flex-1 w-3/4">
          {/* Tabs */}
          <div className="flex items-center justify-between mb-6">
            <div className={`flex ${activeTab === "rss" ? "w-full" : "w-full"}`}>
              <button
                onClick={() => {
                  setActiveTab("rss");
                  setCurrentPage(1);
                }}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === "rss"
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                    : "text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                }`}
              >
                RSS Feed
              </button>
              <button
                onClick={() => {
                  setActiveTab("bookmarks");
                  setCurrentPage(1);
                }}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === "bookmarks"
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                    : "text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                }`}
              >
                Recent Bookmarks ({recentBookmarks.length})
              </button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="flex items-center mb-6 space-x-4">
            <div className="relative flex-1">
              <FiSearch
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="text"
                placeholder="Search by keyword or tag"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#111132] border border-gray-700 text-white rounded-lg pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex space-x-2 bg-[#0B0A1F] rounded-lg p-1 border border-gray-700">
              <button
                onClick={() => {
                  setActiveFilter("All");
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeFilter === "All"
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                    : "text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                }`}
              >
                All
              </button>
              <button
                onClick={() => {
                  setActiveFilter("Today");
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeFilter === "Today"
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                    : "text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                }`}
              >
                Today
              </button>
              <button
                onClick={() => {
                  setActiveFilter("3 Days");
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeFilter === "3 Days"
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                    : "text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                }`}
              >
                3 Days
              </button>
              <button
                onClick={() => {
                  setActiveFilter("7 Days");
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeFilter === "7 Days"
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                    : "text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                }`}
              >
                7 Days
              </button>
              <button
                onClick={() => {
                  setActiveFilter("Older");
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeFilter === "Older"
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                    : "text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                }`}
              >
                Older
              </button>
            </div>
          </div>

          {/* Tag Filters */}
          <div className="flex flex-wrap gap-2 mb-8">
            {displayTags.map((tag) => (
              <button
                key={tag}
                onClick={() => handleTagClick(tag)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  selectedTags.includes(tag)
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-md"
                    : "bg-[#111132] text-gray-400 border border-gray-700 hover:border-pink-500 hover:text-white hover:bg-[#1b1b46]"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {/* News Feed / RSS Feed / Recent Bookmarks */}
          {activeTab === "rss" ? (
            <>
              {rssLoading ? (
                <div className="text-center py-10">
                  <Loader2 className="w-8 h-8 animate-spin text-pink-500 mx-auto mb-4" />
                  <p className="text-gray-400">Loading RSS feed...</p>
                </div>
              ) : rssError ? (
                <div className="text-center text-red-500 py-10 border border-red-900/50 bg-red-900/10 rounded-xl">
                  <p className="font-medium">{rssError}</p>
                </div>
              ) : filteredRSSFeed.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {currentRSSItems.map((item) => (
                      <RSSFeedCard
                        key={item.id}
                        item={item}
                        isBookmarked={bookmarkedRSSItems.has(item.id)}
                        onBookmark={handleBookmarkRSSItem}
                        onShare={handleShareRSSItem}
                        onReadMore={() => navigate(`/daily-news/${item.id}`)}
                      />
                    ))}
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex justify-center items-center space-x-2 mt-8">
                      <button
                        onClick={() => paginate(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="p-2 rounded-lg bg-[#111132] text-gray-400 hover:text-white hover:bg-[#1b1b46] disabled:opacity-50 transition-colors"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (number) => (
                          <button
                            key={number}
                            onClick={() => paginate(number)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                              currentPage === number
                                ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                                : "bg-[#111132] text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                            }`}
                          >
                            {number}
                          </button>
                        )
                      )}
                      <button
                        onClick={() => paginate(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="p-2 rounded-lg bg-[#111132] text-gray-400 hover:text-white hover:bg-[#1b1b46] disabled:opacity-50 transition-colors"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </div>
                  )}
                </>
              ) : visibleRssFeed.length === 0 ? (
                <div className="text-center text-gray-400 py-10 bg-[#111132] rounded-xl border border-gray-700">
                  <p>No RSS feed items found in database.</p>
                  <p className="mt-2 text-sm">
                    Click "Fetch Fresh Feeds" button to load RSS feeds from
                    rss.app
                  </p>
                </div>
              ) : (
                <div className="text-center text-gray-400 py-10 bg-[#111132] rounded-xl border border-gray-700">
                  <p>No RSS feed items found for your current filters.</p>
                  <p className="mt-2 text-sm">
                    Try adjusting your search term or selected tags.
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              {filteredBookmarks.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {currentBookmarks.map((bookmark) => {
                      if (bookmark.type === "rss") {
                        // Convert BookmarkItem to RSSFeedItem format for RSSFeedCard
                        const rssItem: RSSFeedItem = {
                          id: bookmark.id.replace("rss-", ""),
                          url: bookmark.url || "",
                          title: bookmark.title,
                          content_text:
                            bookmark.content_text || bookmark.content || "",
                          content_html: bookmark.content_html,
                          date_published: bookmark.date,
                          authors: bookmark.authors || [],
                          tags: bookmark.tags,
                          image: bookmark.image,
                        };
                        return (
                          <RSSFeedCard
                            key={bookmark.id}
                            item={rssItem}
                            isBookmarked={true}
                            onBookmark={handleBookmarkRSSItem}
                            onShare={handleShareRSSItem}
                            onReadMore={() => navigate(`/daily-news/${rssItem.id}`)}
                          />
                        );
                      } else {
                        // For articles, show a simplified card
                        return (
                          <div
                            key={bookmark.id}
                            className="bg-[#111132] rounded-xl p-6 border border-gray-700 shadow-lg h-full flex flex-col hover:bg-[#1b1b46] transition-colors duration-200"
                          >
                            <div className="flex justify-between items-center mb-3">
                              <p className="text-gray-400 text-sm flex items-center">
                                <FiClock
                                  className="mr-2 text-purple-400"
                                  size={16}
                                />
                                {new Date(bookmark.date).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "long",
                                    day: "numeric",
                                    year: "numeric",
                                  }
                                )}
                              </p>
                              <FiBookmark
                                className="text-pink-500 fill-pink-500"
                                size={20}
                              />
                            </div>
                            <h3 className="text-xl font-semibold text-white mb-2 leading-relaxed line-clamp-2">
                              {bookmark.title}
                            </h3>
                            {bookmark.source && (
                              <p className="text-gray-400 text-sm mb-2">
                                {bookmark.source}
                              </p>
                            )}
                            {bookmark.tags && bookmark.tags.length > 0 && (
                              <div className="flex flex-wrap gap-2 mb-3">
                                {bookmark.tags.map((tag, index) => (
                                  <span
                                    key={index}
                                    className="bg-[#0B0A1F] text-purple-400 text-xs px-3 py-1 rounded-full border border-purple-900/50"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="flex-grow mb-4">
                              {bookmark.content ? (
                                <p className="text-gray-300 line-clamp-3 text-sm">
                                  {bookmark.content}
                                </p>
                              ) : (
                                <p className="text-gray-500 text-sm italic">
                                  No description available
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      }
                    })}
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex justify-center items-center space-x-2 mt-8">
                      <button
                        onClick={() => paginate(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="p-2 rounded-lg bg-[#111132] text-gray-400 hover:text-white hover:bg-[#1b1b46] disabled:opacity-50 transition-colors"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (number) => (
                          <button
                            key={number}
                            onClick={() => paginate(number)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                              currentPage === number
                                ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                                : "bg-[#111132] text-gray-400 hover:text-white hover:bg-[#1b1b46]"
                            }`}
                          >
                            {number}
                          </button>
                        )
                      )}
                      <button
                        onClick={() => paginate(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="p-2 rounded-lg bg-[#111132] text-gray-400 hover:text-white hover:bg-[#1b1b46] disabled:opacity-50 transition-colors"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center text-gray-400 py-10 bg-[#111132] rounded-xl border border-gray-700">
                  <p>No bookmarks found.</p>
                  <p className="mt-2 text-sm">
                    Bookmark articles or RSS feeds to see them here.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Column - Recent Bookmarks */}
        <div className="w-1/4 flex-shrink-0">
          <div className="bg-[#111132] rounded-xl border border-gray-700 p-4">
            <div className="flex items-center justify-between mb-3">
              <button
                onClick={() =>
                  setCalendarMonth(
                    (prev) =>
                      new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                className="p-2 rounded-lg hover:bg-[#1b1b46]"
              >
                <FiChevronLeft size={18} className="text-gray-300" />
              </button>
              <div className="text-center">
                <p className="text-sm text-gray-400 uppercase tracking-wide">
                  Daily News Calendar
                </p>
                <p className="text-lg font-semibold">
                  {calendarMonth.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
              <button
                onClick={() =>
                  setCalendarMonth(
                    (prev) =>
                      new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                className="p-2 rounded-lg hover:bg-[#1b1b46]"
                disabled={
                  calendarMonth.getFullYear() === new Date().getFullYear() &&
                  calendarMonth.getMonth() === new Date().getMonth()
                }
              >
                <FiChevronRight size={18} className="text-gray-300" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-xs text-gray-400 mb-2">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: leadingBlankDays }).map((_, idx) => (
                <div key={`blank-${idx}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const date = new Date(
                  calendarMonth.getFullYear(),
                  calendarMonth.getMonth(),
                  idx + 1
                );
                const isToday = isSameDay(date, new Date());
                const isSelected =
                  selectedDate && isSameDay(date, selectedDate);
                const isFuture =
                  date.getTime() >
                  new Date(new Date().toDateString()).getTime();

                return (
                  <button
                    key={date.toISOString()}
                    onClick={() => {
                      setSelectedDate(isSelected ? null : date);
                      setCurrentPage(1);
                    }}
                    disabled={isFuture}
                    className={`aspect-square rounded-lg text-sm flex items-center justify-center transition-colors
            ${
              isSelected
                ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white"
                : isToday
                ? "border border-pink-500 text-white"
                : "bg-[#0B0A1F] text-gray-300 hover:bg-[#1b1b46]"
            }
            ${isFuture ? "opacity-30 cursor-not-allowed" : ""}
          `}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {selectedDate && (
              <button
                onClick={() => setSelectedDate(null)}
                className="w-full mt-4 px-3 py-2 rounded-lg text-sm font-medium border border-gray-700 text-gray-300 hover:text-white hover:bg-[#1b1b46]"
              >
                Clear Date Filter
              </button>
            )}
          </div>
          <div className="mt-8 flex items-center mb-4">
            <FiBookmark className="text-pink-500 mr-3" size={24} />
            <h2 className="text-xl font-bold text-white">Recent Bookmarks</h2>
          </div>
          {personalizedSuggestions.length > 0 ? (
            <div className="space-y-3">
              {personalizedSuggestions.map((suggestion) => (
                <PersonalizedSuggestionCard
                  key={suggestion.id}
                  suggestion={suggestion}
                  onClick={() => {
                    if (suggestion.type === "rss") {
                      navigate(`/daily-news/${suggestion.id.replace("rss-", "")}`);
                    }
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-400 py-8 bg-[#111132] rounded-xl border border-gray-700">
              <FiBookmark className="mx-auto mb-2 text-gray-500" size={32} />
              <p className="text-sm">No bookmarks yet</p>
              <p className="text-xs mt-1">
                Bookmark RSS items to see them here
              </p>
            </div>
          )}
        </div>
      </div>

      {isModalOpen && selectedArticle && (
        <NewsDetailModal article={selectedArticle} onClose={closeModal} />
      )}
    </div>
  );
};

export default DailyNews;
