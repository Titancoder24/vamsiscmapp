import { AnswerEvaluation, AnswerEvaluationApi } from "@/api/answerEvaluation.api";
import { type Subject } from "@/api/subject.api";
import { SubjectSelector } from "@/components/SubjectSelector";
import { useToast } from "@/hooks/use-toast";
import { Copy, Eye, FileText, RefreshCw, Star, Target, UploadCloud, X } from "lucide-react";
import { useEffect, useState } from "react";

type StatusFilter = "" | "Processing" | "Completed" | "Failed";
type SubjectFilter = "" | "GS1" | "GS2" | "GS3" | "GS4" | "Essay" | "CSAT";
type AnswerTypeFilter = "" | "Text" | "File";

export default function StudentAnswerEvaluation() {
  const { toast } = useToast();
  const [rows, setRows] = useState<AnswerEvaluation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [subject, setSubject] = useState<SubjectFilter>("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [answerType, setAnswerType] = useState<AnswerTypeFilter>("");
  const [search, setSearch] = useState("");
  const [minScore, setMinScore] = useState<string>("");
  const [maxScore, setMaxScore] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Pagination (server-side)
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  // Details modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<AnswerEvaluation | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Evaluation modal state
  const [evaluateModalOpen, setEvaluateModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"typeAnswer" | "uploadFile">("typeAnswer");
  const [evaluationSubject, setEvaluationSubject] = useState<Subject | null>(null);
  const [evaluationLanguage, setEvaluationLanguage] = useState<"English" | "Hindi">("English");
  const [questionMarks, setQuestionMarks] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<"hard" | "easy">("hard");
  const [question, setQuestion] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [topic, setTopic] = useState("");

  const fetchAdmin = async () => {
    setLoading(true);
    setError(null);
    try {
      // Convert date strings to ISO format if provided
      const startDateISO = startDate ? new Date(startDate).toISOString() : undefined;
      const endDateISO = endDate ? new Date(endDate + "T23:59:59").toISOString() : undefined;

      const { evaluations, total: t, page: p, limit: l } = await AnswerEvaluationApi.adminGetAllEvaluations({
        subject: subject || undefined,
        status: status || undefined,
        answerType: answerType || undefined,
        q: search.trim() || undefined,
        minScore: minScore !== "" ? Number(minScore) : undefined,
        maxScore: maxScore !== "" ? Number(maxScore) : undefined,
        startDate: startDateISO,
        endDate: endDateISO,
        page,
        limit,
        sortBy: "createdAt",
        sortOrder: "desc",
        evaluatedByModel: "Student",
      });
      setRows(evaluations || []);
      setTotal(t || 0);
      // ensure page/limit from server if returned
    } catch (e: any) {
      setError(e?.message || "Failed to load evaluations");
    } finally {
      setLoading(false);
    }
  };

  // Initial + on dependency change
  useEffect(() => {
    fetchAdmin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, status, answerType, search, minScore, maxScore, startDate, endDate, page, limit]);

  const openDetails = async (row: AnswerEvaluation) => {
    setDetailOpen(true);
    setSelected(null);
    setDetailLoading(true);
    try {
      const fresh = row.evaluationId ? await AnswerEvaluationApi.adminGetEvaluationById(row.evaluationId) : row;
      setSelected(fresh || row);
    } catch {
      setSelected(row);
    } finally {
      setDetailLoading(false);
    }
  };

  const copyId = async (id?: string) => {
    if (!id) return;
    try {
      await navigator.clipboard.writeText(id);
      toast({
        title: "Copied!",
        description: "Evaluation ID copied to clipboard",
        variant: "default",
        duration: 3000,
      });
    } catch {
      toast({
        title: "Failed to copy",
        description: "Could not copy evaluation ID to clipboard",
        variant: "destructive",
        duration: 3000,
      });
    }
  };


  const clearFilters = () => {
    setSubject("");
    setStatus("");
    setAnswerType("");
    setSearch("");
    setMinScore("");
    setMaxScore("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const marksOptions = [10, 15, 20, 25, 30, 40, 50, 60, 100, 125, 150, 200, 250];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const selectedFile = e.target.files[0];
      const maxSize = 30 * 1024 * 1024; // 30MB
      if (selectedFile.size > maxSize) {
        toast({
          title: "File too large",
          description: "File size must be less than 30MB",
          variant: "destructive",
        });
        setFile(null);
        return;
      }
      setFile(selectedFile);
    }
  };

  const resetEvaluationForm = () => {
    setActiveTab("typeAnswer");
    setEvaluationSubject(null);
    setEvaluationLanguage("English");
    setQuestionMarks(null);
    setDifficulty("hard");
    setQuestion("");
    setAnswerText("");
    setFile(null);
    setTopic("");
  };

  const handleEvaluate = async () => {
    if (!evaluationSubject) {
      toast({
        title: "Subject required",
        description: "Please select a subject",
        variant: "destructive",
      });
      return;
    }

    if (activeTab === "typeAnswer" && !answerText.trim()) {
      toast({
        title: "Answer required",
        description: "Please enter an answer",
        variant: "destructive",
      });
      return;
    }

    if (activeTab === "uploadFile" && !file) {
      toast({
        title: "File required",
        description: "Please upload a file",
        variant: "destructive",
      });
      return;
    }

    setEvaluating(true);
    try {
      if (activeTab === "typeAnswer") {
        await AnswerEvaluationApi.evaluateTextAnswer({
          question: question || undefined,
          subject: evaluationSubject.code as "GS1" | "GS2" | "GS3" | "GS4" | "Essay" | "CSAT",
          topic: topic || "General",
          answerText: answerText,
        });
      } else if (activeTab === "uploadFile" && file) {
        await AnswerEvaluationApi.evaluateFileAnswer(file, {
          question: question || undefined,
          subject: evaluationSubject.code as "GS1" | "GS2" | "GS3" | "GS4" | "Essay" | "CSAT",
          topic: topic || undefined,
        });
      }

      toast({
        title: "Success",
        description: "Answer evaluation started successfully",
        variant: "default",
      });

      setEvaluateModalOpen(false);
      resetEvaluationForm();
      await fetchAdmin();
    } catch (e: any) {
      toast({
        title: "Evaluation failed",
        description: e?.message || "Failed to evaluate answer",
        variant: "destructive",
      });
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-lg font-semibold">Student Answer Evaluation</h2>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <select className="border rounded-lg p-2 text-gray-700" value={subject} onChange={(e) => { setSubject(e.target.value as SubjectFilter); setPage(1); }}>
          <option value="">All Subjects</option>
          <option value="GS1">GS1</option>
          <option value="GS2">GS2</option>
          <option value="GS3">GS3</option>
          <option value="GS4">GS4</option>
          <option value="Essay">Essay</option>
          <option value="CSAT">CSAT</option>
        </select>

        <select className="border rounded-lg p-2 text-gray-700" value={status} onChange={(e) => { setStatus(e.target.value as StatusFilter); setPage(1); }}>
          <option value="">All Status</option>
          <option value="Processing">Processing</option>
          <option value="Completed">Completed</option>
          <option value="Failed">Failed</option>
        </select>

        {/* <select className="border rounded-lg p-2 text-gray-700" value={answerType} onChange={(e) => { setAnswerType(e.target.value as AnswerTypeFilter); setPage(1); }}>
          <option value="">All Types</option>
          <option value="Text">Text</option>
          <option value="File">File</option>
        </select> */}

        <input 
          type="number" 
          placeholder="Min Score" 
          className="border rounded-lg p-2 w-24" 
          value={minScore} 
          onChange={(e) => { setMinScore(e.target.value); setPage(1); }} 
        />
        <input 
          type="number" 
          placeholder="Max Score" 
          className="border rounded-lg p-2 w-24" 
          value={maxScore} 
          onChange={(e) => { setMaxScore(e.target.value); setPage(1); }} 
        />
        <input 
          type="date" 
          className="border rounded-lg p-2 text-gray-700" 
          value={startDate} 
          onChange={(e) => { setStartDate(e.target.value); setPage(1); }} 
        />
        <input 
          type="date" 
          className="border rounded-lg p-2 text-gray-700" 
          value={endDate} 
          onChange={(e) => { setEndDate(e.target.value); setPage(1); }} 
        />
        <input 
          type="text" 
          placeholder="Search question/topic/student..." 
          className="border rounded-lg p-2 text-gray-700 flex-1" 
          value={search} 
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} 
        />

        <button className="border px-4 py-2 rounded-lg text-gray-600" onClick={clearFilters}>Clear</button>
      </div>

      {/* Actions */}
      <div className="flex gap-3 mt-3">
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
          onClick={() => {
            const csv = [
              ["evaluationId", "studentName", "studentEmail", "subject", "topic", "overallScore", "status", "answerType", "createdAt", "question"].join(","),
              ...rows.map((e) =>
                [
                  e.evaluationId,
                  (e.evaluatedBy?.fullName || ""),
                  (e.evaluatedBy?.email || ""),
                  e.subject,
                  e.topic,
                  e.overallScore,
                  e.status,
                  e.answerType,
                  e.createdAt ? new Date(e.createdAt).toISOString() : "",
                  `"${(e.question || "").replace(/"/g, '""')}"`,
                ].join(",")
              ),
            ].join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "answer-evaluations.csv";
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Download Report
        </button>
        <button
          className="bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-purple-700"
          onClick={() => setEvaluateModalOpen(true)}
        >
          <FileText className="w-4 h-4" />
          Evaluate Answer
        </button>
      </div>

      {/* Table */}
      <div className="bg-white shadow rounded-2xl p-4">
        {loading ? (
          <div className="p-4 text-sm text-gray-500">Loading evaluations...</div>
        ) : error ? (
          <div className="p-4 text-sm text-red-600">{error}</div>
        ) : rows.length === 0 ? (
          <div className="p-4 text-sm text-gray-500">No evaluations found.</div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                {/* <th className="p-2">Evaluation ID</th> */}
                <th className="p-2">Student Name</th>
                <th className="p-2">Email</th>
                <th className="p-2">Subject</th>
                <th className="p-2">Topic</th>
                {/* <th className="p-2">Question</th> */}
                <th className="p-2">AI Score</th>
                <th className="p-2">Status</th>
                {/* <th className="p-2">Type</th> */}
                <th className="p-2">Created At</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.evaluationId} className="border-b hover:bg-gray-50">
                  {/* <td className="p-2 text-blue-600 cursor-pointer" onClick={() => openDetails(e)} title="View details">
                    {e.evaluationId}
                  </td> */}
                  <td className="p-2">{e.evaluatedBy?.fullName || "-"}</td>
                  <td className="p-2">{e.evaluatedBy?.email || "-"}</td>
                  <td className="p-2">{e.subject}</td>
                  <td className="p-2">{e.topic}</td>
                  {/* <td className="p-2 truncate max-w-[220px]" title={e.question}>{e.question}</td> */}
                  <td className="p-2">{typeof e.overallScore === "number" ? `${e.overallScore}/${e.overallScoreMax ?? 10}` : "-"}</td>
                  <td className="p-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      e.status === "Completed" ? "bg-green-100 text-green-600"
                      : e.status === "Failed" ? "bg-red-100 text-red-600"
                      : "bg-blue-100 text-blue-600"
                    }`}>
                      {e.status}
                    </span>
                  </td>
                  {/* <td className="p-2">{e.answerType}</td> */}
                  <td className="p-2">{e.createdAt ? new Date(e.createdAt).toLocaleString() : "-"}</td>
                  <td className="p-2 flex gap-2 items-center">
                    <Eye className="w-4 h-4 text-gray-500 cursor-pointer hover:text-blue-600" onClick={() => openDetails(e)} />
                    <Copy className="w-4 h-4 text-gray-500 cursor-pointer hover:text-blue-600" onClick={() => copyId(e.evaluationId)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        <div className="flex justify-between items-center mt-3 text-sm">
          <div className="flex items-center gap-2">
            <span>Rows:</span>
            <select className="border rounded p-1" value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>
              {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <span>Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total}</span>
          </div>
          <div className="flex gap-2">
            <button className="px-2 py-1 border rounded disabled:opacity-50" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
            <button className="px-2 py-1 border rounded disabled:opacity-50" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>
          </div>
        </div>
      </div>

      {/* Details Modal (same as before, with populated evaluatedBy shown) */}
      {detailOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-4xl p-6 relative">
            <button className="absolute right-4 top-4" onClick={() => setDetailOpen(false)}>
              <X className="w-5 h-5 text-gray-500" />
            </button>
            {detailLoading || !selected ? (
              <div className="p-4 text-sm text-gray-500">Loading details...</div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-3">
                  <div>
                    <div className="text-xs text-gray-500">Evaluation ID</div>
                    <div className="font-medium">{selected.evaluationId}</div>
                  </div>
                  <div className="text-sm text-gray-600">
                    <div>Student: {selected.evaluatedBy?.fullName || "-"}</div>
                    <div>Email: {selected.evaluatedBy?.email || "-"}</div>
                    <div>Subject: {selected.subject}</div>
                    <div>Topic: {selected.topic}</div>
                    <div>Type: {selected.answerType}</div>
                    <div>Status: {selected.status}</div>
                    <div>Score: {typeof selected.overallScore === "number" ? `${selected.overallScore}/${selected.overallScoreMax ?? 10}` : "-"}</div>
                    <div>Created: {selected.createdAt ? new Date(selected.createdAt).toLocaleString() : "-"}</div>
                  </div>
                  <div className="space-x-2 pt-2">
                    {selected.answerFile && (
                      <button className="px-3 py-2 rounded border flex items-center gap-2 hover:bg-gray-50" onClick={() => window.open(selected.answerFile as string, '_blank')}>
                        <FileText className="w-4 h-4" /> View File
                      </button>
                    )}
                    <button className="px-3 py-2 rounded border hover:bg-gray-50" onClick={() => copyId(selected.evaluationId)}>Copy ID</button>
                  </div>
                </div>

                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm font-semibold mb-1">Question</div>
                    <div className="text-sm text-gray-700">{selected.question}</div>
                  </div>

                  {selected.answerType === "Text" && selected.answerText && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm font-semibold mb-1">Submitted Answer</div>
                      <div className="text-sm text-gray-700 whitespace-pre-wrap">{selected.answerText}</div>
                    </div>
                  )}

                  {selected.answerType === "File" && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm font-semibold mb-1">File Processing</div>
                      <div className="text-xs text-gray-600">
                        {selected.fileProcessing?.originalFileName} • {selected.fileProcessing?.fileSize ? `${Math.round((selected.fileProcessing.fileSize / (1024 * 1024)) * 10) / 10} MB` : "-"} • {selected.fileProcessing?.processingStatus}
                      </div>
                      {selected.fileProcessing?.extractedText && (
                        <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap max-h-48 overflow-auto">
                          {selected.fileProcessing.extractedText}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm font-semibold mb-2">Detailed Breakdown</div>
                      <div className="space-y-2 text-sm text-gray-700">
                        {Object.entries(selected.detailedAnalysis || {}).map(([k, v]) => (
                          <div key={k} className="flex items-center justify-between">
                            <span>{(v as any)?.label}</span>
                            <span>{(v as any)?.score}/{(v as any)?.max}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm font-semibold mb-2">Feedback</div>
                      <div className="text-sm text-gray-700">
                        <div><span className="font-medium">Strengths:</span> {(selected.feedback?.strengths || []).join(", ") || "-"}</div>
                        <div><span className="font-medium">Improvements:</span> {(selected.feedback?.improvements || []).join(", ") || "-"}</div>
                      </div>
                    </div>
                  </div>

                  {Array.isArray(selected.aiSuggestions) && selected.aiSuggestions.length > 0 && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm font-semibold mb-2">AI Suggestions</div>
                      <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                        {selected.aiSuggestions.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {selected.modelAnswer && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="text-sm font-semibold mb-2">Model Answer</div>
                      <div className="text-sm text-gray-700">{selected.modelAnswer}</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      {evaluateModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto relative">
            <button
              className="absolute right-4 top-4 z-10 p-2 hover:bg-gray-100 rounded-full"
              onClick={() => {
                setEvaluateModalOpen(false);
                resetEvaluationForm();
              }}
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>

            <div className="p-6">
              <h2 className="text-2xl font-bold mb-6">Evaluate Answer</h2>

              {/* Tabs */}
              <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
                <button
                  onClick={() => setActiveTab("typeAnswer")}
                  className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    activeTab === "typeAnswer"
                      ? "bg-purple-500 text-white"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  <FileText size={18} /> Type Answer
                </button>
                <button
                  onClick={() => setActiveTab("uploadFile")}
                  className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    activeTab === "uploadFile"
                      ? "bg-purple-500 text-white"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  <UploadCloud size={18} /> Upload File
                </button>
              </div>

              {/* Form Fields */}
              <div className="space-y-6">
                {/* Subject & Language */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <SubjectSelector
                      onSubjectSelect={(subject) => {
                        setEvaluationSubject(subject);
                      }}
                      selectedSubject={evaluationSubject}
                      placeholder="Select subject"
                      showError={!evaluationSubject}
                      required={true}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Language *
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setEvaluationLanguage("English")}
                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          evaluationLanguage === "English"
                            ? "bg-purple-600 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        English
                      </button>
                      <button
                        onClick={() => setEvaluationLanguage("Hindi")}
                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          evaluationLanguage === "Hindi"
                            ? "bg-purple-600 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        Hindi
                      </button>
                    </div>
                  </div>
                </div>

                {/* Topic */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Topic
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Enter topic (optional)"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Question Marks */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Star size={20} className="text-yellow-400" />
                    <h3 className="text-lg font-semibold">Question Marks</h3>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => setQuestionMarks(null)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        questionMarks === null
                          ? "bg-gray-600 text-white border-2 border-gray-500"
                          : "bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200"
                      }`}
                    >
                      Not specified
                    </button>
                    {marksOptions.map((marks) => (
                      <button
                        key={marks}
                        onClick={() => setQuestionMarks(marks)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          questionMarks === marks
                            ? "bg-gray-600 text-white border-2 border-gray-500"
                            : "bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200"
                        }`}
                      >
                        {marks} marks
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Target size={20} className="text-green-400" />
                    <h3 className="text-lg font-semibold">Difficulty</h3>
                  </div>
                  <div className="flex gap-4">
                    <button
                      onClick={() => setDifficulty("hard")}
                      className={`flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-colors ${
                        difficulty === "hard"
                          ? "bg-red-500 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      <Target size={18} />
                      Hard
                    </button>
                    <button
                      onClick={() => setDifficulty("easy")}
                      className={`flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-colors ${
                        difficulty === "easy"
                          ? "bg-green-500 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      <Star size={18} />
                      Easy
                    </button>
                  </div>
                </div>

                {/* Question (Optional) */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <FileText size={20} className="text-purple-400" />
                    <h3 className="text-lg font-semibold">Question (Optional)</h3>
                  </div>
                  <textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Enter the question..."
                    className="w-full h-24 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  />
                </div>

                {/* Answer Content */}
                {activeTab === "typeAnswer" ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Answer *
                    </label>
                    <textarea
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      placeholder="Enter your answer..."
                      className="w-full min-h-[200px] px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Upload File *
                    </label>
                    <label className="relative block border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer bg-gray-50 hover:border-purple-500 transition-colors">
                      <UploadCloud className="mx-auto mb-3 w-10 h-10 text-gray-400" />
                      <p className="text-gray-700 font-medium">Drag and drop your file here</p>
                      <p className="text-gray-500 text-sm mt-1">Supported: PDF, DOCX, JPG, PNG (Max 30MB)</p>
                      <span className="mt-2 inline-block px-4 py-2 bg-purple-600 text-white rounded-lg text-sm">
                        Select File
                      </span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={handleFileChange}
                        accept=".docx,.pdf,.jpg,.png"
                      />
                      {file && (
                        <div className="flex items-center justify-between p-2 mt-4 bg-gray-200 rounded-lg">
                          <span className="text-sm truncate">{file.name}</span>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              setFile(null);
                            }}
                            className="text-gray-600 hover:text-gray-900"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      )}
                    </label>
                  </div>
                )}

                {/* Submit Button */}
                <div className="flex justify-end gap-4 pt-4 border-t">
                  <button
                    className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                    onClick={() => {
                      setEvaluateModalOpen(false);
                      resetEvaluationForm();
                    }}
                    disabled={evaluating}
                  >
                    Cancel
                  </button>
                  <button
                    className="px-6 py-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white rounded-lg font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    onClick={handleEvaluate}
                    disabled={evaluating}
                  >
                    {evaluating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Evaluating...
                      </>
                    ) : (
                      "Evaluate Answer"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}