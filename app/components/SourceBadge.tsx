"use client";

export function SourceBadge({ source }: { source: "naver" | "yna" }) {
  if (source === "naver") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
        네이버
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
      연합
    </span>
  );
}
