import { NextRequest, NextResponse } from "next/server";
import { updateKeyword, deleteKeyword } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const keyword = await updateKeyword(Number(id), body);
    return NextResponse.json({ keyword });
  } catch (error) {
    console.error("[api/keywords] PATCH 에러:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await deleteKeyword(Number(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[api/keywords] DELETE 에러:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
