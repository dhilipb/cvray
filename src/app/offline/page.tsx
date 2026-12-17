export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main
      style={{
        padding: 32,
        textAlign: "center",
        fontFamily: "Inter, sans-serif",
        color: "#fafafa",
      }}
    >
      <h1>You&apos;re offline</h1>
      <p>CVRay needs a connection to load this page. Reconnect and try again.</p>
    </main>
  );
}
