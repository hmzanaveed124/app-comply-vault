/**
 * Prisma `Json` columns sometimes hold a JSON *string* (double-encoded) when
 * seeds bind `JSON.stringify(obj)::jsonb` through drivers that JSON-encode
 * string parameters. Normalize to a parsed object before use.
 */

export function parseStoredJson<T = unknown>(value: unknown): T | null {
  if (value == null) return null;

  let current: unknown = value;
  // Unwrap a small number of string layers without looping forever.
  for (let i = 0; i < 3 && typeof current === "string"; i += 1) {
    const trimmed = current.trim();
    if (!trimmed) return null;
    try {
      current = JSON.parse(trimmed) as unknown;
    } catch {
      return null;
    }
  }

  if (current == null || typeof current !== "object") return null;
  return current as T;
}
