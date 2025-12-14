import React, { useState } from "react";

const SettingsPage: React.FC = () => {
  const [retryAttempts, setRetryAttempts] = useState<number>(3);
  const [maxTime, setMaxTime] = useState<number>(30000);
  const [sampleAnswer, setSampleAnswer] = useState<string>("");
  const [saved, setSaved] = useState<boolean>(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleReset = () => {
    setRetryAttempts(3);
    setMaxTime(30000);
    setSampleAnswer("");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center py-10 px-4">
      <div className="w-full max-w-3xl">
        {/* Retry & Timeout Settings */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 text-gray-800">
            <span className="text-blue-500">⟳</span> Retry & Timeout Settings
          </h2>

          {/* Retry Attempts */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Evaluation Retry Attempts
            </label>
            <input
              type="number"
              value={retryAttempts}
              onChange={(e) => setRetryAttempts(Number(e.target.value))}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              Number of retry attempts on timeout or failure
            </p>
          </div>

          {/* Max Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Evaluation Time per Submission
            </label>
            <input
              type="number"
              value={maxTime}
              onChange={(e) => setMaxTime(Number(e.target.value))}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              Maximum time in milliseconds for each evaluation
            </p>
          </div>
        </div>

        {/* Test Configuration */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 text-gray-800">
            <span className="text-blue-500">▶</span> Test Configuration
          </h2>
          <textarea
            placeholder="Enter sample answer text here..."
            value={sampleAnswer}
            onChange={(e) => setSampleAnswer(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none mb-4 h-28 resize-none"
          />
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm shadow">
            Run Test Evaluation
          </button>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            onClick={handleReset}
            className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-100"
          >
            Reset to Default
          </button>
          <button
            onClick={handleSave}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm shadow"
          >
            Save Settings
          </button>
        </div>

        {/* Success Banner */}
        {saved && (
          <div className="mt-6 flex items-center gap-2 rounded-lg border border-green-300 bg-green-50 p-3 text-green-700 text-sm">
            ✅ Your changes have been successfully saved
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
