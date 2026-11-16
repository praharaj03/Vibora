"use client";
export default function Error({ reset }: { reset: () => void }) {
  return (
    <main className="share-page">
      <h1>This moment couldn&apos;t load.</h1>
      <p className="muted">Please try again in a moment.</p>
      <button className="load-more" type="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
