import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex h-dvh max-w-[960px] flex-col justify-center px-8">
      <p className="text-2xs text-ink-500 mb-1.5 font-mono tracking-[0.08em] uppercase">404</p>
      <h1 className="text-ink-950 text-xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-ink-600 mt-1.5 text-sm leading-6">
        The route you requested does not exist in this build.
      </p>
      <Link
        href="/today"
        className="text-accent-700 decoration-accent-300 hover:text-accent-800 mt-6 w-fit text-sm font-medium underline underline-offset-4"
      >
        Go to Today
      </Link>
    </div>
  );
}
