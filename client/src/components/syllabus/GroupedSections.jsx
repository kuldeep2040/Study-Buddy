// Syllabus sections under one heading per exam (owner, 2026-12-20): "JEE Main", "NEET UG",
// "JEE Main · NEET UG" (subjects both exams share), "DSA Interview" and "Your subjects". The server
// already sends the sections sorted with their `group`; a heading goes above the first one of each
// group. While searching / filtering only the groups that still have sections get a heading.
// Used by the student's Syllabus tab and the supporter's read-only Syllabus tab.
import { Fragment } from 'react';

export default function GroupedSections({ sections, renderSection }) {
  return sections.map((section, index) => {
    const startsGroup = section.group && section.group !== sections[index - 1]?.group;
    return (
      <Fragment key={section.subject}>
        {startsGroup && (
          <h3 className="px-1 pt-2 text-sm font-bold tracking-wide text-muted uppercase" data-testid="syllabus-group">
            {section.group}
          </h3>
        )}
        {renderSection(section)}
      </Fragment>
    );
  });
}
