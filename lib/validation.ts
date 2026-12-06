/** Only allow same-origin paths as post-login redirects. */
export function safeCallbackUrl(
  value: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (!trimmed) return null;
  if (trimmed.length > maxLength) return trimmed.slice(0, maxLength);
  return trimmed;
}

export function isObjectId(value: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(value);
}

export const BOARD_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_BOARD_IMAGE_BYTES = 5 * 1024 * 1024;

export function isAllowedBoardImageType(type: string): boolean {
  return (BOARD_IMAGE_TYPES as readonly string[]).includes(type);
}

export function parsePositiveInt(value: unknown, fallback: number, max: number): number {
  const num = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(num) || num < 1) return fallback;
  return Math.min(Math.floor(num), max);
}
