"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { authClient } from "@/lib/auth-client";
import { registrationFormSchema } from "@/lib/validations/auth";
import { PasswordField } from "@/components/auth/password-field";

type Feedback = {
  kind: "error" | "success";
  message: string;
};

export function RegisterForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    const form = event.currentTarget;
    const formData = new FormData(form);
    const validation = registrationFormSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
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
      const result = await authClient.signUp.email({
        name: validation.data.name,
        email: validation.data.email,
        password: validation.data.password,
      });

      if (result.error) {
        setFeedback({
          kind: "error",
          message:
            "We couldn’t create your account. If you already have one, try signing in.",
        });
        return;
      }

      form.reset();
      setFeedback({
        kind: "success",
        message: "Your account is ready. Sign in to continue.",
      });
    } catch {
      setFeedback({
        kind: "error",
        message:
          "We couldn’t create your account. Check your connection and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" noValidate onSubmit={handleSubmit}>
      <div className="auth-field">
        <label htmlFor="name">Your name</label>
        <input
          aria-describedby={fieldErrors.name ? "name-error" : undefined}
          aria-invalid={Boolean(fieldErrors.name)}
          autoComplete="name"
          id="name"
          maxLength={80}
          name="name"
          placeholder="Name"
          required
          type="text"
        />
        {fieldErrors.name ? (
          <span className="auth-field__error" id="name-error">
            {fieldErrors.name}
          </span>
        ) : null}
      </div>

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
        autoComplete="new-password"
        error={fieldErrors.password}
        name="password"
      />
      <PasswordField
        autoComplete="new-password"
        error={fieldErrors.confirmPassword}
        name="confirmPassword"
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
        {isSubmitting ? "Creating account…" : "Create account"}
      </button>

      <p className="auth-switch">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}
