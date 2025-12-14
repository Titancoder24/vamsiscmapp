import { rssFeedAPI, RSSFeedItem, RSSFeedStats } from "@/api/rssFeed.api";
import { RSSWidget, rssWidgetAPI } from "@/api/rssWidget.api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Grid3x3,
  List,
  Loader2,
  Save,
  Search,
  Settings,
  Trash2,
  User,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function RSSFeedManagement() {
  const [activeTab, setActiveTab] = useState<"feeds" | "widgets">("feeds");

  // Feed management state
  const [feedItems, setFeedItems] = useState<RSSFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [stats, setStats] = useState<RSSFeedStats | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [viewMode, setViewMode] = useState<"table" | "cards">("cards");
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "single" | "bulk";
    id?: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Simple pagination for all items
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;
  // Stats visibility toggle
  const [showStats, setShowStats] = useState(true);
  // Widget stats visibility toggle
  const [showWidgetStats, setShowWidgetStats] = useState(true);

  // Widget management state
  const [widgets, setWidgets] = useState<RSSWidget[]>([]);
  const [widgetsLoading, setWidgetsLoading] = useState(false);
  const [widgetsSaving, setWidgetsSaving] = useState(false);
  const [enabledWidgets, setEnabledWidgets] = useState<Set<string>>(new Set());

  // Load RSS feed items (load all items for client-side pagination)
  const loadFeedItems = useCallback(async () => {
    try {
      setLoading(true);
      // Load a large number of items to get all items for client-side filtering/pagination
      const response = await rssFeedAPI.getRSSFeedItems(
        1,
        1000 // Load up to 1000 items for client-side pagination
      );
      setFeedItems(response.items || []);
      setTotalItems(response.total || 0);
      setStats(response.stats);
    } catch (error) {
      console.error("Failed to load RSS feed items:", error);
      toast.error("Failed to load RSS feed items");
    } finally {
      setLoading(false);
    }
  }, []);


  // Handle delete
  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      setDeleting(true);

      if (deleteTarget.type === "single" && deleteTarget.id) {
        await rssFeedAPI.deleteRSSFeedItem(deleteTarget.id);
        toast.success("RSS feed item deleted successfully");
      } else if (deleteTarget.type === "bulk" && selectedItems.size > 0) {
        const result = await rssFeedAPI.deleteMultipleRSSFeedItems(
          Array.from(selectedItems)
        );
        toast.success(`Successfully deleted ${result.deletedCount} item(s)`);
        setSelectedItems(new Set());
      }

      await loadFeedItems();
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } catch (error) {
      console.error("Failed to delete RSS feed item(s):", error);
      toast.error("Failed to delete RSS feed item(s)");
    } finally {
      setDeleting(false);
    }
  };



  const openDeleteDialog = (type: "single" | "bulk", id?: string) => {
    setDeleteTarget({ type, id });
    setDeleteDialogOpen(true);
  };

  // Widget management functions
  const loadWidgets = useCallback(async () => {
    try {
      setWidgetsLoading(true);
      const response = await rssWidgetAPI.getAllWidgets();
      setWidgets(response.widgets || []);

      // Initialize enabled widgets set
      const enabled = new Set(
        response.widgets.filter((w) => w.enabled).map((w) => w.widgetId)
      );
      setEnabledWidgets(enabled);
    } catch (error) {
      console.error("Failed to load widgets:", error);
      toast.error("Failed to load widgets");
    } finally {
      setWidgetsLoading(false);
    }
  }, []);

  const handleSaveWidgets = async () => {
    try {
      setWidgetsSaving(true);

      const widgetStatuses = widgets.map((widget) => ({
        widgetId: widget.widgetId,
        enabled: enabledWidgets.has(widget.widgetId),
      }));

      await rssWidgetAPI.bulkUpdateWidgetStatuses(widgetStatuses);
      toast.success("Widget settings saved successfully");
      await loadWidgets();
    } catch (error) {
      console.error("Failed to save widget settings:", error);
      toast.error("Failed to save widget settings");
    } finally {
      setWidgetsSaving(false);
    }
  };

  const toggleWidget = (widgetId: string) => {
    setEnabledWidgets((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(widgetId)) {
        newSet.delete(widgetId);
      } else {
        newSet.add(widgetId);
      }
      return newSet;
    });
  };

  useEffect(() => {
    if (activeTab === "feeds") {
      loadFeedItems();
    } else if (activeTab === "widgets") {
      loadWidgets();
    }
  }, [activeTab, loadFeedItems, loadWidgets]);

  // Reset pagination when items change
  useEffect(() => {
    setCurrentPage(1);
  }, [feedItems, searchTerm]);

  const widgetIcons: { [key: string]: string } = {
    wall: "📰",
    list: "📋",
    carousel: "🎠",
    imageboard: "🖼️",
    ticker: "📺",
    magazine: "📖",
    feed: "📡",
  };

  // Filter feed items based on search term (client-side filtering for now)
  const filteredItems = feedItems.filter((item) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      item.title.toLowerCase().includes(searchLower) ||
      item.content_text?.toLowerCase().includes(searchLower) ||
      item.tags?.some((tag) => tag.toLowerCase().includes(searchLower))
    );
  });

  // Apply client-side search filter
  const displayItems = searchTerm ? filteredItems : feedItems;
  const displayTotal = searchTerm ? filteredItems.length : totalItems;

  // Simple pagination for all items
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedItems = displayItems.slice(startIndex, endIndex);
  const totalPages = Math.ceil(displayItems.length / itemsPerPage);

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  const toggleSelectItem = (id: string) => {
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleSelectAll = (items: RSSFeedItem[] = paginatedItems) => {
    const currentPageItems = items.map((item) => item.id);
    const allCurrentPageSelected = currentPageItems.every((id) =>
      selectedItems.has(id)
    );
    if (allCurrentPageSelected) {
      // Deselect all current page items
      setSelectedItems((prev) => {
        const newSet = new Set(prev);
        currentPageItems.forEach((id) => newSet.delete(id));
        return newSet;
      });
    } else {
      // Select all current page items
      setSelectedItems((prev) => {
        const newSet = new Set(prev);
        currentPageItems.forEach((id) => newSet.add(id));
        return newSet;
      });
    }
  };

  // Feed Item Card Component
  const FeedItemCard = ({ item }: { item: RSSFeedItem }) => {
    const isSelected = selectedItems.has(item.id);

    return (
      <Card
        className={`relative ${isSelected ? "ring-2 ring-purple-500" : ""}`}
      >
        <div className="absolute top-2 left-2 z-10">
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => toggleSelectItem(item.id)}
          />
        </div>
        <CardHeader>
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <CardTitle className="text-lg line-clamp-2 pr-8">
                {item.title}
              </CardTitle>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2">
                {item.isNew && (
                  <Badge className="bg-blue-100 text-blue-800 border border-blue-200">
                    New
                  </Badge>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openDeleteDialog("single", item.id)}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <CardDescription className="flex items-center gap-2 text-xs">
            <Calendar className="w-3 h-3" />
            {formatDate(item.date_published)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {item.image && (
            <div className="mb-3 rounded-lg overflow-hidden">
              <img
                src={item.image}
                alt={item.title}
                className="w-full h-40 object-cover"
              />
            </div>
          )}
          {item.content_text && (
            <p className="text-sm text-gray-600 line-clamp-3 mb-3">
              {item.content_text}
            </p>
          )}
          {item.tags && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {item.tags.slice(0, 3).map((tag, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {item.tags.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{item.tags.length - 3}
                </Badge>
              )}
            </div>
          )}
          {item.authors && item.authors.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
              <User className="w-3 h-3" />
              <span>{item.authors.map((a) => a.name).join(", ")}</span>
            </div>
          )}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(item.url, "_blank")}
              className="flex-1"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              View
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            RSS Feed Management
          </h1>
          <p className="text-gray-600 mt-1">
            Manage RSS feeds and widgets from rss.app
          </p>
        </div>
        <div className="flex gap-2">
          {activeTab === "widgets" && (
            <Button
              onClick={handleSaveWidgets}
              disabled={widgetsSaving || widgetsLoading}
              className="bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600"
            >
              {widgetsSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2 border-b w-full">
          <button
            onClick={() => setActiveTab("feeds")}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === "feeds"
                ? "border-b-2 border-purple-600 text-purple-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Feed Management
          </button>
          <button
            onClick={() => setActiveTab("widgets")}
            className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
              activeTab === "widgets"
                ? "border-b-2 border-purple-600 text-purple-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Settings className="w-4 h-4" />
            Widget Management
          </button>
        </div>
        {(stats && activeTab === "feeds") || (widgets.length > 0 && activeTab === "widgets") ? (
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (activeTab === "feeds") {
                  setShowStats(!showStats);
                } else {
                  setShowWidgetStats(!showWidgetStats);
                }
              }}
              className="flex items-center gap-1 justify-center"
            >
              {(activeTab === "feeds" ? showStats : showWidgetStats) ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  Hide Stats
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  Show Stats
                </>
              )}
            </Button>
          </div>
        ) : null}
      </div>
      {/* Widget Management Tab */}
      {activeTab === "widgets" && (
        <div className="space-y-6">
          {/* Merged Summary & Info Card */}
          {!widgetsLoading && widgets.length > 0 && showWidgetStats && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle>Widget Statistics</CardTitle>
                  <Badge variant="outline" className="text-xs">
                    {enabledWidgets.size}/{widgets.length} Enabled
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="text-center p-3 bg-purple-50 rounded-lg border border-purple-100">
                    <div className="text-2xl font-bold text-purple-600">
                      {enabledWidgets.size}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">Enabled</div>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="text-2xl font-bold text-gray-600">
                      {widgets.length - enabledWidgets.size}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">Disabled</div>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-100">
                    <div className="text-2xl font-bold text-blue-600">
                      {widgets.length}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">Total</div>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg border border-green-100">
                    <div className="text-2xl font-bold text-green-600">
                      {widgets.length > 0 ? Math.round((enabledWidgets.size / widgets.length) * 100) : 0}%
                    </div>
                    <div className="text-xs text-gray-600 mt-1">Enabled Rate</div>
                  </div>
                </div>
                <div className="pt-3 border-t border-gray-200">
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Info:</span> Enable or disable RSS widgets that users can access. 
                    Only enabled widgets will be available for users to select in their Daily News page.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Widgets Grid */}
          {widgetsLoading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {widgets.map((widget) => {
                const isEnabled = enabledWidgets.has(widget.widgetId);

                return (
                  <Card
                    key={widget._id}
                    className={`cursor-pointer transition-all ${
                      isEnabled
                        ? "border-purple-500 bg-purple-50"
                        : "border-gray-200 bg-gray-50"
                    }`}
                    onClick={() => toggleWidget(widget.widgetId)}
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="text-4xl">
                            {widgetIcons[widget.type] || "📦"}
                          </div>
                          <div>
                            <CardTitle className="text-lg">
                              {widget.name}
                            </CardTitle>
                            <CardDescription className="text-xs capitalize">
                              {widget.type}
                            </CardDescription>
                          </div>
                        </div>
                        <Checkbox
                          checked={isEnabled}
                          onCheckedChange={() => toggleWidget(widget.widgetId)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="text-xs text-gray-500">
                          <span className="font-semibold">URL: </span>
                          <span className="break-all">{widget.url}</span>
                        </div>
                        <div
                          className={`inline-block px-2 py-1 rounded text-xs ${
                            isEnabled
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          {isEnabled ? "✓ Enabled" : "✗ Disabled"}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Feed Management Tab */}
      {activeTab === "feeds" && (
        <>
          {/* Stats Toggle Button */}

          {/* Stats Cards */}
          {stats && showStats && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Total Items</CardDescription>
                    <CardTitle className="text-2xl">
                      {stats.totalItems}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>New Items</CardDescription>
                    <CardTitle className="text-2xl text-green-600">
                      {stats.inserted}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Updated Items</CardDescription>
                    <CardTitle className="text-2xl text-blue-600">
                      {stats.modified}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Validated Items</CardDescription>
                    <CardTitle className="text-2xl text-purple-600">
                      {stats.valid}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>
            </>
          )}

          {/* Search and Filters */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>RSS Feed Items</CardTitle>
                  <CardDescription>
                    Showing {displayItems.length} of {displayTotal} items
                    {searchTerm && ` (filtered by "${searchTerm}")`}
                  </CardDescription>
                </div>
                <div className="flex gap-2 flex-wrap justify-end">
                  {selectedItems.size > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => openDeleteDialog("bulk")}
                      disabled={deleting}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Selected ({selectedItems.size})
                    </Button>
                  )}
                  <div className="flex border rounded-md">
                    <Button
                      variant={viewMode === "cards" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("cards")}
                      className="rounded-r-none"
                    >
                      <Grid3x3 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={viewMode === "table" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("table")}
                      className="rounded-l-none"
                    >
                      <List className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search by title, content, or tags..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                    }}
                    className="pl-10"
                  />
                </div>
              </div>

              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                </div>
              ) : displayItems.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  {searchTerm
                    ? "No items found matching your search."
                    : "No RSS feed items found."}
                </div>
              ) : viewMode === "cards" ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-gray-600">
                        {displayItems.length} items
                      </Badge>
                    </div>
                    {totalPages > 1 && (
                      <div className="flex gap-2 items-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCurrentPage((prev) => Math.max(1, prev - 1))
                          }
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <span className="text-sm text-gray-600">
                          Page {currentPage} of {totalPages}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCurrentPage((prev) =>
                              Math.min(totalPages, prev + 1)
                            )
                          }
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {paginatedItems.map((item) => (
                      <FeedItemCard key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-gray-600">
                        {displayItems.length} items
                      </Badge>
                    </div>
                    {totalPages > 1 && (
                      <div className="flex gap-2 items-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCurrentPage((prev) => Math.max(1, prev - 1))
                          }
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <span className="text-sm text-gray-600">
                          Page {currentPage} of {totalPages}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCurrentPage((prev) =>
                              Math.min(totalPages, prev + 1)
                            )
                          }
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            <Checkbox
                              checked={
                                paginatedItems.length > 0 &&
                                paginatedItems.every((item) =>
                                  selectedItems.has(item.id)
                                )
                              }
                              onCheckedChange={() =>
                                toggleSelectAll(paginatedItems)
                              }
                            />
                          </TableHead>
                          <TableHead className="w-[250px]">Title</TableHead>
                          <TableHead className="w-[200px]">Content</TableHead>
                          <TableHead>Date Published</TableHead>
                          <TableHead>Authors</TableHead>
                          <TableHead>Tags</TableHead>
                          <TableHead>Image</TableHead>
                          <TableHead className="text-right w-[150px]">
                            Actions
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>
                              <Checkbox
                                checked={selectedItems.has(item.id)}
                                onCheckedChange={() =>
                                  toggleSelectItem(item.id)
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <div className="max-w-[250px]">
                                <p className="font-medium line-clamp-2">
                                  {item.title}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="max-w-[200px]">
                                {item.content_text ? (
                                  <p className="text-sm text-gray-500 line-clamp-2">
                                    {item.content_text.substring(0, 150)}
                                    {item.content_text.length > 150 && "..."}
                                  </p>
                                ) : (
                                  <span className="text-sm text-gray-400">
                                    No content
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-400" />
                                <span className="text-sm">
                                  {formatDate(item.date_published)}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              {item.authors && item.authors.length > 0 ? (
                                <div className="flex items-center gap-2">
                                  <User className="w-4 h-4 text-gray-400" />
                                  <span className="text-sm">
                                    {item.authors.map((a) => a.name).join(", ")}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-sm text-gray-400">
                                  N/A
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {item.tags && item.tags.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {item.tags.slice(0, 3).map((tag, index) => (
                                    <Badge
                                      key={index}
                                      variant="secondary"
                                      className="text-xs"
                                    >
                                      {tag}
                                    </Badge>
                                  ))}
                                  {item.tags.length > 3 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{item.tags.length - 3}
                                    </Badge>
                                  )}
                                </div>
                              ) : (
                                <span className="text-sm text-gray-400">
                                  No tags
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {item.image ? (
                                <Badge
                                  variant="outline"
                                  className="text-green-600 border-green-300"
                                >
                                  Yes
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="text-gray-400"
                                >
                                  No
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    window.open(item.url, "_blank")
                                  }
                                  className="text-purple-600 hover:text-purple-700"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    openDeleteDialog("single", item.id)
                                  }
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
              {/* <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedItems.size === displayItems.length && displayItems.length > 0}
                          onCheckedChange={toggleSelectAll}
                        />
                      </TableHead>
                      <TableHead className="w-[300px]">Title</TableHead>
                      <TableHead>Date Published</TableHead>
                      <TableHead>Authors</TableHead>
                      <TableHead>Tags</TableHead>
                      <TableHead>Image</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedItems.has(item.id)}
                            onCheckedChange={() => toggleSelectItem(item.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="max-w-[300px]">
                            <p className="font-medium line-clamp-2">{item.title}</p>
                            {item.content_text && (
                              <p className="text-sm text-gray-500 line-clamp-1 mt-1">
                                {item.content_text.substring(0, 100)}...
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span className="text-sm">{formatDate(item.date_published)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {item.authors && item.authors.length > 0 ? (
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4 text-gray-400" />
                              <span className="text-sm">
                                {item.authors.map(a => a.name).join(', ')}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">N/A</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {item.tags && item.tags.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {item.tags.slice(0, 3).map((tag, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                              {item.tags.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{item.tags.length - 3}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">No tags</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {item.image ? (
                            <div className="flex items-center gap-2">
                              <ImageIcon className="w-4 h-4 text-green-500" />
                              <span className="text-xs text-gray-500">Yes</span>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">No</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(item.url, '_blank')}
                              className="text-purple-600 hover:text-purple-700"
                            >
                              <ExternalLink className="w-4 h-4 mr-1" />
                              View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openDeleteDialog('single', item.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )} */}
            </CardContent>
          </Card>
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.type === "bulk"
                ? `This will permanently delete ${selectedItems.size} selected RSS feed item(s). This action cannot be undone.`
                : "This will permanently delete this RSS feed item. This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
