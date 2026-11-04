import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const service = "sunny-portfolio";
const noStore = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const expectedToken = process.env.HEALTH_CHECK_TOKEN;
  if (!expectedToken) {
    return NextResponse.json(
      { status: "unavailable" },
      { status: 503, headers: noStore },
    );
  }

  const authorization = request.headers.get("authorization");
  const providedToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  const provided = Buffer.from(providedToken);
  const expected = Buffer.from(expectedToken);

  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: noStore },
    );
  }

  try {
    await Promise.all([
      db.document.findFirst({ select: { id: true } }),
      db.user.findFirst({ select: { id: true } }),
    ]);
    return NextResponse.json(
      { status: "ok", service },
      { status: 200, headers: noStore },
    );
  } catch {
    return NextResponse.json(
      { status: "unavailable", service },
      { status: 503, headers: noStore },
    );
  }
}
