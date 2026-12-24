import { NextResponse } from "next/server";

type JsonResult = { ok: true; data: unknown } | { ok: false; response: NextResponse };
const errorResponse = (error: string, status: number): JsonResult => ({
  ok: false,
  response: NextResponse.json({ error }, { status }),
});

/** Validate content type and bound actual streamed bytes, even without Content-Length. */
export async function readBoundedJson(request: Request, maxBytes = 64 * 1024): Promise<JsonResult> {
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (contentType !== "application/json") return errorResponse("Content-Type must be application/json.", 415);
  const declared = request.headers.get("content-length");
  if (declared !== null && Number.isFinite(Number(declared)) && Number(declared) > maxBytes) {
    return errorResponse("Request body exceeds the size limit.", 413);
  }
  const reader = request.body?.getReader();
  if (!reader) return errorResponse("Invalid JSON body.", 400);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const chunks: string[] = [];
  let byteCount = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      byteCount += value.byteLength;
      if (byteCount > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return errorResponse("Request body exceeds the size limit.", 413);
      }
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return { ok: true, data: JSON.parse(chunks.join("")) as unknown };
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  } finally {
    reader.releaseLock();
  }
}

type EventCategory = "db" | "auth" | "storage" | "integration";
/**
 * Never pass customer records, identifiers, request data, URL, tokens,
 * provider error messages/details or stacks into operational logs.
 * Every call site provides a fixed compile-time event label.
 */
export function logOperationFailure(category: EventCategory, operation: string, status?: number) {
  const label = /^[a-z][a-z0-9_.-]{1,80}$/.test(operation) ? operation : "unknown";
  console.warn(JSON.stringify({
    level: "warn",
    category,
    operation: label,
    outcome: "failed",
    ...(status !== undefined && Number.isInteger(status) && status >= 400 && status <= 599 ? { status } : {}),
  }));
}

export function operationFailure(
  category: EventCategory,
  operation: string,
  message = "Could not complete the request.",
  status = 503,
) {
  logOperationFailure(category, operation, status);
  return NextResponse.json({ error: message }, { status });
}
