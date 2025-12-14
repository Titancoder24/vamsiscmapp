import React, { useState } from "react";
import { Upload, Eye, Edit2, RotateCw, List, Trash2, Filter } from "lucide-react";

interface AnswerRow {
  id: string;
  subject: string;
  topic: string;
  totalChunks: number;
  date: string;
}

const tableData: AnswerRow[] = [
  { id: "#ANS12024", subject: "GS1", topic: "Indian Economy", totalChunks: 12, date: "Aug 07, 2025" },
  { id: "#ANS22024", subject: "GS1", topic: "Indian Economy", totalChunks: 12, date: "Aug 07, 2025" },
  { id: "#ANS32024", subject: "GS1", topic: "Indian Economy", totalChunks: 12, date: "Aug 07, 2025" },
];

export default function ModelAnswerUpload() {
  const [uploadType, setUploadType] = useState("Text");
  const [chunkPreview, setChunkPreview] = useState(false);

  return (
    <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Form */}
      <div className="bg-white shadow rounded-2xl p-5 space-y-4">
        <h2 className="font-semibold text-lg">Upload New Model Answer</h2>

        {/* Subject */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">Subject</label>
          <select className="w-full border rounded-lg p-2 text-gray-700">
            <option>Select Subject</option>
            <option>GS1</option>
            <option>GS2</option>
            <option>Essay</option>
            <option>GS3</option>
          </select>
        </div>

        {/* Topic */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">Topic</label>
          <input type="text" placeholder="Enter topic" className="w-full border rounded-lg p-2 text-gray-700" />
        </div>

        {/* Source */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">Source</label>
          <select className="w-full border rounded-lg p-2 text-gray-700">
            <option>Select Source</option>
            <option>Source 1</option>
            <option>Source 2</option>
          </select>
        </div>

        {/* Upload Type */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">Upload Type</label>
          <div className="flex gap-4">
            {["Text", "PDF", "Image"].map((type) => (
              <label key={type} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="uploadType"
                  value={type}
                  checked={uploadType === type}
                  onChange={() => setUploadType(type)}
                />
                {type}
              </label>
            ))}
          </div>
        </div>

        {/* Upload Box */}
        <div className="border-2 border-dashed rounded-lg p-6 text-center text-gray-500 cursor-pointer">
          <Upload className="mx-auto w-6 h-6 mb-2" />
          Drag & Drop or Click to Upload
        </div>

        {/* Estimated Chunks */}
        <div className="text-sm text-gray-600 flex justify-between">
          <span>Estimated Chunks:</span>
          <span className="font-medium">12</span>
        </div>

        {/* Upload Button */}
        <button className="w-full bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700">
          Upload & Chunk Answer
        </button>
      </div>

      {/* Right Table Section */}
      <div className="lg:col-span-2 bg-white shadow rounded-2xl p-5 space-y-4">
        {/* Search & Filters */}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <input
            type="text"
            placeholder="Search by topic..."
            className="border rounded-lg p-2 w-64 text-gray-700"
          />
          <div className="flex gap-2">
            <select className="border rounded-lg p-2 text-gray-700">
              <option>All Subjects</option>
            </select>
            <select className="border rounded-lg p-2 text-gray-700">
              <option>All Sources</option>
            </select>
            <button className="text-gray-500 text-sm hover:underline">Clear Filters</button>
          </div>
        </div>

        {/* Chunk Preview Toggle */}
        <div className="flex justify-between items-center mt-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={chunkPreview}
              onChange={() => setChunkPreview(!chunkPreview)}
            />
            Show chunk preview
          </label>
          <button className="flex items-center gap-1 text-sm text-gray-600">
            <Filter className="w-4 h-4" /> Batch Actions
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse mt-3">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="p-2">ANSWER ID</th>
                <th className="p-2">SUBJECT</th>
                <th className="p-2">TOPIC</th>
                <th className="p-2">TOTAL CHUNKS</th>
                <th className="p-2">UPLOADED ON</th>
                <th className="p-2">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, index) => (
                <tr key={index} className="border-b hover:bg-gray-50">
                  <td className="p-2">{row.id}</td>
                  <td className="p-2">{row.subject}</td>
                  <td className="p-2">{row.topic}</td>
                  <td className="p-2">{row.totalChunks}</td>
                  <td className="p-2">{row.date}</td>
                  <td className="p-2 flex gap-2">
                    <Eye className="w-4 h-4 text-gray-500 cursor-pointer" />
                    <Edit2 className="w-4 h-4 text-gray-500 cursor-pointer" />
                    <RotateCw className="w-4 h-4 text-gray-500 cursor-pointer" />
                    <List className="w-4 h-4 text-gray-500 cursor-pointer" />
                    <Trash2 className="w-4 h-4 text-red-500 cursor-pointer" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex justify-between items-center text-sm mt-3">
          <div>
            Show{" "}
            <select className="border rounded p-1 text-gray-700">
              <option>10</option>
              <option>20</option>
            </select>{" "}
            entries
          </div>
          <div className="flex gap-2 items-center">
            <button className="px-2 py-1 border rounded">Previous</button>
            <button className="px-3 py-1 bg-blue-600 text-white rounded">1</button>
            <button className="px-2 py-1 border rounded">2</button>
            <button className="px-2 py-1 border rounded">3</button>
            <button className="px-2 py-1 border rounded">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
