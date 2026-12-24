import "server-only";

export function getAuthBaseURL() {
  const baseURL = process.env.BETTER_AUTH_URL;

  if (!baseURL) {
    throw new Error("BETTER_AUTH_URL must be configured before using auth.");
  }

  try {
    const parsedURL = new URL(baseURL);
    if (
      !["http:", "https:"].includes(parsedURL.protocol) ||
      (process.env.NODE_ENV === "production" && parsedURL.protocol !== "https:")
    ) {
      throw new Error("unsupported protocol");
    }
  } catch {
    throw new Error(
      "BETTER_AUTH_URL must be a valid absolute URL (HTTPS in production).",
    );
  }

  return baseURL;
}

export function getPasswordResetRedirectURL() {
  return new URL("/reset-password", getAuthBaseURL()).toString();
}
