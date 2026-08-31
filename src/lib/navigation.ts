import {
  CalendarCheck,
  ChartNoAxesColumn,
  FileQuestion,
  Library,
  MessageSquareText,
  NotebookPen,
  Repeat,
  Settings2,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** One-sentence statement of what this area is for. Used in page headers. */
  description: string;
}

export interface NavSection {
  title: string;
  items: readonly NavItem[];
}

/*
 * The primary navigation doubles as the product's information architecture.
 * Order mirrors the core loop: Plan -> Study -> Practice -> Review -> Measure.
 * Settings sits outside the loop and is rendered separately in the shell.
 *
 * Each item is exported by name so pages can declare their own header via
 * `<PageHeader item={todayNav} />` without duplicating labels or routes.
 */

export const todayNav: NavItem = {
  href: "/today",
  label: "Today",
  icon: CalendarCheck,
  description: "What to do right now: today's commitments, the active session, and anything due.",
};

export const planNav: NavItem = {
  href: "/plan",
  label: "Plan",
  icon: NotebookPen,
  description: "Semester and week planning: tasks, deadlines, and how study time is allocated.",
};

export const subjectsNav: NavItem = {
  href: "/subjects",
  label: "Subjects",
  icon: Library,
  description:
    "The curriculum as structured data: subjects, their topics, and syllabus references.",
};

export const tutorNav: NavItem = {
  href: "/tutor",
  label: "Tutor",
  icon: MessageSquareText,
  description:
    "Ask the hard questions: derivations that will not resolve, limits that behave strangely, code that returns the wrong answer.",
};

export const practiceNav: NavItem = {
  href: "/practice",
  label: "Practice",
  icon: FileQuestion,
  description:
    "Deliberate practice: question sets, past papers, and scored attempts against topics.",
};

export const reviewNav: NavItem = {
  href: "/review",
  label: "Review",
  icon: Repeat,
  description: "The revision queue: topics resurfacing on a schedule set by recall performance.",
};

export const insightsNav: NavItem = {
  href: "/insights",
  label: "Insights",
  icon: ChartNoAxesColumn,
  description: "Where time actually went, which topics are weak, and whether goals are on track.",
};

export const settingsNav: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: Settings2,
  description: "System status, data location, and application preferences.",
};

export const navigation: readonly NavSection[] = [
  {
    title: "Study",
    items: [todayNav, planNav, subjectsNav, tutorNav],
  },
  {
    title: "Practice & review",
    items: [practiceNav, reviewNav],
  },
  {
    title: "Measure",
    items: [insightsNav],
  },
] as const;

const sectionByHref = new Map<string, string>();
for (const section of navigation) {
  for (const item of section.items) {
    sectionByHref.set(item.href, section.title);
  }
}

/** The section a nav item belongs to ("Study", "Measure", ...). */
export function sectionOf(item: NavItem): string {
  return sectionByHref.get(item.href) ?? "StudyOS";
}
