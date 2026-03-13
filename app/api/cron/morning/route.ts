import { NextResponse } from "next/server";
import { getUnnotifiedArticles, markAsNotified } from "@/lib/db";
import { sendMorningReport } from "@/lib/kakao";
import { getMorningReportStartTime } from "@/lib/schedule";

export async function GET(request: Request) {
  // Cron 인증
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const since = getMorningReportStartTime();
    const articles = await getUnnotifiedArticles(since);

    if (articles.length === 0) {
      console.log("[cron/morning] 미발송 기사 없음");
      return NextResponse.json({ naverCount: 0, ynaCount: 0 });
    }

    // 소스별 그룹핑
    const naver = articles.filter((a) => a.source === "naver");
    const yna = articles.filter((a) => a.source === "yna");

    // KST 날짜 문자열
    const kstNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
    const month = String(kstNow.getUTCMonth() + 1).padStart(2, "0");
    const day = String(kstNow.getUTCDate()).padStart(2, "0");
    const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
    const weekday = weekdays[kstNow.getUTCDay()];
    const dateStr = `${month}/${day} (${weekday})`;

    const sent = await sendMorningReport(dateStr, { naver, yna });

    if (sent) {
      const allIds = articles.map((a) => a.id);
      await markAsNotified(allIds);
    }

    console.log(
      `[cron/morning] naver=${naver.length}, yna=${yna.length}, sent=${sent}`
    );

    return NextResponse.json({
      naverCount: naver.length,
      ynaCount: yna.length,
    });
  } catch (error) {
    console.error("[cron/morning] 에러:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
