import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your BabyCove account.",
};

export default function LoginPage() {
  return (
    <section aria-labelledby="login-title" className="auth-card">
      <p className="eyebrow">Welcome back</p>
      <h1 id="login-title">Sign in to your account</h1>
      <p className="auth-card__intro">
        Pick up where you left off with BabyCove.
      </p>
      <LoginForm />
    </section>
  );
}
