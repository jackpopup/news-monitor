"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Keyword } from "@/lib/db";

const MOCK_KEYWORDS: Keyword[] = [
  { id: 1, keyword: "AI 반도체", category: "ai", is_active: true, created_at: "" },
  { id: 2, keyword: "생성형AI", category: "ai", is_active: true, created_at: "" },
  { id: 3, keyword: "LLM", category: "ai", is_active: true, created_at: "" },
  { id: 4, keyword: "네이버AI", category: "ai", is_active: true, created_at: "" },
  { id: 5, keyword: "카카오AI", category: "ai", is_active: true, created_at: "" },
  { id: 6, keyword: "스타트업 투자", category: "startup", is_active: true, created_at: "" },
  { id: 7, keyword: "유니콘", category: "startup", is_active: true, created_at: "" },
  { id: 8, keyword: "SKT", category: "telecom", is_active: true, created_at: "" },
  { id: 9, keyword: "KT", category: "telecom", is_active: true, created_at: "" },
  { id: 10, keyword: "넥슨", category: "game", is_active: true, created_at: "" },
  { id: 11, keyword: "크래프톤", category: "game", is_active: false, created_at: "" },
  { id: 12, keyword: "과기정통부", category: "ict", is_active: true, created_at: "" },
];

const CATEGORIES = [
  { value: "ai", label: "AI" },
  { value: "startup", label: "스타트업" },
  { value: "telecom", label: "통신" },
  { value: "game", label: "게임" },
  { value: "ict", label: "ICT" },
];

export default function KeywordsPage() {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [newKeyword, setNewKeyword] = useState("");
  const [newCategory, setNewCategory] = useState("ai");
  const [loading, setLoading] = useState(true);

  async function fetchKeywords() {
    try {
      const res = await fetch("/api/keywords");
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      setKeywords(data.keywords ?? []);
    } catch {
      setKeywords(MOCK_KEYWORDS);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchKeywords();
  }, []);

  async function handleAdd() {
    if (!newKeyword.trim()) return;
    try {
      await fetch("/api/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: newKeyword.trim(), category: newCategory }),
      });
      setNewKeyword("");
      fetchKeywords();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleToggle(id: number, currentActive: boolean) {
    try {
      await fetch(`/api/keywords/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !currentActive }),
      });
      fetchKeywords();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("이 키워드를 삭제하시겠습니까?")) return;
    try {
      await fetch(`/api/keywords/${id}`, { method: "DELETE" });
      fetchKeywords();
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">키워드 관리</h1>
          <Link
            href="/"
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            ← 대시보드
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* 키워드 추가 */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              placeholder="키워드 입력"
              className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              onClick={handleAdd}
              className="px-4 py-2 bg-gray-900 text-white rounded text-sm hover:bg-gray-800"
            >
              추가
            </button>
          </div>
        </div>

        {/* 키워드 목록 */}
        <div className="bg-white rounded-lg shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-gray-500">로딩 중...</div>
          ) : keywords.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              등록된 키워드가 없습니다
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">키워드</th>
                  <th className="px-4 py-3 font-medium">분야</th>
                  <th className="px-4 py-3 font-medium">상태</th>
                  <th className="px-4 py-3 font-medium">작업</th>
                </tr>
              </thead>
              <tbody>
                {keywords.map((kw) => (
                  <tr key={kw.id} className="border-b border-gray-100">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {kw.keyword}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {CATEGORIES.find((c) => c.value === kw.category)?.label ??
                        kw.category}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggle(kw.id, kw.is_active)}
                        className={`text-xs px-2 py-1 rounded ${
                          kw.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {kw.is_active ? "ON" : "OFF"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDelete(kw.id)}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
