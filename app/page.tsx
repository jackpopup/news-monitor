"use client";

import { useState } from "react";
import Link from "next/link";
import { StatsPanel } from "./components/StatsPanel";
import { ArticleList } from "./components/ArticleList";
import { FilterSidebar } from "./components/FilterSidebar";

export default function Dashboard() {
  const [filters, setFilters] = useState({ source: "", category: "" });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">
            기사 모니터링
          </h1>
          <Link
            href="/keywords"
            className="text-sm px-3 py-1.5 rounded bg-gray-900 text-white hover:bg-gray-800"
          >
            키워드 관리
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <StatsPanel />

        <div className="flex gap-6">
          <aside className="w-40 flex-shrink-0">
            <FilterSidebar filters={filters} onFilterChange={setFilters} />
          </aside>
          <div className="flex-1">
            <ArticleList
              source={filters.source || undefined}
              keyword={filters.category || undefined}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
