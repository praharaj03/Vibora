import Link from "next/link";
export default function NotFound() {
  return (
    <main className="share-page">
      <Link href="/">
        <img
          src="/assets/images/vibora-logo.svg"
          width={146}
          height={34}
          alt="Vibora"
        />
      </Link>
      <h1 className="mt-12">This page has wandered off.</h1>
      <p className="muted">
        The moment may have been removed or the link has changed.
      </p>
      <Link href="/" className="primary-link mt-6">
        Back to Vibora
      </Link>
    </main>
  );
}
