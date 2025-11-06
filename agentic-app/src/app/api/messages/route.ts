import { NextRequest, NextResponse } from "next/server";
import { addMessage, getMessages } from "@/lib/chatStore";
import { sanitizeAlias, sanitizeMessage } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export async function GET() {
  const messages = getMessages();
  return NextResponse.json({ messages });
}

export async function POST(request: NextRequest) {
  let payload: { content?: unknown; alias?: unknown };

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  const rawContent = typeof payload.content === "string" ? payload.content : "";
  const rawAlias = typeof payload.alias === "string" ? payload.alias : "";

  const content = sanitizeMessage(rawContent);
  const alias = sanitizeAlias(rawAlias) || "Anonymous";

  if (!content) {
    return NextResponse.json(
      { error: "Message must not be empty" },
      { status: 400 },
    );
  }

  const message = addMessage(alias, content);
  return NextResponse.json({ message }, { status: 201 });
}
