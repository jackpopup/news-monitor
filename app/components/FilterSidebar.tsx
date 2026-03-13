"use client";

const SOURCES = [
  { value: "", label: "전체" },
  { value: "naver", label: "네이버" },
  { value: "yna", label: "연합뉴스" },
];

const CATEGORIES = [
  { value: "ai", label: "AI" },
  { value: "startup", label: "스타트업" },
  { value: "telecom", label: "통신" },
  { value: "game", label: "게임" },
  { value: "ict", label: "ICT" },
];

interface Filters {
  source: string;
  category: string;
}

export function FilterSidebar({
  filters,
  onFilterChange,
}: {
  filters: Filters;
  onFilterChange: (filters: Filters) => void;
}) {
  return (
    <div className="w-full">
      <div className="mb-6">
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">
          출처
        </h3>
        <div className="space-y-1">
          {SOURCES.map((s) => (
            <button
              key={s.value}
              onClick={() => onFilterChange({ ...filters, source: s.value })}
              className={`block w-full text-left px-3 py-1.5 rounded text-sm ${
                filters.source === s.value
                  ? "bg-gray-900 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">
          분야
        </h3>
        <div className="space-y-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() =>
                onFilterChange({
                  ...filters,
                  category: filters.category === c.value ? "" : c.value,
                })
              }
              className={`block w-full text-left px-3 py-1.5 rounded text-sm ${
                filters.category === c.value
                  ? "bg-gray-900 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
