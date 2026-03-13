import { NextResponse } from "next/server";
import { insertArticle } from "@/lib/db";
import { crawlTechScience, filterByTimeRange } from "@/lib/yna";
import { sendBatchToMe } from "@/lib/kakao";
import { isAlertTime } from "@/lib/schedule";
import { extractFromUrl } from "@/lib/article-extractor";
import type { Article } from "@/lib/db";

export async function GET(request: Request) {
  // Cron 인증
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const allArticles = await crawlTechScience();
    const recentArticles = filterByTimeRange(allArticles, 1); // 1시간 내 기사

    let collected = 0;
    let notified = 0;
    const shouldAlert = isAlertTime();
    const newArticles: Article[] = [];

    for (const item of recentArticles) {
      // 기사 본문 추출 (newspaper 기반)
      const extracted = await extractFromUrl(item.url);

      const article = await insertArticle({
        title: extracted?.title || item.title,
        url: item.url,
        source: "yna",
        keyword: null,
        publisher: "연합뉴스",
        published_at: extracted?.publishDate || item.publishedAt,
        summary: extracted?.summary ?? null,
        authors: extracted?.authors?.join(", ") ?? null,
        top_image: extracted?.topImage ?? null,
        extracted_keywords: extracted?.keywords?.join(", ") ?? null,
        quality_score: extracted?.qualityScore ?? null,
      });

      if (article) {
        collected++;
        newArticles.push(article);
      }
    }

    // 평일 08~22시에만 카카오톡 묶음 알림
    if (shouldAlert && newArticles.length > 0) {
      const sent = await sendBatchToMe(newArticles);
      if (sent) notified = newArticles.length;
    }

    console.log(
      `[cron/yna] crawled=${allArticles.length}, recent=${recentArticles.length}, collected=${collected}, notified=${notified}`
    );

    return NextResponse.json({ collected, notified });
  } catch (error) {
    console.error("[cron/yna] 에러:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
