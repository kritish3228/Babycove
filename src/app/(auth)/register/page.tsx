import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create your BabyCove account.",
};

export default function RegisterPage() {
  return (
    <section aria-labelledby="register-title" className="auth-card">
      <p className="eyebrow">Join BabyCove</p>
      <h1 id="register-title">Create your account</h1>
      <p className="auth-card__intro">
        A simpler way to keep the everyday essentials you love close.
      </p>
      <RegisterForm />
    </section>
  );
}
