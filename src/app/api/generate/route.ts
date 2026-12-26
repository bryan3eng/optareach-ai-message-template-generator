import { NextRequest, NextResponse } from "next/server";
import { toPublicError } from "@/lib/api-errors";
import { generateMessageTemplate, TemplateInput } from "@/lib/optareach";

export const runtime = "nodejs";
const allowedFields = new Set(["platform", "campaignId", "objective", "tone", "contextNotes"]);

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { category: "request", message: "Request body must be valid JSON." } }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: { category: "validation", message: "Request body must be an object." } }, { status: 400 });
  }
  const values = body as Record<string, unknown>;
  if (Object.keys(values).some((key) => !allowedFields.has(key))) {
    return NextResponse.json({ error: { category: "validation", message: "Request contains unsupported fields." } }, { status: 400 });
  }
  const platform = typeof values.platform === "string" ? values.platform.trim() : "";
  const campaignId = typeof values.campaignId === "string" ? values.campaignId.trim() : "";
  if (!platform || !campaignId) {
    return NextResponse.json({ error: { category: "validation", message: "Platform and campaign ID are required." } }, { status: 400 });
  }

  const input: TemplateInput = {};
  for (const field of ["objective", "tone", "contextNotes"] as const) {
    const value = values[field];
    if (value !== undefined && typeof value !== "string") {
      return NextResponse.json({ error: { category: "validation", message: `${field} must be text.` } }, { status: 400 });
    }
    if (typeof value === "string" && value.trim()) input[field] = value.trim();
  }

  const apiKey = process.env.OPTAREACH_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: { category: "configuration", message: "Server configuration is incomplete: OPTAREACH_API_KEY is not set." } }, { status: 503 });
  }

  try {
    // This forwards only documented generation inputs. It does not send or mutate a campaign.
    const result = await generateMessageTemplate(platform, campaignId, input, { apiKey });
    return NextResponse.json(result);
  } catch (error) {
    const publicError = toPublicError(error);
    return NextResponse.json({ error: publicError }, { status: publicError.status });
  }
}
