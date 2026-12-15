"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError("We couldn’t sign you out. Please try again.");
        return;
      }

      router.replace("/login");
    } catch {
      setError("We couldn’t sign you out. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="account-logout">
      <button
        className="auth-submit"
        disabled={isSubmitting}
        onClick={handleSignOut}
        type="button"
      >
        {isSubmitting ? "Signing out…" : "Sign out"}
      </button>
      {error ? (
        <p aria-live="polite" className="auth-feedback auth-feedback--error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
