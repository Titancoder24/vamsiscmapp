import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ExternalLink, FileText, Image as ImageIcon, MapPin, Search, X } from "lucide-react";
import { useState } from "react";

interface AiMapResult {
  _id: string;
  name: string;
  description: string;
  fileUrl?: string;
  mimeType?: string;
  location?: {
    type: string;
    coordinates: [number, number];
  };
  entryType: "folder" | "file";
}

export default function AiMap() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AiMapResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedResult, setSelectedResult] = useState<AiMapResult | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      // TODO: API call to search entries
      // Mock data for demonstration
      setTimeout(() => {
        setSearchResults([
          {
            _id: "1",
            name: "Mughal Architecture",
            description: "A comprehensive guide to Mughal architectural styles including Taj Mahal, Red Fort, and Fatehpur Sikri.",
            fileUrl: "https://via.placeholder.com/400x300",
            mimeType: "image/jpeg",
            entryType: "file",
          },
          {
            _id: "2",
            name: "Eastern Ghats",
            description: "Geographic and ecological information about the Eastern Ghats mountain range in India.",
            fileUrl: "https://via.placeholder.com/400x300",
            mimeType: "image/jpeg",
            location: {
              type: "Point",
              coordinates: [80.0, 17.0],
            },
            entryType: "file",
          },
        ]);
        setIsSearching(false);
      }, 500);
    } catch (error) {
      setIsSearching(false);
    }
  };

  const handleResultClick = (result: AiMapResult) => {
    setSelectedResult(result);
    setIsDetailModalOpen(true);
  };

  const getFileIcon = (mimeType?: string) => {
    if (!mimeType) return <FileText className="h-6 w-6" />;
    if (mimeType.startsWith("image/")) return <ImageIcon className="h-6 w-6 text-blue-500" />;
    if (mimeType === "application/pdf") return <FileText className="h-6 w-6 text-red-500" />;
    return <FileText className="h-6 w-6" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b0b1a] via-[#1a1a2e] to-[#16213e] text-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            AI Map Explorer
          </h1>
          <p className="text-gray-300 text-lg">
            Discover learning materials through intelligent search
          </p>
        </div>

        {/* Search Bar */}
        <Card className="mb-8 bg-white/5 border-white/10 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <Input
                  placeholder="Search for topics, locations, or concepts (e.g., 'Mughal Architecture', 'GS Paper 3', 'Eastern Ghats')..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400 h-12 text-lg"
                />
              </div>
              <Button
                onClick={handleSearch}
                disabled={isSearching || !searchQuery.trim()}
                className="bg-pink-500 hover:bg-pink-600 text-white h-12 px-8"
              >
                {isSearching ? "Searching..." : "Search"}
              </Button>
            </div>

            {/* View Mode Toggle */}
            <div className="flex justify-center gap-2 mt-4">
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                onClick={() => setViewMode("grid")}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Grid View
              </Button>
              <Button
                variant={viewMode === "map" ? "default" : "outline"}
                onClick={() => setViewMode("map")}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <MapPin className="h-4 w-4 mr-2" />
                Map View
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {searchResults.length > 0 && (
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold">
                {searchResults.length} result(s) found
              </h2>
              <Button
                variant="ghost"
                onClick={() => {
                  setSearchResults([]);
                  setSearchQuery("");
                }}
                className="text-gray-300 hover:text-white"
              >
                <X className="h-4 w-4 mr-2" />
                Clear
              </Button>
            </div>

            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {searchResults.map((result) => (
                  <Card
                    key={result._id}
                    className="bg-white/5 border-white/10 backdrop-blur-sm hover:bg-white/10 transition-all cursor-pointer overflow-hidden group"
                    onClick={() => handleResultClick(result)}
                  >
                    <div className="relative aspect-video bg-gray-800 overflow-hidden">
                      {result.fileUrl && result.mimeType?.startsWith("image/") ? (
                        <img
                          src={result.fileUrl}
                          alt={result.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          {getFileIcon(result.mimeType)}
                        </div>
                      )}
                      {result.location && (
                        <Badge className="absolute top-2 right-2 bg-pink-500/80 backdrop-blur-sm">
                          <MapPin className="h-3 w-3 mr-1" />
                          Location
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg mb-2 line-clamp-1">
                        {result.name}
                      </h3>
                      <p className="text-gray-300 text-sm line-clamp-2">
                        {result.description || "No description available"}
                      </p>
                      <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                        <ExternalLink className="h-3 w-3" />
                        <span>Click to view details</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="aspect-video bg-gray-900 rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <MapPin className="h-12 w-12 mx-auto mb-4 text-pink-500" />
                      <p className="text-gray-400">Map view will be available with Leaflet integration</p>
                      <p className="text-sm text-gray-500 mt-2">
                        Click on map pins to view location-tagged content
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Empty State */}
        {searchResults.length === 0 && !isSearching && (
          <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
            <CardContent className="py-12 text-center">
              <Search className="h-16 w-16 mx-auto mb-4 text-gray-500" />
              <h3 className="text-xl font-semibold mb-2">Start Exploring</h3>
              <p className="text-gray-400 max-w-md mx-auto">
                Search for learning materials by topic, location, or concept. Use AI-powered semantic search to discover relevant content.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-[#1a1a2e] border-white/10 text-white">
          {selectedResult && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">{selectedResult.name}</DialogTitle>
                <DialogDescription className="text-gray-300">
                  {selectedResult.entryType === "file" ? "File" : "Folder"} Details
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-6 mt-4">
                {/* Image Preview */}
                {selectedResult.fileUrl && selectedResult.mimeType?.startsWith("image/") && (
                  <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
                    <img
                      src={selectedResult.fileUrl}
                      alt={selectedResult.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}

                {/* Description */}
                <div>
                  <h3 className="text-lg font-semibold mb-2">Description</h3>
                  <p className="text-gray-300 leading-relaxed">
                    {selectedResult.description || "No description available"}
                  </p>
                </div>

                {/* Location Info */}
                {selectedResult.location && (
                  <div className="bg-white/5 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-5 w-5 text-pink-500" />
                      <h3 className="text-lg font-semibold">Location</h3>
                    </div>
                    <p className="text-gray-300">
                      Latitude: {selectedResult.location.coordinates[1].toFixed(6)}
                      <br />
                      Longitude: {selectedResult.location.coordinates[0].toFixed(6)}
                    </p>
                    <Button
                      variant="outline"
                      className="mt-3 border-pink-500/50 text-pink-500 hover:bg-pink-500/10"
                      onClick={() => {
                        const url = `https://www.google.com/maps?q=${selectedResult.location?.coordinates[1]},${selectedResult.location?.coordinates[0]}`;
                        window.open(url, "_blank");
                      }}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View on Google Maps
                    </Button>
                  </div>
                )}

                {/* Actions */}
                {selectedResult.fileUrl && (
                  <div className="flex gap-3">
                    <Button
                      className="bg-pink-500 hover:bg-pink-600"
                      onClick={() => {
                        window.open(selectedResult.fileUrl, "_blank");
                      }}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Full Size
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
