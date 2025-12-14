import React, { useState } from "react";

const TestCreation: React.FC = () => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [duration, setDuration] = useState(0);

  return (
    <div className="min-h-screen bg-white text-gray-800">
      {/* Top Filter Bar */}
      <div className="flex items-center gap-3 border-b px-4 py-3 bg-gray-50">
        <input
          type="text"
          placeholder="Search tests by title..."
          className="flex-1 border rounded-md px-3 py-2 text-sm"
        />
        <select className="border rounded-md px-3 py-2 text-sm">
          <option>Subject</option>
        </select>
        <select className="border rounded-md px-3 py-2 text-sm">
          <option>Topic</option>
        </select>
        <select className="border rounded-md px-3 py-2 text-sm">
          <option>Difficulty</option>
        </select>
        <select className="border rounded-md px-3 py-2 text-sm">
          <option>Status</option>
        </select>
        <select className="border rounded-md px-3 py-2 text-sm">
          <option>Date Range</option>
        </select>
      </div>

      {/* Tabs */}
      <div className="border-b flex px-4">
        {["Details", "Questions", "Settings & Publish"].map((tab) => (
          <button
            key={tab}
            className={`px-4 py-2 text-sm font-medium ${
              tab === "Details"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-600"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Form Section */}
      <div className="p-6 space-y-5">
        {/* Test Title */}
        <input
          type="text"
          placeholder="Test Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border rounded-md px-3 py-2 text-sm"
        />

        {/* Description */}
        <textarea
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full border rounded-md px-3 py-2 text-sm h-24"
        />

        {/* Subject, Difficulty, Topic, Questions, Duration */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm mb-1 font-medium">Subject</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full border rounded-md px-3 py-2 text-sm"
            >
              <option value="">Select Subject</option>
              <option value="GS1">GS1</option>
              <option value="GS2">GS2</option>
              <option value="GS3">GS3</option>
            </select>
          </div>

          <div>
            <label className="block text-sm mb-1 font-medium">Difficulty</label>
            <div className="flex gap-4 items-center mt-2">
              {["Easy", "Medium", "Hard"].map((level) => (
                <label key={level} className="flex items-center gap-1 text-sm">
                  <input
                    type="radio"
                    name="difficulty"
                    checked={difficulty === level}
                    onChange={() => setDifficulty(level)}
                  />
                  {level}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1 font-medium">Topic</label>
            <input
              type="text"
              placeholder="Enter topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full border rounded-md px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1 font-medium">
                Total Questions
              </label>
              <input
                type="number"
                value={totalQuestions}
                onChange={(e) => setTotalQuestions(Number(e.target.value))}
                className="w-full border rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm mb-1 font-medium">
                Duration (minutes)
              </label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full border rounded-md px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info + Actions */}
      <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
        <div className="flex items-center gap-6 text-sm">
          <span className="text-green-600">✔ 15 Questions</span>
          <span className="text-blue-600">📊 Coverage: 85%</span>
          <span className="text-yellow-600">⚠ 2 Questions need review</span>
        </div>
        <div className="flex gap-3">
          <button className="border border-gray-300 px-4 py-2 rounded-md text-sm">
            Save Draft
          </button>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm">
            Publish Test
          </button>
        </div>
      </div>
    </div>
  );
};

export default TestCreation;
