export function requireText(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} is required.`);
  }
  return value.trim();
}

export function requireNonNegativeNumber(value: unknown, label: string): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${label} must be 0 or greater.`);
  }
  return num;
}

export function requirePositiveNumber(value: unknown, label: string): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error(`${label} must be greater than 0.`);
  }
  return num;
}

export function requirePositiveInt(value: unknown, label: string): number {
  const num = requirePositiveNumber(value, label);
  if (!Number.isInteger(num)) {
    throw new Error(`${label} must be a whole number.`);
  }
  return num;
}

export function requireEmail(value: unknown, label = "Email"): string {
  const str = requireText(value, label).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) {
    throw new Error(`${label} format is invalid.`);
  }
  return str;
}

export function assertEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  label: string
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new Error(`${label} must be one of: ${allowed.join(", ")}.`);
  }
  return value as T;
}
