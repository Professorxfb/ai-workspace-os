'use client';
export default function RootError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <html>
      <body>
        <h2>Something went wrong!</h2>
        <button onClick={() => reset()}>Try again</button>
        <p style={{ fontSize: 12, opacity: 0.6 }}>{error?.message}</p>
      </body>
    </html>
  );
}
