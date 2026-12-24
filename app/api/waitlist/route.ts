import { NextRequest, NextResponse } from "next/server";
import { MAX_BODY_BYTES, addSignup, validateSignup } from "@/lib/waitlist";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getClientId(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function jsonError(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json(
    { success: false, error: message },
    { status, headers },
  );
}

export async function POST(request: NextRequest) {
  const clientId = getClientId(request);

  if (!checkRateLimit(clientId)) {
    return jsonError(
      "You're doing that too much. Please try again in a minute.",
      429,
      { "Retry-After": "60" },
    );
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return jsonError("Could not read your request.", 400);
  }

  if (!raw.trim()) {
    return jsonError("Please enter your name and email address.", 400);
  }

  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
    return jsonError("Request is too large.", 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError("Invalid request body.", 400);
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return jsonError("Invalid request body.", 400);
  }

  const input = body as Record<string, unknown>;

  // Honeypot: silently accept and discard submissions that fill the hidden field.
  if (typeof input.website === "string" && input.website.trim() !== "") {
    return NextResponse.json(
      {
        success: true,
        duplicate: false,
        message: "You're on the list. We'll be in touch.",
      },
      { status: 200 },
    );
  }

  const validated = validateSignup({ name: input.name, email: input.email });
  if (!validated.ok) {
    return jsonError(validated.error, 400);
  }

  try {
    const result = addSignup(validated.name, validated.email);
    if (result === "duplicate") {
      return NextResponse.json(
        {
          success: true,
          duplicate: true,
          message: "You're already on the list. We'll be in touch.",
        },
        { status: 200 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        duplicate: false,
        message: "You're on the list. We'll be in touch.",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to save waitlist signup", error);
    return jsonError("Could not save your signup. Please try again.", 500);
  }
}
