import { NextRequest, NextResponse } from "next/server";
import { getKeywords, createKeyword } from "@/lib/db";

export async function GET() {
  try {
    const keywords = await getKeywords();
    return NextResponse.json({ keywords });
  } catch (error) {
    console.error("[api/keywords] GET 에러:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { keyword, category } = body;

    if (!keyword || !category) {
      return NextResponse.json(
        { error: "keyword와 category는 필수입니다" },
        { status: 400 }
      );
    }

    const created = await createKeyword(keyword, category);
    return NextResponse.json({ keyword: created }, { status: 201 });
  } catch (error) {
    console.error("[api/keywords] POST 에러:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
