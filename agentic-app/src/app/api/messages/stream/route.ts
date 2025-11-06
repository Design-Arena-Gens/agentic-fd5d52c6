import { NextRequest } from "next/server";
import { getHistoryPayload, subscribe, unsubscribe } from "@/lib/chatStore";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        controller.enqueue(encoder.encode(payload));
      };

      const subscriberId = subscribe(sendEvent);
      let closed = false;

      const heartbeatInterval = setInterval(() => {
        if (closed) return;
        controller.enqueue(encoder.encode(": heartbeat\n\n"));
      }, 25000);

      const close = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeatInterval);
        unsubscribe(subscriberId);
        try {
          controller.close();
        } catch {
          // no-op if already closed
        }
      };

      request.signal.addEventListener("abort", close);

      sendEvent("history", getHistoryPayload());

      return () => {
        close();
      };
    },
    cancel() {
      // handled via abort signal already
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
