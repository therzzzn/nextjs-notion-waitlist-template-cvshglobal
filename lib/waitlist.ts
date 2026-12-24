import { getDatabase } from "@/lib/db";

export const MAX_NAME_LENGTH = 80;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_BODY_BYTES = 8192;

const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/g;

export type SignupValidationResult =
  | { ok: true; name: string; email: string }
  | { ok: false; error: string };

export function normalizeName(value: string): string {
  return value.replace(CONTROL_CHARACTERS, " ").trim().replace(/\s+/g, " ");
}

export function normalizeEmail(value: string): string {
  return value.replace(CONTROL_CHARACTERS, "").trim().toLowerCase();
}

export function validateSignup(input: {
  name?: unknown;
  email?: unknown;
}): SignupValidationResult {
  if (typeof input.name !== "string" || typeof input.email !== "string") {
    return { ok: false, error: "Please enter your name and email address." };
  }

  const name = normalizeName(input.name);
  const email = normalizeEmail(input.email);

  if (!name || !email) {
    return { ok: false, error: "Please enter your name and email address." };
  }

  if (name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: "Please use a shorter name." };
  }

  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  return { ok: true, name, email };
}

export type AddSignupResult = "created" | "duplicate";

export function addSignup(name: string, email: string): AddSignupResult {
  const database = getDatabase();
  const result = database
    .prepare(
      "INSERT INTO signups (name, email) VALUES (?, ?) ON CONFLICT(email) DO NOTHING",
    )
    .run(name, email);

  return result.changes > 0 ? "created" : "duplicate";
}
