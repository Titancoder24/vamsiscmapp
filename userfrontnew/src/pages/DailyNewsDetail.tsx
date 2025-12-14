import { toast } from "@/hooks/use-toast";
import { ArrowLeft, HelpCircle, Loader2, Sparkles } from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FiClock, FiExternalLink, FiTag } from "react-icons/fi";
import { useNavigate, useParams } from "react-router-dom";
import { apiService } from "../services/api";
import type { GeneratedMCQ, NewsGist, RSSFeedItem } from "../types/news";

const formatDisplayDate = (dateString?: string) => {
  if (!dateString) return "Unknown date";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }
  return parsed.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

const DailyNewsDetail: React.FC = () => {
  const navigate = useNavigate();
  const { newsId } = useParams<{ newsId: string }>();

  const [article, setArticle] = useState<RSSFeedItem | null>(null);
  const [articleError, setArticleError] = useState<string | null>(null);
  const [isArticleLoading, setIsArticleLoading] = useState(true);

  const [gist, setGist] = useState<NewsGist | null>(null);
  const [isGistLoading, setIsGistLoading] = useState(true); // Start with loading true
  const [gistError, setGistError] = useState<string | null>(null);

  const [mcq, setMcq] = useState<GeneratedMCQ | null>(null);
  const [isMcqLoading, setIsMcqLoading] = useState(false);
  const [mcqError, setMcqError] = useState<string | null>(null);
  // const [savedQuestionId, setSavedQuestionId] = useState<string | null>(null); // Store saved MCQ ID

  const fetchGist = useCallback(async () => {
    if (!newsId) {
      console.warn("fetchGist called without newsId");
      return;
    }
    console.log("Starting GIST generation for newsId:", newsId);
    setIsGistLoading(true);
    setGistError(null);
    try {
      const data = await apiService.generateRSSGist(newsId);
      console.log("GIST generated successfully:", data);
      setGist(data);
    } catch (error) {
      console.error("Failed to generate gist", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to generate summary. Please try again.";
      setGistError(message);
      toast({
        title: "GIST generation failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsGistLoading(false);
    }
  }, [newsId]);

  const loadArticle = useCallback(async () => {
    if (!newsId) return;
    setIsArticleLoading(true);
    setArticleError(null);
    
    try {
      // Fetch article data
      const data = await apiService.getRSSFeedItem(newsId);
      setArticle(data);
      
      // Check if GIST already exists
      if (data.aiSummary && data.aiSummary.summary) {
        console.log("GIST already exists, using cached version");
        setGist(data.aiSummary);
        setIsGistLoading(false);
      } else {
        // GIST doesn't exist - ensure loading state is true and start generating immediately
        console.log("GIST not found, starting generation...");
        setIsGistLoading(true);
        fetchGist().catch((error) => {
          console.error("GIST generation failed:", error);
          setIsGistLoading(false);
        });
      }
      
      // Load MCQ if available
      if (data.aiMcq) {
        setMcq(data.aiMcq);
        // if (data.aiMcq.questionId) {
        //   setSavedQuestionId(data.aiMcq.questionId);
        // }
      }
    } catch (error) {
      console.error("Failed to fetch article", error);
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load this article. Please try again later.";
      setArticleError(message);
      setIsGistLoading(false);
    } finally {
      setIsArticleLoading(false);
    }
  }, [fetchGist, newsId]);

  useEffect(() => {
    // Start GIST generation immediately when component mounts (before article loads)
    if (newsId) {
      setIsGistLoading(true);
    }
    loadArticle();
  }, [loadArticle, newsId]);

  const handleGenerateMCQ = useCallback(async () => {
    if (!newsId) return;
    setIsMcqLoading(true);
    setMcqError(null);
    try {
      const response = await apiService.generateRSSMCQ(newsId);
      setMcq(response);
      // Store saved question ID if returned
      if (response.savedQuestionId) {
        // setSavedQuestionId(response.savedQuestionId);
      }
      toast({
        title: "Success!",
        description: "MCQ generated successfully. You can now create a test from Previous Uploads.",
      });
    } catch (error) {
      console.error("Failed to generate MCQ", error);
      const message =
        error instanceof Error
          ? error.message
          : "Could not generate MCQ. Please try again.";
      setMcqError(message);
      toast({
        title: "MCQ generation failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsMcqLoading(false);
    }
  }, [newsId]);

  const mcqCorrectIndex = useMemo(() => {
    if (!mcq) return -1;
    if (typeof mcq.correctOption === "number") {
      return mcq.correctOption;
    }
    if (!mcq.correctOption) return -1;
    const normalized = mcq.correctOption.toString().trim().toLowerCase();
    if (!normalized) return -1;

    // Letter form like "A" / "b"
    if (normalized.length === 1) {
      const charCode = normalized.charCodeAt(0);
      if (charCode >= 97 && charCode <= 122) {
        return charCode - 97;
      }
    }

    // Try to match full option text
    return mcq.options.findIndex(
      (option) => option.toLowerCase() === normalized
    );
  }, [mcq]);

  const renderGistContent = () => {
    if (isGistLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-12 space-y-4">
          <Loader2 className="animate-spin text-purple-400" size={32} />
          <div className="text-center space-y-2">
            <p className="text-gray-200 text-lg font-medium">
              Generating AI Summary...
            </p>
            <p className="text-gray-400 text-sm">
              Analyzing article content and extracting key insights
            </p>
          </div>
        </div>
      );
    }

    if (gistError) {
      return (
        <div className="bg-red-900/20 border border-red-500/30 text-red-200 text-sm rounded-lg p-4">
          {gistError}
        </div>
      );
    }

    if (!gist) {
      return (
        <p className="text-gray-400 text-sm">
          Summary not available yet. Try regenerating.
        </p>
      );
    }

    return (
      <div className="space-y-5">
        <p className="text-gray-100 leading-relaxed">{gist.summary}</p>
        {gist.keyPoints && gist.keyPoints.length > 0 && (
          <div>
            <p className="text-sm uppercase tracking-wide text-pink-400 mb-2">
              Key Takeaways
            </p>
            <ul className="space-y-2">
              {gist.keyPoints.map((point, idx) => (
                <li
                  key={`${point}-${idx}`}
                  className="text-gray-300 text-sm flex gap-2"
                >
                  <span className="text-pink-400 mt-1">•</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {gist.actionItems && gist.actionItems.length > 0 && (
          <div>
            <p className="text-sm uppercase tracking-wide text-purple-400 mb-2">
              Practice Prompts
            </p>
            <ul className="space-y-2 text-sm text-gray-200">
              {gist.actionItems.map((item, idx) => (
                <li key={`${item}-${idx}`} className="flex gap-2">
                  <span className="text-purple-400 mt-1">★</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  const renderMCQContent = () => {
    if (!mcq) {
      return (
        <p className="text-gray-400 text-sm">
          Click "Generate MCQ" to create a UPSC-style practice question from
          this article.
        </p>
      );
    }

    return (
      <div className="space-y-4">
        <div>
          <p className="text-sm uppercase tracking-wide text-purple-400 mb-1">
            Question
          </p>
          <p className="text-gray-100">{mcq.question}</p>
        </div>
        <div className="space-y-2">
          {mcq.options.map((option, idx) => {
            const label = String.fromCharCode(65 + idx);
            const isCorrect = idx === mcqCorrectIndex;
            return (
              <div
                key={`${option}-${idx}`}
                className={`rounded-lg border px-3 py-2 text-sm ${
                  isCorrect
                    ? "border-green-500/60 bg-green-500/10 text-green-100"
                    : "border-gray-700 bg-[#0B0A1F] text-gray-200"
                }`}
              >
                <span className="font-semibold mr-2 text-purple-300">
                  {label}.
                </span>
                {option}
              </div>
            );
          })}
        </div>
        {mcq.explanation && (
          <div className="rounded-lg border border-gray-700 bg-[#0B0A1F] p-3">
            <p className="text-sm uppercase tracking-wide text-yellow-300 mb-1">
              Explanation
            </p>
            <p className="text-gray-200 text-sm">{mcq.explanation}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0B0A1F] text-white p-6 lg:p-10">
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-gray-300 hover:text-white text-sm font-medium"
        >
          <ArrowLeft size={18} />
          Back to Daily News
        </button>
        {article?.date_published && (
          <div className="text-sm text-gray-400 flex items-center gap-2">
            <FiClock />
            {formatDisplayDate(article.date_published)}
          </div>
        )}
      </div>

      {articleError ? (
        <div className="bg-red-900/20 border border-red-500/30 text-red-200 rounded-xl p-6">
          {articleError}
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              {isArticleLoading && !article ? (
                <div className="bg-[#111132] border border-gray-700 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
                  </div>
                </div>
              ) : article ? (
                <div className="bg-[#111132] border border-gray-700 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-3 text-sm uppercase tracking-wide text-pink-400">
                    <Sparkles size={18} />
                    UPSC Daily News
                  </div>
                  <h1 className="text-3xl font-semibold leading-tight">
                    {article.title}
                  </h1>
                  {article.authors && article.authors.length > 0 && (
                    <p className="text-gray-400 text-sm">
                      By {article.authors.map((a) => a.name).join(", ")}
                    </p>
                  )}
                  {article.tags && article.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {article.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-3 py-1 rounded-full text-xs bg-[#0B0A1F] border border-purple-800 text-purple-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-gray-300 leading-relaxed">
                    {article.content_text || "No summary provided for this item."}
                  </p>
                </div>
              ) : null}

              {/* GIST Section - Always visible, even while article loads */}
              <div className="bg-[#111132] border border-purple-700/40 rounded-2xl p-6 space-y-1">
                <div className="flex items-center gap-3">
                
                  {isGistLoading && (
                    <div className="flex items-center gap-2 text-purple-300 text-sm">
                      <Loader2 className="animate-spin" size={16} />
                      <span>Generating...</span>
                    </div>
                  )}
                </div>
                {renderGistContent()}
              </div>
            </div>

            <aside className="space-y-6">
              {article && (
                <div className="bg-[#111132] border border-gray-700 rounded-2xl p-5 space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <FiTag className="text-purple-400" />
                    Article Info
                  </h3>
                  <div className="space-y-3 text-sm text-gray-300">
                    <div>
                      <p className="text-gray-400 text-xs uppercase tracking-wide">
                        Published On
                      </p>
                      <p>{formatDisplayDate(article.date_published)}</p>
                    </div>
                    {article.url && (
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-gray-400 text-xs uppercase tracking-wide">
                            Source Link
                          </p>
                          <p className="text-gray-200 line-clamp-2">
                            {article.url}
                          </p>
                        </div>
                        <a
                          href={article.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-pink-400 hover:text-pink-300 flex items-center gap-1 text-xs"
                        >
                          <FiExternalLink />
                          Open
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* <div className="bg-[#111132] border border-gray-700 rounded-2xl p-5">
                <h3 className="text-lg font-semibold mb-3">Original Snippet</h3>
                <div className="text-sm text-gray-300 space-y-3">
                  <p className="leading-relaxed">
                    {article.content_text ||
                      "No textual content available for this item."}
                  </p>
                  {article.content_html && (
                    <details className="text-xs text-gray-400">
                      <summary className="cursor-pointer text-purple-300">
                        View HTML content
                      </summary>
                      <pre className="mt-2 whitespace-pre-wrap break-words bg-[#0B0A1F] border border-gray-800 rounded-lg p-2">
                        {article.content_html}
                      </pre>
                    </details>
                  )}
                </div>
              </div> */}
            </aside>
          </div>

          <div className="mt-8 bg-[#111132] border border-gray-700 rounded-2xl p-6">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="flex items-center gap-2">
                <HelpCircle size={20} className="text-yellow-300" />
                <div>
                  <p className="text-sm uppercase tracking-wide text-yellow-300">
                    UPSC Practice
                  </p>
                  <h3 className="text-xl font-semibold">MCQ Generator</h3>
                </div>
              </div>
              <button
                onClick={handleGenerateMCQ}
                disabled={isMcqLoading}
                className="ml-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-500 text-white font-medium hover:from-purple-700 hover:to-pink-600 disabled:opacity-50"
              >
                {isMcqLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {isMcqLoading ? "Generating..." : "Generate MCQ"}
              </button>
            </div>
            {mcqError && (
              <div className="bg-red-900/20 border border-red-500/30 text-red-200 text-sm rounded-lg p-4 mb-4">
                {mcqError}
              </div>
            )}
            {renderMCQContent()}
          </div>
        </>
      )}
    </div>
  );
};

export default DailyNewsDetail;

