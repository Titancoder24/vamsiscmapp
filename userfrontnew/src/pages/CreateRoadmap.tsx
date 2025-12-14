import {
  CalendarDays,
  ChevronDown,
  ChevronLeft
} from "lucide-react";
import React, { useMemo, useState } from "react";

/** Tailwind palette used across your project
 *  bg:    #0B0A1F
 *  card:  #111132
 *  accent gradient: from-pink-500 to-purple-500
 *  subtle text: text-gray-400
 */

const SUBJECTS = [
  "Polity",
  "History",
  "Geography",
  "Economy",
  "Environment",
  "Ethics",
  "Science",
];

type Level = "Beginner" | "Intermediate" | "Strong";

const levelOrder: Level[] = ["Beginner", "Intermediate", "Strong"];

const Chip: React.FC<
  React.PropsWithChildren<{ active?: boolean; onClick?: () => void }>
> = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={[
      "px-3 py-1.5 rounded-full text-xs font-medium transition",
      active
        ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
        : "bg-[#14143a] text-gray-300 hover:bg-[#1b1b46]",
    ].join(" ")}
  >
    {children}
  </button>
);

const Toggle: React.FC<{
  checked: boolean;
  onChange: (v: boolean) => void;
}> = ({ checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={[
      "relative inline-flex h-6 w-11 items-center rounded-full transition",
      checked ? "bg-pink-500" : "bg-gray-600",
    ].join(" ")}
  >
    <span
      className={[
        "inline-block h-5 w-5 transform rounded-full bg-white transition",
        checked ? "translate-x-6" : "translate-x-1",
      ].join(" ")}
    />
  </button>
);

const Stepper: React.FC<{ total: number; current: number }> = ({
  total,
  current,
}) => (
  <div className="flex items-center gap-3">
    {Array.from({ length: total }, (_, i) => (
      <div
        key={i}
        className={[
          "h-2 flex-1 rounded-full",
          i <= current
            ? "bg-gradient-to-r from-pink-500 to-purple-500"
            : "bg-[#1c1c44]",
        ].join(" ")}
      />
    ))}
  </div>
);

/** Simple static month grid (to match the image layout) */
const MiniMonth: React.FC<{ activeDay?: number }> = ({ activeDay = 21 }) => {
  // Fake month layout just for visuals
  const days = useMemo(() => Array.from({ length: 30 }, (_, i) => i + 1), []);
  return (
    <div className="grid grid-cols-7 gap-2 text-center text-xs">
      {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
        <div key={d} className="text-gray-500">
          {d}
        </div>
      ))}
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={`pad-${i}`} />
      ))}
      {days.map((d) => (
        <div
          key={d}
          className={[
            "h-8 flex items-center justify-center rounded-md",
            d === activeDay
              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
              : "bg-[#14143a] text-gray-300",
          ].join(" ")}
        >
          {d}
        </div>
      ))}
    </div>
  );
};

const CreateRoadmap: React.FC = () => {
  // const [month, setMonth] = useState("January 2025");
  // const [date, setDate] = useState(15);
  const [month] = useState("January 2025");  // Remove setMonth
const [date] = useState(15);  // Remove setDate

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([
    "Polity",
    "History",
  ]);
  const [levels, setLevels] = useState<Record<string, Level>>({
    Polity: "Intermediate",
    History: "Beginner",
  });

  const [hours, setHours] = useState(25);
  const [includeWeekend, setIncludeWeekend] = useState(true);
  const [learningStyle, setLearningStyle] = useState<string>("");

  const toggleSubject = (s: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(s)
        ? prev.filter((x) => x !== s)
        : [...prev, s].sort((a, b) => a.localeCompare(b))
    );
    setLevels((prev) => {
      const next = { ...prev };
      if (next[s]) delete next[s];
      else next[s] = "Beginner";
      return next;
    });
  };

  const setLevel = (s: string, lvl: Level) =>
    setLevels((prev) => ({ ...prev, [s]: lvl }));

  return (
    <div className="min-h-screen bg-[#0B0A1F] text-white p-6">
      {/* Breadcrumb / Header row */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#1b1b46]">
              <CalendarDays size={14} />
            </span>
            Study Planner
            <span className="text-gray-600">/</span>
            <span>Study Planner</span>
            <span className="text-gray-600">/</span>
            <span>Create Roadmap</span>
          </div>
          <h1 className="sr-only">Create Roadmap</h1>
        </div>
      </div>

      {/* Stepper */}
      <div className="mb-8">
        <Stepper total={5} current={3} />
      </div>

      {/* Question: When are you planning... */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold">
          When are you planning to take the UPSC exam?
        </h2>
        <p className="text-sm text-gray-400">
          This helps us calculate your preparation timeline
        </p>
      </div>

      {/* Date selectors + Month grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="md:col-span-1">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="block text-xs text-gray-400 mb-1">Month</label>
              <button className="w-full bg-[#111132] px-4 py-2 rounded-lg text-left flex items-center justify-between">
                <span className="text-sm">{month}</span>
                <ChevronDown size={16} className="text-gray-400" />
              </button>
            </div>
            <div className="w-28">
              <label className="block text-xs text-gray-400 mb-1">Date</label>
              <button className="w-full bg-[#111132] px-4 py-2 rounded-lg text-left flex items-center justify-between">
                <span className="text-sm">{date}</span>
                <ChevronDown size={16} className="text-gray-400" />
              </button>
            </div>
          </div>
          <div className="mt-4">
            <MiniMonth activeDay={21} />
          </div>
        </div>

        <div className="md:col-span-2" />

      </div>

      {/* Select focus subjects */}
      <div className="mb-2 text-sm text-gray-400">Select your focus subjects</div>
      <div className="flex flex-wrap gap-2 mb-6">
        {SUBJECTS.map((s) => (
          <Chip key={s} active={selectedSubjects.includes(s)} onClick={() => toggleSubject(s)}>
            {s}
          </Chip>
        ))}
      </div>

      {/* Proficiency */}
      <div className="text-sm text-gray-400 mb-2">
        Rate your proficiency in selected subjects
      </div>
      <div className="space-y-4 mb-10">
        {selectedSubjects.map((s) => (
          <div key={s} className="flex items-center gap-4">
            <div className="w-24 text-sm text-gray-300">{s}</div>
            <div className="flex gap-2">
              {levelOrder.map((lvl) => (
                <Chip
                  key={lvl}
                  active={levels[s] === lvl}
                  onClick={() => setLevel(s, lvl)}
                >
                  {lvl}
                </Chip>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Weekly Study Hours */}
      <div className="mb-2 font-semibold">Weekly Study Hours</div>
      <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
        <span>8 hours</span>
        <span>50 hours</span>
      </div>
      <div className="bg-[#111132] rounded-xl px-4 py-5 mb-2">
        <input
          type="range"
          min={8}
          max={50}
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
          className="w-full accent-pink-500"
        />
        <div className="mt-3 flex items-center justify-center">
          <div className="px-3 py-1 rounded-full bg-[#1b1b46] text-sm">
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-semibold">
              {hours} hours
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 text-sm text-gray-300 mb-10">
        <span>Includes weekend study hours</span>
        <Toggle checked={includeWeekend} onChange={setIncludeWeekend} />
      </div>

      {/* Learning Style */}
      <div className="font-semibold mb-3">Choose Your Learning Style</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-10">
        {[
          "MCQs First → Theory Later",
          "Daily Reading → Weekly Test",
          "Balanced Plan",
          "Include Optional Subject",
        ].map((opt) => (
          <label
            key={opt}
            className="flex items-center gap-3 bg-[#111132] rounded-lg px-4 py-3 cursor-pointer"
          >
            <input
              type="radio"
              name="style"
              value={opt}
              checked={learningStyle === opt}
              onChange={(e) => setLearningStyle(e.target.value)}
              className="accent-pink-500"
            />
            <span className="text-sm text-gray-300">{opt}</span>
          </label>
        ))}
      </div>

      <textarea
        placeholder="Any specific requirements or preferences..."
        className="w-full bg-[#111132] rounded-lg px-4 py-3 text-sm text-gray-300 placeholder-gray-500 focus:outline-none mb-10"
        rows={3}
      />

      {/* Footer */}
      <div className="flex items-center justify-between">
        <button className="inline-flex items-center gap-2 text-gray-400 hover:text-white">
          <ChevronLeft size={16} />
          <span className="text-sm">Back</span>
        </button>
        <button className="px-6 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 font-medium">
          Continue
        </button>
      </div>
    </div>
  );
};

export default CreateRoadmap;
