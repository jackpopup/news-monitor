"use client";

import { SourceBadge } from "./SourceBadge";
import type { Article } from "@/lib/db";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}

function QualityDot({ score }: { score: number | null }) {
  if (score === null) return null;
  const color =
    score >= 70 ? "bg-green-400" : score >= 40 ? "bg-yellow-400" : "bg-red-400";
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full ${color}`}
      title={`품질 ${score}점`}
    />
  );
}

export function ArticleCard({ article }: { article: Article }) {
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block border-b border-gray-100 py-3 px-4 hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-start gap-3">
        {/* 썸네일 */}
        {article.top_image && (
          <img
            src={article.top_image}
            alt=""
            className="w-16 h-16 rounded object-cover flex-shrink-0 bg-gray-100"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <SourceBadge source={article.source} />
            <QualityDot score={article.quality_score} />
          </div>
          <p className="text-sm font-medium text-gray-900 line-clamp-2">
            {article.title}
          </p>
          {/* 요약 */}
          {article.summary && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
              {article.summary}
            </p>
          )}
          <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
            {article.publisher && <span>{article.publisher}</span>}
            {article.authors && <span>{article.authors}</span>}
            {article.keyword && <span>#{article.keyword}</span>}
            <span>{timeAgo(article.collected_at)}</span>
          </div>
        </div>
      </div>
    </a>
  );
}
