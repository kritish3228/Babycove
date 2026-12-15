import "server-only";

import { prismaAdapter } from "better-auth/adapters/prisma";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";

import { getDb } from "@/lib/db";
import { registrationCredentialsSchema } from "@/lib/validations/auth";

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;

  if (!secret || secret.length < 32) {
    throw new Error(
      "BETTER_AUTH_SECRET must be configured with at least 32 characters.",
    );
  }

  if (!baseURL) {
    throw new Error("BETTER_AUTH_URL must be configured before using auth.");
  }

  let trustedOrigin: string;

  try {
    const parsedURL = new URL(baseURL);
    if (
      !["http:", "https:"].includes(parsedURL.protocol) ||
      (process.env.NODE_ENV === "production" && parsedURL.protocol !== "https:")
    ) {
      throw new Error("unsupported protocol");
    }
    trustedOrigin = parsedURL.origin;
  } catch {
    throw new Error(
      "BETTER_AUTH_URL must be a valid absolute URL (HTTPS in production).",
    );
  }

  return betterAuth({
    database: prismaAdapter(getDb(), {
      provider: "postgresql",
    }),
    baseURL,
    secret,
    trustedOrigins: [trustedOrigin],
    emailAndPassword: {
      enabled: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        role: {
          type: ["CUSTOMER", "ADMIN"],
          required: false,
          defaultValue: "CUSTOMER",
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              role: "CUSTOMER",
            },
          }),
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        if (context.path !== "/sign-up/email") {
          return;
        }

        if (context.body?.role !== undefined) {
          throw new APIError("BAD_REQUEST", {
            message: "User roles are assigned by the system.",
          });
        }

        const validation = registrationCredentialsSchema.safeParse({
          name: context.body?.name,
          email: context.body?.email,
          password: context.body?.password,
        });

        if (!validation.success) {
          throw new APIError("BAD_REQUEST", {
            message:
              "Enter a valid name and email, and use a password of at least 12 characters.",
          });
        }

        return {
          context: {
            ...context,
            body: {
              ...context.body,
              ...validation.data,
            },
          },
        };
      }),
    },
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

let authInstance: AuthInstance | undefined;

export function getAuth(): AuthInstance {
  if (!authInstance) {
    authInstance = createAuth();
  }

  return authInstance;
}
