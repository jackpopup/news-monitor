import { NextRequest, NextResponse } from "next/server";
import { getArticles } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const filters = {
    source: searchParams.get("source") ?? undefined,
    keyword: searchParams.get("keyword") ?? undefined,
    date: searchParams.get("date") ?? undefined,
    page: Number(searchParams.get("page") ?? 1),
    limit: Number(searchParams.get("limit") ?? 20),
  };

  try {
    const result = await getArticles(filters);
    return NextResponse.json({
      articles: result.articles,
      total: result.total,
      page: filters.page,
    });
  } catch (error) {
    console.error("[api/articles] 에러:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
