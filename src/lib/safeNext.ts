/** Only same-site paths are allowed as a post-sign-in destination (no "//host" or absolute URLs). */
export function safeNext(value: unknown, fallback = "/cuenta"): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : fallback;
}
