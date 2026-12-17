import { AppError } from './AppError';

/** Read a required non-empty text field. */
export function requireString(value: unknown, fieldName: string, maxLength: number): string {
  if (typeof value !== 'string') {
    throw new AppError(400, `${fieldName} is required.`);
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    throw new AppError(400, `${fieldName} is required.`);
  }

  if (trimmed.length > maxLength) {
    throw new AppError(400, `${fieldName} must be at most ${maxLength} characters.`);
  }

  return trimmed;
}

/**
 * Read an optional text field for profile updates.
 * - undefined: field was not sent, keep the current value.
 * - null or empty text: clear the field.
 * - text: return the trimmed value.
 */
export function optionalNullableString(
  value: unknown,
  fieldName: string,
  maxLength: number
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new AppError(400, `${fieldName} must be a text value.`);
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return null;
  }

  if (trimmed.length > maxLength) {
    throw new AppError(400, `${fieldName} must be at most ${maxLength} characters.`);
  }

  return trimmed;
}

/** Check that a value looks like an email address. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** Convert a route parameter into a positive integer ID. */
export function parseId(value: string, fieldName = 'id'): number {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new AppError(400, `Invalid ${fieldName}.`);
  }

  const numberValue = Number(value);

  if (!Number.isSafeInteger(numberValue)) {
    throw new AppError(400, `Invalid ${fieldName}.`);
  }

  return numberValue;
}

/** Convert a query-string number into an integer inside a range. */
export function parseIntInRange(value: unknown, fallback: number, min: number, max: number): number {
  if (value === undefined || value === '') {
    return fallback;
  }

  const numberValue = Number(value);

  if (!Number.isInteger(numberValue) || numberValue < min) {
    return fallback;
  }

  return Math.min(numberValue, max);
}
