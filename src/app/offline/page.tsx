import Link from "next/link";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main
      style={{
        padding: 32,
        textAlign: "center",
        fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
        color: "#ecedf3",
      }}
    >
      <h1>You&apos;re offline</h1>
      <p style={{ color: "#9ca3af", marginBottom: 20 }}>
        CVRay needs a connection to load this page. Reconnect and try again.
      </p>
      <Link
        href="/"
        style={{
          display: "inline-block",
          padding: "8px 16px",
          borderRadius: 6,
          backgroundColor: "#3b82f6",
          color: "#ffffff",
          textDecoration: "none",
          fontSize: 14,
          fontWeight: 600,
        }}
      >
        Retry
      </Link>
    </main>
  );
}
