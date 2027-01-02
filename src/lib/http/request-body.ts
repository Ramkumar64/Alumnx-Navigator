export type RequestBodySizeResult = "invalid_content_length" | "too_large" | null;

/** Validate both the declared and actual UTF-8 body size. Content-Length is optional
 * and must never be trusted as the only size check (chunked requests can omit it). */
export function validateRequestBodySize(
  contentLengthHeader: string | null,
  rawBody: string,
  maximumBytes: number,
): RequestBodySizeResult {
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0) {
    throw new Error("Maximum request body size must be a non-negative safe integer.");
  }

  if (contentLengthHeader !== null) {
    const declared = Number(contentLengthHeader);
    if (!Number.isSafeInteger(declared) || declared < 0) return "invalid_content_length";
    if (declared > maximumBytes) return "too_large";
  }

  return new TextEncoder().encode(rawBody).byteLength > maximumBytes ? "too_large" : null;
}
