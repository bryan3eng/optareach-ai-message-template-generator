import { NextRequest, NextResponse } from "next/server";
import { toPublicError } from "@/lib/api-errors";
import { listCampaigns } from "@/lib/optareach";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const platform = request.nextUrl.searchParams.get("platform")?.trim();
  if (!platform) {
    return NextResponse.json({ error: { category: "request", message: "A platform path value is required." } }, { status: 400 });
  }
  const apiKey = process.env.OPTAREACH_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: { category: "configuration", message: "Server configuration is incomplete: OPTAREACH_API_KEY is not set." } }, { status: 503 });
  }

  try {
    // Credential-bearing API calls stay in this server route; only the result is returned to the browser.
    const result = await listCampaigns(platform, { apiKey });
    return NextResponse.json(result);
  } catch (error) {
    const publicError = toPublicError(error);
    return NextResponse.json({ error: publicError }, { status: publicError.status });
  }
}
