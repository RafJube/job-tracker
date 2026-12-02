// Supabase Auth returns its error messages in English.
// Map the common ones to keys of the "authErrors" section of messages/<language>.json.
const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, "invalidCredentials"],
  [/email not confirmed/i, "emailNotConfirmed"],
  [/user already registered/i, "alreadyRegistered"],
  [/password should be at least (\d+)/i, "weakPassword"],
  [/rate limit/i, "rateLimit"],
  [/new password should be different/i, "samePassword"],
  [/unable to validate email address|invalid format/i, "invalidEmail"],
  [/auth session missing/i, "sessionMissing"],
];

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** `t` is useTranslations("authErrors"). */
export function translateAuthError(error: unknown, t: Translate): string {
  const message = error instanceof Error ? error.message : "";
  for (const [pattern, key] of MESSAGES) {
    const match = message.match(pattern);
    if (match) return t(key, { min: match[1] ?? "" });
  }
  return message ? t("generic", { message }) : t("unknown");
}
