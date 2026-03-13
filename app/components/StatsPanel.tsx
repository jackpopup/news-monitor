"use client";

import { useEffect, useState } from "react";
import type { ArticleStats } from "@/lib/db";

const MOCK_STATS: ArticleStats = {
  today: 42,
  bySource: { naver: 28, yna: 14 },
  byCategory: { ai: 15, startup: 8, telecom: 7, game: 6, ict: 6 },
};

export function StatsPanel() {
  const [stats, setStats] = useState<ArticleStats | null>(null);

  useEffect(() => {
    fetch("/api/articles/stats")
      .then((res) => {
        if (!res.ok) throw new Error("API error");
        return res.json();
      })
      .then(setStats)
      .catch(() => setStats(MOCK_STATS));
  }, []);

  if (!stats) {
    return (
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-lg p-4 shadow-sm animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-16 mb-2" />
            <div className="h-8 bg-gray-200 rounded w-12" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-4 mb-6">
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <p className="text-xs text-gray-500">오늘 수집</p>
        <p className="text-2xl font-bold text-gray-900">{stats.today}건</p>
      </div>
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <p className="text-xs text-gray-500">네이버</p>
        <p className="text-2xl font-bold text-green-600">
          {stats.bySource.naver}건
        </p>
      </div>
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <p className="text-xs text-gray-500">연합뉴스</p>
        <p className="text-2xl font-bold text-blue-600">
          {stats.bySource.yna}건
        </p>
      </div>
    </div>
  );
}
