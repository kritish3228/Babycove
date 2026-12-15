"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { PasswordField } from "@/components/auth/password-field";
import { authClient } from "@/lib/auth-client";
import { loginSchema } from "@/lib/validations/auth";

type Feedback = {
  kind: "error" | "success";
  message: string;
};

export function LoginForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    const validation = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!validation.success) {
      setFieldErrors(
        Object.fromEntries(
          validation.error.issues.map((issue) => [
            String(issue.path[0]),
            issue.message,
          ]),
        ),
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.email(validation.data);

      if (result.error) {
        setFeedback({
          kind: "error",
          message: "Email or password is incorrect. Please try again.",
        });
        return;
      }

      router.replace("/account");
    } catch {
      setFeedback({
        kind: "error",
        message: "We couldn’t sign you in. Check your connection and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit}>
      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
          aria-invalid={Boolean(fieldErrors.email)}
          autoComplete="email"
          id="email"
          maxLength={254}
          name="email"
          placeholder="you@example.com"
          required
          type="email"
        />
        {fieldErrors.email ? (
          <span className="auth-field__error" id="email-error">
            {fieldErrors.email}
          </span>
        ) : null}
      </div>

      <PasswordField
        autoComplete="current-password"
        error={fieldErrors.password}
        name="password"
      />

      {feedback ? (
        <p
          aria-live="polite"
          className={`auth-feedback auth-feedback--${feedback.kind}`}
          role={feedback.kind === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </p>
      ) : null}

      <button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Signing in…" : "Sign in"}
      </button>

      <p className="auth-switch">
        New to BabyCove? <Link href="/register">Create an account</Link>
      </p>
    </form>
  );
}
