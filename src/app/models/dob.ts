// Date-of-birth helpers for the dd/mm/yyyy fields on the account forms.

// Returns the date only when the text is a complete, real calendar date (e.g. 31/02/2000 is rejected).
export function parseDob(value: unknown): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value ?? '').trim());
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
  return d;
}

// Whole years between the date of birth and today; null when the date is missing or incomplete.
export function ageFromDob(value: unknown): number | null {
  const d = parseDob(value);
  if (!d) return null;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const monthDiff = today.getMonth() - d.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d.getDate())) age--;
  return age;
}

// Error text when the date of birth is later than today; null when it is fine or not yet complete.
export function dobFutureError(value: unknown): string | null {
  const d = parseDob(value);
  if (!d) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d.getTime() > today.getTime() ? 'Date of Birth cannot be a future date.' : null;
}
