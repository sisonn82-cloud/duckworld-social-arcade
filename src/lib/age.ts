/** Minimum age to create a Duck account, in full years. */
export const MIN_AGE = 5;
export const MAX_AGE = 120;

/** Full years between a birth date (YYYY-MM-DD) and `today`. NaN for an invalid date. */
export function ageInYears(birthDate: string, today: Date): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) return Number.NaN;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const birth = new Date(year, month - 1, day);
  if (birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) {
    return Number.NaN;
  }
  let age = today.getFullYear() - year;
  const hadBirthday =
    today.getMonth() > month - 1 || (today.getMonth() === month - 1 && today.getDate() >= day);
  if (!hadBirthday) age -= 1;
  return age;
}

export type AgeCheck = "ok" | "too_young" | "invalid";

export function checkAge(birthDate: string, today: Date): AgeCheck {
  const age = ageInYears(birthDate, today);
  if (Number.isNaN(age) || age < 0 || age > MAX_AGE) return "invalid";
  return age >= MIN_AGE ? "ok" : "too_young";
}

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
