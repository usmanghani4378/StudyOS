import type { Metadata } from "next";

import { DeferredView } from "@/components/common/deferred-view";
import { PageHeader } from "@/components/shell/page-header";
import { subjectsNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: subjectsNav.label,
};

export default function SubjectsPage() {
  return (
    <>
      <PageHeader item={subjectsNav} />
      <DeferredView
        phase="Phase 1"
        purpose="Subjects hold the curriculum as structured data: every subject, its topics and subtopics, and syllabus references. This tree is the backbone every other feature measures against."
        scope={[
          "Create, edit, and archive subjects with canonical codes",
          "Topic and subtopic trees with syllabus references",
          "Per-subject accent from the fixed product palette",
          "Syllabus notes per subject and topic",
        ]}
        questions={["What should I study?"]}
      />
    </>
  );
}
