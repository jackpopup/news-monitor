import { NextResponse } from "next/server";
import { getActiveKeywords, insertArticle } from "@/lib/db";
import { searchNews } from "@/lib/naver";
import { sendToMe } from "@/lib/kakao";
import { isAlertTime } from "@/lib/schedule";
import { extractFromUrl } from "@/lib/article-extractor";

export async function GET(request: Request) {
  // Cron 인증
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const keywords = await getActiveKeywords();
    let collected = 0;
    let notified = 0;
    const shouldAlert = isAlertTime();

    for (const kw of keywords) {
      const items = await searchNews(kw.keyword, 10);

      for (const item of items) {
        // 매체명 추출 (originallink 도메인에서)
        let publisher = "";
        try {
          publisher = new URL(item.originallink).hostname.replace("www.", "");
        } catch {
          publisher = "";
        }

        const articleUrl = item.originallink || item.link;

        // 기사 본문 추출 (newspaper 기반)
        const extracted = await extractFromUrl(articleUrl);

        const article = await insertArticle({
          title: extracted?.title || item.title,
          url: articleUrl,
          source: "naver",
          keyword: kw.keyword,
          publisher,
          published_at: extracted?.publishDate || new Date(item.pubDate).toISOString(),
          summary: extracted?.summary ?? null,
          authors: extracted?.authors?.join(", ") ?? null,
          top_image: extracted?.topImage ?? null,
          extracted_keywords: extracted?.keywords?.join(", ") ?? null,
          quality_score: extracted?.qualityScore ?? null,
        });

        if (article) {
          collected++;

          // 평일 08~22시에만 카카오톡 알림
          if (shouldAlert) {
            const sent = await sendToMe({
              title: article.title,
              keyword: kw.keyword,
              publisher: publisher,
              url: article.url,
            });
            if (sent) notified++;
          }
        }
      }
    }

    console.log(
      `[cron/naver] collected=${collected}, notified=${notified}, alertTime=${shouldAlert}`
    );

    return NextResponse.json({ collected, notified });
  } catch (error) {
    console.error("[cron/naver] 에러:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
