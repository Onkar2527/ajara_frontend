// Format rules for the document numbers entered on the basic details form.
// Empty values are allowed here; callers check for "mandatory" separately.

export type DocKind = 'AADHAAR' | 'PAN' | 'VOTER_ID' | 'DRIVING_LICENSE' | 'PASSPORT';

// Aadhaar: 12 digits, first digit 2-9 (UIDAI rule)
// PAN: 5 letters, 4 digits, 1 letter
// Voter ID (EPIC): 3 letters, 7 digits
// Driving licence: 2 letter state code, 2 digit RTO code, then 6-11 letters or digits (total 10-15 characters)
// Passport: 1 letter (not I, O, Q, Z), 1 digit 1-9, 6 digits
export const DOC_PATTERNS: Record<DocKind, RegExp> = {
  AADHAAR: /^[2-9][0-9]{11}$/,
  PAN: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  VOTER_ID: /^[A-Z]{3}[0-9]{7}$/,
  DRIVING_LICENSE: /^[A-Z]{2}[0-9]{2}[A-Z0-9]{6,11}$/,
  PASSPORT: /^[A-HJ-NP-Y][1-9][0-9]{6}$/,
};

export const DOC_HINTS: Record<DocKind, string> = {
  AADHAAR: 'It must be 12 digits and cannot start with 0 or 1.',
  PAN: 'It must be 10 characters (e.g., ABCDE1234F).',
  VOTER_ID: 'It must be 3 letters followed by 7 digits (e.g., ABC1234567).',
  DRIVING_LICENSE: 'It must be 2 letters, 2 digits, then 6 to 11 letters or digits (e.g., MH10JK7898).',
  PASSPORT: 'It must be 1 letter (not I, O, Q or Z), then 7 digits with the first digit 1-9 (e.g., A1234567).',
};

// Aadhaar is digits only. The others are compared in upper case without spaces.
export function normalizeDocNo(kind: DocKind, value: unknown): string {
  const text = value === undefined || value === null ? '' : String(value);
  if (kind === 'AADHAAR') return text.replace(/\D/g, '');
  return text.replace(/\s+/g, '').toUpperCase();
}

export function isValidDocNo(kind: DocKind, value: unknown): boolean {
  return DOC_PATTERNS[kind].test(normalizeDocNo(kind, value));
}
