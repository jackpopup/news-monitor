"use client";

import { useEffect, useState, useCallback } from "react";
import { ArticleCard } from "./ArticleCard";
import type { Article } from "@/lib/db";

const MOCK_ARTICLES: Article[] = [
  {
    id: 1,
    title: "AI 반도체 투자 역대 최고... 삼성·SK 경쟁 치열",
    url: "https://example.com/1",
    source: "naver",
    keyword: "AI 반도체",
    publisher: "조선일보",
    published_at: new Date(Date.now() - 30 * 60000).toISOString(),
    collected_at: new Date(Date.now() - 28 * 60000).toISOString(),
    notified: true,
    notified_at: new Date(Date.now() - 27 * 60000).toISOString(),
    summary: "삼성전자와 SK하이닉스가 AI 반도체 시장 선점을 위해 역대 최대 규모 투자를 단행한다. 양사 합산 투자액은 100조원을 넘어설 전망이다.",
    authors: "김철수 기자",
    top_image: "https://placehold.co/400x300/e2e8f0/64748b?text=AI+Chip",
    extracted_keywords: "AI반도체, 삼성전자, SK하이닉스, 투자, HBM",
    quality_score: 85,
  },
  {
    id: 2,
    title: "SKT 6G 시험 성공... 2028년 상용화 목표",
    url: "https://example.com/2",
    source: "yna",
    keyword: null,
    publisher: "연합뉴스",
    published_at: new Date(Date.now() - 45 * 60000).toISOString(),
    collected_at: new Date(Date.now() - 40 * 60000).toISOString(),
    notified: true,
    notified_at: new Date(Date.now() - 39 * 60000).toISOString(),
    summary: "SK텔레콤이 6G 핵심 기술 시험에 성공하며 2028년 세계 최초 상용화를 목표로 속도를 내고 있다.",
    authors: "박영희 기자",
    top_image: "https://placehold.co/400x300/dbeafe/3b82f6?text=6G",
    extracted_keywords: "SKT, 6G, 상용화, 통신, 테라헤르츠",
    quality_score: 78,
  },
  {
    id: 3,
    title: "크래프톤 신작 공개... 글로벌 시장 겨냥",
    url: "https://example.com/3",
    source: "naver",
    keyword: "크래프톤",
    publisher: "한국경제",
    published_at: new Date(Date.now() - 72 * 60000).toISOString(),
    collected_at: new Date(Date.now() - 70 * 60000).toISOString(),
    notified: true,
    notified_at: null,
    summary: "크래프톤이 배틀그라운드 후속작을 공개하며 글로벌 시장 공략을 본격화한다.",
    authors: null,
    top_image: "https://placehold.co/400x300/fef3c7/d97706?text=Game",
    extracted_keywords: "크래프톤, 배틀그라운드, 신작, 글로벌",
    quality_score: 62,
  },
  {
    id: 4,
    title: "생성형AI 시장 100조원 전망... LLM 경쟁 격화",
    url: "https://example.com/4",
    source: "naver",
    keyword: "생성형AI",
    publisher: "매일경제",
    published_at: new Date(Date.now() - 90 * 60000).toISOString(),
    collected_at: new Date(Date.now() - 88 * 60000).toISOString(),
    notified: true,
    notified_at: null,
    summary: "글로벌 생성형AI 시장 규모가 2026년 100조원을 돌파할 전망이다. OpenAI, 구글, 앤스로픽 등 주요 기업 간 LLM 경쟁이 치열해지고 있다.",
    authors: "이민수 기자",
    top_image: null,
    extracted_keywords: "생성형AI, LLM, OpenAI, 시장규모",
    quality_score: 90,
  },
  {
    id: 5,
    title: "과기정통부, AI 예산 2조 확대 추진",
    url: "https://example.com/5",
    source: "yna",
    keyword: null,
    publisher: "연합뉴스",
    published_at: new Date(Date.now() - 120 * 60000).toISOString(),
    collected_at: new Date(Date.now() - 118 * 60000).toISOString(),
    notified: false,
    notified_at: null,
    summary: "과학기술정보통신부가 내년도 AI 관련 예산을 2조원 규모로 확대 편성할 계획이다.",
    authors: "정하나 기자",
    top_image: "https://placehold.co/400x300/dcfce7/16a34a?text=Gov",
    extracted_keywords: "과기정통부, AI, 예산, 정책",
    quality_score: 72,
  },
  {
    id: 6,
    title: "네이버, AI 검색 '큐(Cue)' 정식 출시",
    url: "https://example.com/6",
    source: "naver",
    keyword: "네이버AI",
    publisher: "전자신문",
    published_at: new Date(Date.now() - 150 * 60000).toISOString(),
    collected_at: new Date(Date.now() - 148 * 60000).toISOString(),
    notified: true,
    notified_at: null,
    summary: "네이버가 AI 기반 검색 서비스 '큐(Cue)'를 정식 출시하며 검색 시장 판도 변화를 예고했다.",
    authors: null,
    top_image: null,
    extracted_keywords: "네이버, AI검색, 큐, Cue",
    quality_score: 55,
  },
  {
    id: 7,
    title: "스타트업 투자 시리즈A 회복세... 1분기 전년比 30%↑",
    url: "https://example.com/7",
    source: "naver",
    keyword: "스타트업 투자",
    publisher: "서울경제",
    published_at: new Date(Date.now() - 180 * 60000).toISOString(),
    collected_at: new Date(Date.now() - 178 * 60000).toISOString(),
    notified: true,
    notified_at: null,
    summary: "국내 스타트업 시리즈A 투자가 회복세를 보이며 1분기 전년 대비 30% 증가했다.",
    authors: "최동욱 기자",
    top_image: "https://placehold.co/400x300/fce7f3/db2777?text=Startup",
    extracted_keywords: "스타트업, 시리즈A, 투자, VC",
    quality_score: 80,
  },
  {
    id: 8,
    title: "KT, 통신-AI 융합 신사업 발표",
    url: "https://example.com/8",
    source: "naver",
    keyword: "KT",
    publisher: "디지털데일리",
    published_at: new Date(Date.now() - 200 * 60000).toISOString(),
    collected_at: new Date(Date.now() - 198 * 60000).toISOString(),
    notified: true,
    notified_at: null,
    summary: null,
    authors: null,
    top_image: null,
    extracted_keywords: null,
    quality_score: 35,
  },
];

interface Props {
  source?: string;
  keyword?: string;
}

export function ArticleList({ source, keyword }: Props) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const limit = 20;

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (source) params.set("source", source);
    if (keyword) params.set("keyword", keyword);
    params.set("page", String(page));
    params.set("limit", String(limit));

    try {
      const res = await fetch(`/api/articles?${params}`);
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      setArticles(data.articles ?? []);
      setTotal(data.total ?? 0);
    } catch {
      // API 실패 시 목업 데이터 사용
      let filtered = MOCK_ARTICLES;
      if (source) filtered = filtered.filter((a) => a.source === source);
      setArticles(filtered);
      setTotal(filtered.length);
    } finally {
      setLoading(false);
    }
  }, [source, keyword, page]);

  useEffect(() => {
    setPage(1);
  }, [source, keyword]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const totalPages = Math.ceil(total / limit);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="border-b border-gray-100 py-3 px-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-3 bg-gray-200 rounded w-1/3" />
          </div>
        ))}
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center text-gray-500">
        수집된 기사가 없습니다
      </div>
    );
  }

  return (
    <div>
      <div className="bg-white rounded-lg shadow-sm">
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 text-sm rounded bg-white shadow-sm disabled:opacity-50"
          >
            이전
          </button>
          <span className="px-3 py-1 text-sm text-gray-600">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 text-sm rounded bg-white shadow-sm disabled:opacity-50"
          >
            다음
          </button>
        </div>
      )}
    </div>
  );
}
