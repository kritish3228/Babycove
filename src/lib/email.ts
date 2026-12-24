type EmailEnvironment = {
  EMAIL_DELIVERY_ENABLED?: string;
  EMAIL_FROM?: string;
  NODE_ENV?: string;
  RESEND_API_ENDPOINT?: string;
  RESEND_API_KEY?: string;
};

type PasswordResetEmailInput = {
  expiresInSeconds: number;
  to: string;
  url: string;
};

const RESEND_API_URL = "https://api.resend.com/emails";

function getLocalEmailEndpoint(environment: EmailEnvironment) {
  if (!environment.RESEND_API_ENDPOINT) {
    return null;
  }

  try {
    const endpoint = new URL(environment.RESEND_API_ENDPOINT);
    const localHosts = ["127.0.0.1", "localhost", "[::1]"];
    if (
      !["http:", "https:"].includes(endpoint.protocol) ||
      !localHosts.includes(endpoint.hostname) ||
      endpoint.username ||
      endpoint.password
    ) {
      return null;
    }

    return endpoint.toString();
  } catch {
    return null;
  }
}

export function isPasswordResetEmailConfigured(
  environment: EmailEnvironment = process.env,
) {
  if (
    environment.EMAIL_DELIVERY_ENABLED !== "true" ||
    !environment.EMAIL_FROM?.trim() ||
    !environment.RESEND_API_KEY?.trim()
  ) {
    return false;
  }

  return environment.NODE_ENV === "production"
    ? true
    : getLocalEmailEndpoint(environment) !== null;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildPasswordResetEmail(
  url: string,
  expiresInSeconds: number,
) {
  const expirationMinutes = Math.ceil(expiresInSeconds / 60);
  const escapedURL = escapeHtml(url);

  return {
    subject: "Reset your BabyCove password",
    text: [
      "We received a request to reset the password for your BabyCove account.",
      `Use this link within ${expirationMinutes} minutes to choose a new password:`,
      url,
      "If you did not request a password reset, you can ignore this email. Your password will not change.",
    ].join("\n\n"),
    html: [
      "<p>We received a request to reset the password for your BabyCove account.</p>",
      `<p><a href="${escapedURL}">Choose a new password</a>. This link expires in ${expirationMinutes} minutes.</p>`,
      "<p>If you did not request a password reset, you can ignore this email. Your password will not change.</p>",
    ].join(""),
  };
}

export async function sendPasswordResetEmail({
  expiresInSeconds,
  to,
  url,
}: PasswordResetEmailInput) {
  const environment = process.env;
  if (!isPasswordResetEmailConfigured(environment)) {
    throw new Error("Password reset email delivery is not configured.");
  }

  const from = environment.EMAIL_FROM?.trim();
  const apiKey = environment.RESEND_API_KEY?.trim();
  const emailEndpoint =
    environment.NODE_ENV === "production"
      ? RESEND_API_URL
      : getLocalEmailEndpoint(environment);

  if (!from || !apiKey || !emailEndpoint) {
    throw new Error("Password reset email delivery is not configured.");
  }

  const message = buildPasswordResetEmail(url, expiresInSeconds);
  const response = await fetch(emailEndpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      ...message,
    }),
  });

  if (!response.ok) {
    throw new Error("Password reset email provider request failed.");
  }
}
