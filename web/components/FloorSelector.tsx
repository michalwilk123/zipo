"use client";

import type { Floor } from "@/lib/data";

interface FloorSelectorProps {
  floors: Floor[];
  selectedLevel: number;
  onSelectLevel: (level: number) => void;
}

export default function FloorSelector({
  floors,
  selectedLevel,
  onSelectLevel,
}: FloorSelectorProps) {
  if (floors.length <= 1) {
    return null;
  }

  return (
    <div className="bg-white border border-slate-200 shadow-lg">
      <div className="px-3 py-2 border-b border-slate-100 bg-slate-50">
        <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
          Piętro
        </span>
      </div>
      <div className="flex flex-col">
        {floors
          .slice()
          .sort((a, b) => b.level - a.level)
          .map((floor) => (
            <button
              key={floor.level}
              onClick={() => onSelectLevel(floor.level)}
              className={`px-4 py-2 text-sm font-medium transition-colors text-left border-l-2 ${
                selectedLevel === floor.level
                  ? "bg-blue-50 text-blue-700 border-l-blue-600"
                  : "text-slate-600 hover:bg-slate-50 border-l-transparent"
              }`}
            >
              {floor.level === 0 ? "Parter" : `Piętro ${floor.level}`}
            </button>
          ))}
      </div>
    </div>
  );
}
