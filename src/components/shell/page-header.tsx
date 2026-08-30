import { sectionOf, type NavItem } from "@/lib/navigation";

/**
 * PageHeader — the standard opening of every page: section kicker, title,
 * and a single-sentence statement of the area's purpose. Pages own their
 * headers; there is no global top bar, so each route states its own intent.
 */
export function PageHeader({ item }: { item: NavItem }) {
  return (
    <header className="mb-8">
      <p className="text-2xs text-ink-500 mb-1.5 font-medium tracking-[0.08em] uppercase">
        {sectionOf(item)}
      </p>
      <h1 className="text-ink-950 text-xl font-semibold tracking-tight">{item.label}</h1>
      <p className="text-ink-600 mt-1.5 max-w-[68ch] text-sm leading-6">{item.description}</p>
    </header>
  );
}
