/**
 * Elige la clave de traducción para un error de autenticación de Supabase.
 * Supabase responde en inglés ("Invalid login credentials"…): nunca se muestra ese texto,
 * se usa el código (o el mensaje conocido) para elegir un texto traducido.
 */
export const authErrorKey = (error: { code?: string; message?: string; status?: number; name?: string } | null | undefined): string => {
  const code = error?.code || "";
  const msg = (error?.message || "").toLowerCase();

  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) return "alerts.invalidCredentials";
  if (code === "user_already_exists" || code === "email_exists" || msg.includes("already registered")) return "alerts.userAlreadyRegistered";
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) return "errors.emailNotConfirmed";
  if (code === "weak_password" || msg.includes("password should")) return "errors.weakPassword";
  if (code === "otp_expired" || code === "invalid_otp" || msg.includes("token has expired") || msg.includes("invalid token"))
    return "alerts.invalidOtpCode";
  if (error?.status === 429 || code.includes("rate_limit") || msg.includes("rate limit")) return "errors.tooManyRequests";
  if (error?.name === "AuthRetryableFetchError" || msg.includes("network request failed") || msg.includes("fetch"))
    return "errors.networkFailed";
  return "errors.unexpected";
};
