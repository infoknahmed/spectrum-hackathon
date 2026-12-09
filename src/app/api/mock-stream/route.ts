import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const MOCK_RUN_PATH = path.join(process.cwd(), "docs", "mocks", "sample_run.jsonl");

interface JsonlEvent {
  type: string;
  data: unknown;
}

// Parse the JSONL file into events
function parseJsonlEvents(filePath: string): JsonlEvent[] {
  const content = fs.readFileSync(filePath, "utf-8");
  const events: JsonlEvent[] = [];

  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed);
      events.push({
        type: parsed.type || "unknown",
        data: parsed,
      });
    } catch {
      // Skip malformed lines
    }
  }

  return events;
}

// Sort by seq to maintain order
function sortEventsBySeq(
  events: JsonlEvent[]
): JsonlEvent[] {
  return events.sort(
    (a, b) => {
      const aSeq = (a.data as { seq?: number }).seq;
      const bSeq = (b.data as { seq?: number }).seq;
      return (aSeq ?? 0) - (bSeq ?? 0);
    }
  );
}

export async function GET() {
  const events = sortEventsBySeq(parseJsonlEvents(MOCK_RUN_PATH));

  // Build SSE text with 500ms delay between events
  const encodeEvent = (type: string, data: unknown): string => {
    return `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  };

  // We'll stream by introducing a delay via the Response body
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  // Fire events with 500ms delay
  let index = 0;
  const intervalId = setInterval(async () => {
    if (index >= events.length) {
      clearInterval(intervalId);
      writer.close();
      return;
    }
    const event = events[index];
    const text = encodeEvent(event.type, event.data);
    const encoder = new TextEncoder();
    await writer.ready;
    writer.write(encoder.encode(text));
    index++;
  }, 500);

  // Handle cleanup on client disconnect
  const signal = new AbortController();
  const response = new NextResponse(
    new ReadableStream({
      start(controller) {
        // When the stream is canceled (client disconnect), stop the interval
        const check = setInterval(() => {
          if (signal.signal.aborted) {
            clearInterval(check);
            clearInterval(intervalId);
            writer.close().catch(() => {});
            controller.close();
          }
        }, 100);

        // Cleanup on abort
        signal.signal.addEventListener("abort", () => {
          clearInterval(check);
          clearInterval(intervalId);
          writer.close().catch(() => {});
          controller.close();
        });
      },
    }),
    {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "X-Accel-Buffering": "no",
      },
    }
  );

  // Cancel the interval when the response is done
  response.headers.forEach(() => {}, "x-cancel");

  return response;
}