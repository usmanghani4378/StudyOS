import Link from "next/link";

export default function SubjectNotFound() {
  return (
    <div className="mx-auto w-full max-w-[720px] px-10 py-16">
      <p className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">Not found</p>
      <h1 className="text-ink-950 mt-1.5 text-xl font-semibold tracking-tight">
        That subject does not exist
      </h1>
      <p className="text-ink-600 mt-1.5 max-w-[56ch] text-sm leading-6">
        It may have been deleted. Pick a subject from the index to continue.
      </p>
      <Link
        href="/subjects"
        className="text-accent-700 decoration-accent-300 hover:text-accent-800 mt-6 inline-block text-sm font-medium underline underline-offset-4"
      >
        Back to Subjects
      </Link>
    </div>
  );
}
