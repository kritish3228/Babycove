import Link from "next/link";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="auth-layout">
      <header className="auth-header">
        <Link aria-label="BabyCove home" className="auth-brand" href="/">
          <span aria-hidden="true" className="brand__mark">
            b
          </span>
          <span>BabyCove</span>
        </Link>
        <Link className="auth-home-link" href="/">
          Back to the store
        </Link>
      </header>
      <div className="auth-content">{children}</div>
      <p className="auth-footer">A little care, every day.</p>
    </main>
  );
}
