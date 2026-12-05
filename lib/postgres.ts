export const POSTGRES_UNIQUE_VIOLATION = "23505";

export function postgresErrorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

export function isUniqueViolation(error: unknown) {
  return postgresErrorCode(error) === POSTGRES_UNIQUE_VIOLATION;
}
