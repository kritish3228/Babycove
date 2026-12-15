"use client";

import { useState } from "react";

type PasswordFieldProps = {
  autoComplete: "current-password" | "new-password";
  error?: string;
  name: string;
};

export function PasswordField({
  autoComplete,
  error,
  name,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const label = name === "confirmPassword" ? "Confirm password" : "Password";
  const errorId = `${name}-error`;

  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      <div className="password-input">
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          id={name}
          maxLength={128}
          name={name}
          required
          type={isVisible ? "text" : "password"}
        />
        <button
          aria-label={`${isVisible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-pressed={isVisible}
          className="password-visibility"
          onClick={() => setIsVisible((visible) => !visible)}
          type="button"
        >
          {isVisible ? "Hide" : "Show"}
        </button>
      </div>
      {error ? (
        <span className="auth-field__error" id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  );
}
