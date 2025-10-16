import { platformStore, realtimeEmitter, type PlatformEvent } from "@/lib/data-store";

const encoder = new TextEncoder();

function formatEvent(event: PlatformEvent) {
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

export function GET(request: Request) {
  let cleanup: (() => void) | undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const initialEvent: PlatformEvent = {
        type: "snapshot",
        payload: platformStore.getSnapshot(),
        reason: "initial-load",
      };

      controller.enqueue(formatEvent(initialEvent));

      const listener = (event: PlatformEvent) => {
        controller.enqueue(formatEvent(event));
      };

      const pingInterval = setInterval(() => {
        controller.enqueue(encoder.encode(`event: ping\ndata: {}\n\n`));
      }, 20000);

      realtimeEmitter.on("event", listener);

      cleanup = () => {
        clearInterval(pingInterval);
        realtimeEmitter.off("event", listener);
        controller.close();
      };

      request.signal.addEventListener("abort", () => cleanup?.(), {
        once: true,
      });
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
