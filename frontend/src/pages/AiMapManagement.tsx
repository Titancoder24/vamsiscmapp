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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ChevronRight,
  Edit,
  File,
  FileText,
  Folder,
  FolderUp,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Plus,
  Search,
  Trash2,
  Upload,
  X
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface AiMapEntry {
  _id: string;
  name: string;
  description: string;
  entryType: "folder" | "file";
  parent: string | null;
  fileUrl?: string;
  mimeType?: string;
  location?: {
    type: string;
    coordinates: [number, number]; // [longitude, latitude]
  };
  createdAt: string;
}

interface UploadFile {
  file: File;
  relativePath: string;
  preview?: string;
}

export default function AiMapManagement() {
  const [entries, setEntries] = useState<AiMapEntry[]>([]);
  const [currentPath, setCurrentPath] = useState<string[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  
  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [uploadFolderDialogOpen, setUploadFolderDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<AiMapEntry | null>(null);
  
  // Upload states
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  
  // Form states
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    entryType: "folder" as "folder" | "file",
    selectedFile: null as File | null,
    latitude: "",
    longitude: "",
    parentId: null as string | null,
  });

  // Get current folder's children
  const currentParentId = currentPath.length > 0 
    ? entries.find(e => e.name === currentPath[currentPath.length - 1])?._id || null
    : null;

  const filteredEntries = entries.filter(entry => {
    const matchesParent = entry.parent === currentParentId;
    const matchesSearch = searchTerm === "" || 
      entry.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesParent && matchesSearch;
  });

  const folders = filteredEntries.filter(e => e.entryType === "folder");
  const files = filteredEntries.filter(e => e.entryType === "file");

  // Handle folder upload (multiple files)
  const handleFolderUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray: UploadFile[] = [];
    
    // Process each file
    Array.from(files).forEach((file) => {
      // Check file size (max 50MB per file)
      if (file.size > 50 * 1024 * 1024) {
        toast.error(`File ${file.name} exceeds 50MB limit`);
        return;
      }

      // Get relative path from webkitRelativePath if available (browser folder selection)
      const relativePath = (file as any).webkitRelativePath || file.name;
      
      // Create preview for images
      let preview: string | undefined;
      if (file.type.startsWith("image/")) {
        preview = URL.createObjectURL(file);
      }

      fileArray.push({
        file,
        relativePath,
        preview,
      });
    });

    setUploadFiles(fileArray);
    toast.success(`${fileArray.length} file(s) selected`);
  };

  // Handle zip file upload
  const handleZipUpload = async (file: File) => {
    if (!file.name.endsWith('.zip')) {
      toast.error("Please select a ZIP file");
      return;
    }

    // TODO: Extract zip file on backend
    // For now, show message that zip extraction will be handled by backend
    toast.info("ZIP file selected. Extraction will be handled by backend.");
    setUploadFiles([{
      file,
      relativePath: file.name,
    }]);
  };

  // Upload folder structure
  const handleUploadFolder = async () => {
    if (uploadFiles.length === 0) {
      toast.error("Please select files to upload");
      return;
    }

    if (!formData.name.trim()) {
      toast.error("Folder name is required");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Create folder entry first
      const folderEntry: AiMapEntry = {
        _id: `folder-${Date.now()}`,
        name: formData.name,
        description: formData.description || `Folder containing ${uploadFiles.length} file(s)`,
        entryType: "folder",
        parent: currentParentId,
        createdAt: new Date().toISOString(),
      };

      setEntries(prev => [...prev, folderEntry]);

      // Upload files one by one (in real implementation, this would be handled by backend)
      for (let i = 0; i < uploadFiles.length; i++) {
        const uploadFile = uploadFiles[i];
        
        // TODO: API call to upload file to folder
        const fileEntry: AiMapEntry = {
          _id: `file-${Date.now()}-${i}`,
          name: uploadFile.file.name,
          description: "",
          entryType: "file",
          parent: folderEntry._id,
          fileUrl: uploadFile.preview || URL.createObjectURL(uploadFile.file),
          mimeType: uploadFile.file.type,
          createdAt: new Date().toISOString(),
        };

        setEntries(prev => [...prev, fileEntry]);
        setUploadProgress(((i + 1) / uploadFiles.length) * 100);
      }

      toast.success(`Successfully uploaded ${uploadFiles.length} file(s) to folder "${formData.name}"`);
      setUploadFolderDialogOpen(false);
      setUploadFiles([]);
      setFormData({
        name: "",
        description: "",
        entryType: "folder",
        selectedFile: null,
        latitude: "",
        longitude: "",
        parentId: currentParentId,
      });
    } catch (error) {
      toast.error("Failed to upload folder");
      console.error("Upload error:", error);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Remove file from upload list
  const removeUploadFile = (index: number) => {
    const file = uploadFiles[index];
    if (file.preview) {
      URL.revokeObjectURL(file.preview);
    }
    setUploadFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Clear upload files
  const clearUploadFiles = () => {
    uploadFiles.forEach(file => {
      if (file.preview) {
        URL.revokeObjectURL(file.preview);
      }
    });
    setUploadFiles([]);
  };

  // Handlers
  const handleCreateEntry = async () => {
    if (!formData.name.trim()) {
      toast.error("Name is required");
      return;
    }

    if (formData.entryType === "file" && !formData.selectedFile) {
      toast.error("Please select a file");
      return;
    }

    try {
      // TODO: API call to create entry
      const newEntry: AiMapEntry = {
        _id: `entry-${Date.now()}`,
        name: formData.name,
        description: formData.description,
        entryType: formData.entryType,
        parent: currentParentId,
        fileUrl: formData.selectedFile ? URL.createObjectURL(formData.selectedFile) : undefined,
        mimeType: formData.selectedFile?.type,
        location: formData.latitude && formData.longitude ? {
          type: "Point",
          coordinates: [parseFloat(formData.longitude), parseFloat(formData.latitude)]
        } : undefined,
        createdAt: new Date().toISOString(),
      };

      setEntries(prev => [...prev, newEntry]);
      setCreateDialogOpen(false);
      setFormData({
        name: "",
        description: "",
        entryType: "folder",
        selectedFile: null,
        latitude: "",
        longitude: "",
        parentId: currentParentId,
      });
      toast.success(`${formData.entryType === "folder" ? "Folder" : "File"} created successfully`);
    } catch (error) {
      toast.error("Failed to create entry");
    }
  };

  const handleEditEntry = async () => {
    if (!selectedEntry || !formData.name.trim()) {
      toast.error("Name is required");
      return;
    }

    try {
      // TODO: API call to update entry
      setEntries(prev => prev.map(entry =>
        entry._id === selectedEntry._id
          ? { ...entry, name: formData.name, description: formData.description }
          : entry
      ));
      setEditDialogOpen(false);
      setSelectedEntry(null);
      toast.success("Entry updated successfully");
    } catch (error) {
      toast.error("Failed to update entry");
    }
  };

  const handleDeleteEntry = async () => {
    if (!selectedEntry) return;

    try {
      // TODO: API call to delete entry
      setEntries(prev => prev.filter(entry => entry._id !== selectedEntry._id));
      setDeleteDialogOpen(false);
      setSelectedEntry(null);
      toast.success("Entry deleted successfully");
    } catch (error) {
      toast.error("Failed to delete entry");
    }
  };

  const handleFolderClick = (folder: AiMapEntry) => {
    setCurrentPath(prev => [...prev, folder.name]);
    setExpandedFolders(prev => new Set([...prev, folder._id]));
  };

  const handleNavigateToFolder = (index: number) => {
    setCurrentPath(prev => prev.slice(0, index + 1));
  };

  const openEditDialog = (entry: AiMapEntry) => {
    setSelectedEntry(entry);
    setFormData({
      name: entry.name,
      description: entry.description,
      entryType: entry.entryType,
      selectedFile: null,
      latitude: entry.location?.coordinates[1]?.toString() || "",
      longitude: entry.location?.coordinates[0]?.toString() || "",
      parentId: entry.parent,
    });
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (entry: AiMapEntry) => {
    setSelectedEntry(entry);
    setDeleteDialogOpen(true);
  };

  const getFileIcon = (mimeType?: string) => {
    if (!mimeType) return <File className="h-5 w-5" />;
    if (mimeType.startsWith("image/")) return <ImageIcon className="h-5 w-5 text-blue-500" />;
    if (mimeType === "application/pdf") return <FileText className="h-5 w-5 text-red-500" />;
    return <File className="h-5 w-5" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">AI Map Management</h1>
          <p className="text-muted-foreground">Manage content repository for the AI Map feature</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={uploadFolderDialogOpen} onOpenChange={setUploadFolderDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FolderUp className="w-4 h-4 mr-2" />
                Upload Folder
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle>Upload Folder</DialogTitle>
                <DialogDescription>
                  Upload multiple files or a ZIP archive to create a folder structure.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="folder-name">Folder Name *</Label>
                  <Input
                    id="folder-name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter folder name..."
                  />
                </div>

                <div>
                  <Label htmlFor="folder-description">Description</Label>
                  <Textarea
                    id="folder-description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Enter folder description..."
                    rows={3}
                  />
                </div>

                {/* File Upload Options */}
                <div className="space-y-4">
                  <div>
                    <Label>Upload Files</Label>
                    <div className="mt-2 space-y-2">
                      {/* Multiple Files Upload */}
                      <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                        <input
                          ref={folderInputRef}
                          type="file"
                          multiple
                          {...({ webkitdirectory: "", directory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
                          onChange={(e) => handleFolderUpload(e.target.files)}
                          className="hidden"
                        />
                        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground mb-2">
                          Browse and select a folder (multiple files)
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => folderInputRef.current?.click()}
                        >
                          <Folder className="w-4 h-4 mr-2" />
                          Browse Folder
                        </Button>
                      </div>

                      {/* Multiple Files Selection */}
                      <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          onChange={(e) => handleFolderUpload(e.target.files)}
                          accept="image/*,application/pdf,application/zip"
                          className="hidden"
                        />
                        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground mb-2">
                          Or select multiple files
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <File className="w-4 h-4 mr-2" />
                          Select Files
                        </Button>
                      </div>

                      {/* ZIP Upload */}
                      <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                        <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground mb-2">
                          Or upload a ZIP archive
                        </p>
                        <input
                          type="file"
                          accept=".zip,application/zip"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleZipUpload(file);
                          }}
                          className="hidden"
                          id="zip-upload"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => document.getElementById('zip-upload')?.click()}
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          Upload ZIP
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Uploaded Files List */}
                  {uploadFiles.length > 0 && (
                    <div className="border rounded-lg p-4 space-y-2 max-h-60 overflow-y-auto">
                      <div className="flex justify-between items-center mb-2">
                        <Label>Selected Files ({uploadFiles.length})</Label>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearUploadFiles}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="h-4 w-4 mr-1" />
                          Clear All
                        </Button>
                      </div>
                      {uploadFiles.map((uploadFile, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-muted rounded-lg"
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            {uploadFile.preview ? (
                              <img
                                src={uploadFile.preview}
                                alt={uploadFile.file.name}
                                className="h-8 w-8 object-cover rounded"
                              />
                            ) : (
                              getFileIcon(uploadFile.file.type)
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{uploadFile.file.name}</p>
                              <p className="text-xs text-muted-foreground truncate">
                                {(uploadFile.file.size / 1024 / 1024).toFixed(2)} MB
                                {uploadFile.relativePath !== uploadFile.file.name && ` • ${uploadFile.relativePath}`}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeUploadFile(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Upload Progress */}
                  {isUploading && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Uploading...</span>
                        <span>{Math.round(uploadProgress)}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setUploadFolderDialogOpen(false);
                      clearUploadFiles();
                      setFormData(prev => ({
                        ...prev,
                        name: "",
                        description: "",
                      }));
                    }}
                    disabled={isUploading}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleUploadFolder}
                    disabled={isUploading || uploadFiles.length === 0 || !formData.name.trim()}
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload {uploadFiles.length} File(s)
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Entry
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Entry</DialogTitle>
                <DialogDescription>
                  Create a new folder or upload a single file to the AI Map repository.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="entryType">Entry Type *</Label>
                  <Select
                    value={formData.entryType}
                    onValueChange={(value: "folder" | "file") =>
                      setFormData(prev => ({ ...prev, entryType: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="folder">Folder</SelectItem>
                      <SelectItem value="file">File</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter name..."
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Enter description..."
                    rows={3}
                  />
                </div>

                {formData.entryType === "file" && (
                  <>
                    <div>
                      <Label htmlFor="file">Upload File *</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="file"
                          type="file"
                          onChange={(e) => setFormData(prev => ({ 
                            ...prev, 
                            selectedFile: e.target.files?.[0] || null 
                          }))}
                          accept="image/*,application/pdf"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="latitude">
                          <MapPin className="h-4 w-4 inline mr-1" />
                          Latitude (Optional)
                        </Label>
                        <Input
                          id="latitude"
                          type="number"
                          step="any"
                          value={formData.latitude}
                          onChange={(e) => setFormData(prev => ({ ...prev, latitude: e.target.value }))}
                          placeholder="e.g., 15.3173"
                        />
                      </div>
                      <div>
                        <Label htmlFor="longitude">
                          <MapPin className="h-4 w-4 inline mr-1" />
                          Longitude (Optional)
                        </Label>
                        <Input
                          id="longitude"
                          type="number"
                          step="any"
                          value={formData.longitude}
                          onChange={(e) => setFormData(prev => ({ ...prev, longitude: e.target.value }))}
                          placeholder="e.g., 76.7139"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateEntry}>
                    Create
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Breadcrumb Navigation */}
      {currentPath.length > 0 && (
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-sm">
              <button
                onClick={() => setCurrentPath([])}
                className="hover:text-primary font-medium"
              >
                Root
              </button>
              {currentPath.map((folderName, index) => (
                <div key={index} className="flex items-center gap-2">
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  <button
                    onClick={() => handleNavigateToFolder(index)}
                    className="hover:text-primary font-medium"
                  >
                    {folderName}
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search entries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Folders */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Folder className="h-5 w-5" />
              Folders
            </CardTitle>
            <CardDescription>{folders.length} folder(s)</CardDescription>
          </CardHeader>
          <CardContent>
            {folders.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No folders found
              </p>
            ) : (
              <div className="space-y-2">
                {folders.map((folder) => (
                  <div
                    key={folder._id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent cursor-pointer group"
                  >
                    <button
                      onClick={() => handleFolderClick(folder)}
                      className="flex items-center gap-2 flex-1 text-left"
                    >
                      <Folder className="h-5 w-5 text-yellow-500" />
                      <span className="font-medium">{folder.name}</span>
                    </button>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(folder)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteDialog(folder)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Files */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <File className="h-5 w-5" />
              Files
            </CardTitle>
            <CardDescription>{files.length} file(s)</CardDescription>
          </CardHeader>
          <CardContent>
            {files.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No files found
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {files.map((file) => (
                  <div
                    key={file._id}
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow group"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        {getFileIcon(file.mimeType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{file.name}</h4>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {file.description || "No description"}
                        </p>
                        {file.location && (
                          <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            <span>
                              {file.location.coordinates[1].toFixed(4)}, {file.location.coordinates[0].toFixed(4)}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(file)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDeleteDialog(file)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Entry</DialogTitle>
            <DialogDescription>
              Update the entry information.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
              />
            </div>
            {selectedEntry?.location && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-latitude">
                    <MapPin className="h-4 w-4 inline mr-1" />
                    Latitude
                  </Label>
                  <Input
                    id="edit-latitude"
                    type="number"
                    step="any"
                    value={formData.latitude}
                    onChange={(e) => setFormData(prev => ({ ...prev, latitude: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-longitude">
                    <MapPin className="h-4 w-4 inline mr-1" />
                    Longitude
                  </Label>
                  <Input
                    id="edit-longitude"
                    type="number"
                    step="any"
                    value={formData.longitude}
                    onChange={(e) => setFormData(prev => ({ ...prev, longitude: e.target.value }))}
                  />
                </div>
              </div>
            )}
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleEditEntry}>
                Update
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedEntry?.name}"? This action cannot be undone.
              {selectedEntry?.entryType === "folder" && " All contents will be deleted."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteEntry} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
