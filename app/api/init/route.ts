import { NextResponse } from "next/server";
import { initDB, createKeyword, getKeywords } from "@/lib/db";

const SEED_KEYWORDS = [
  { keyword: "AI 반도체", category: "ai" },
  { keyword: "생성형AI", category: "ai" },
  { keyword: "LLM", category: "ai" },
  { keyword: "네이버AI", category: "ai" },
  { keyword: "카카오AI", category: "ai" },
  { keyword: "스타트업 투자", category: "startup" },
  { keyword: "유니콘", category: "startup" },
  { keyword: "시리즈A", category: "startup" },
  { keyword: "SKT", category: "telecom" },
  { keyword: "KT", category: "telecom" },
  { keyword: "LGU+", category: "telecom" },
  { keyword: "5G", category: "telecom" },
  { keyword: "넥슨", category: "game" },
  { keyword: "크래프톤", category: "game" },
  { keyword: "엔씨소프트", category: "game" },
  { keyword: "과기정통부", category: "ict" },
  { keyword: "ETRI", category: "ict" },
  { keyword: "KAIST", category: "ict" },
];

export async function POST() {
  try {
    await initDB();

    const existing = await getKeywords();
    if (existing.length === 0) {
      for (const kw of SEED_KEYWORDS) {
        try {
          await createKeyword(kw.keyword, kw.category);
        } catch {
          // 중복 키워드 무시
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "DB 초기화 완료",
      seedKeywords: existing.length === 0 ? SEED_KEYWORDS.length : 0,
    });
  } catch (error) {
    console.error("[api/init] 에러:", error);
    return NextResponse.json(
      { error: "DB 초기화 실패" },
      { status: 500 }
    );
  }
}
