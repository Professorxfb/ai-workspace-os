export default function Loading() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className="typing-dots"><span/><span/><span/></span>
        <span className="text-sm">Loading…</span>
      </div>
    </div>
  );
}
