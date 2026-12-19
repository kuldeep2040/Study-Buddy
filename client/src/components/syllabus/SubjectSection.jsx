// One subject of the syllabus: a header you tap to open/close ("Physics · 5 of 20 done" + bar),
// then its chapters (Chemistry in Physical / Inorganic / Organic groups), "Show hidden (N)" and
// "+ Add a chapter to Physics". With a status filter or a search on, it's always open and shows only matches.
import { useId, useState } from 'react';
import { groupChapters, percentDone, unitWords, visibleChapters } from '../../utils/syllabus.js';
import Icon from '../ui/Icon.jsx';
import ChapterRow from './ChapterRow.jsx';
import SyllabusBar from './SyllabusBar.jsx';

function summaryText(counts, words) {
  if (counts.total === 0 && counts.hidden === 0) return `No ${words.many} yet`; // a new subject: empty section
  const parts = [`${counts.done} of ${counts.total} done`];
  if (counts.inProgress) parts.push(`${counts.inProgress} in progress`);
  if (counts.needsRevision) parts.push(`${counts.needsRevision} to revise`);
  if (counts.hidden) parts.push(`${counts.hidden} hidden`);
  return parts.join(' · ');
}

export default function SubjectSection({ section, filter = 'all', query = '', defaultOpen = false, readOnly = false, actions, onAddChapter }) {
  const [open, setOpen] = useState(defaultOpen);
  const [showHidden, setShowHidden] = useState(false);
  const contentId = useId();
  const filtering = filter !== 'all' || query.trim() !== '';
  const isOpen = open || filtering;
  // The supporter (readOnly) always sees hidden chapters, marked hidden (owner, 2026-12-17).
  const chapters = visibleChapters(section, { filter, query, showHidden: readOnly || (showHidden && !filtering) });
  const { counts } = section;
  const words = unitWords(section.unit); // "question" for DSA sections

  return (
    <section className="rounded-3xl bg-surface shadow-sm shadow-black/[0.04]" data-testid="subject-section" data-subject={section.subject}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        disabled={filtering}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-14 w-full items-center gap-3 rounded-3xl px-4 py-3 text-left"
      >
        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold text-ink">{section.subject}</span>
            <span className="text-sm font-semibold text-muted">{percentDone(counts)}%</span>
          </span>
          <SyllabusBar counts={counts} />
          <span className="block text-sm text-muted">{summaryText(counts, words)}</span>
        </span>
        {!filtering && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted">
            <Icon name="chevron" className={`h-5 w-5 transition-transform ${isOpen ? '-rotate-90' : 'rotate-90'}`} />
          </span>
        )}
      </button>

      <div id={contentId} hidden={!isOpen} className="px-4 pb-3">
        {groupChapters(chapters).map(({ group, chapters: inGroup }, index) => (
          <div key={`${group ?? 'none'}-${index}`}>
            {group && <h3 className="mt-2 text-xs font-bold tracking-wide text-faint uppercase">{group}</h3>}
            <ul className="divide-y divide-line/60">
              {inGroup.map((chapter) => (
                <ChapterRow key={chapter.id} chapter={chapter} unit={section.unit} readOnly={readOnly} actions={actions} />
              ))}
            </ul>
          </div>
        ))}

        {!readOnly && !filtering && (
          <div className="mt-2 flex flex-wrap gap-x-4">
            <button type="button" onClick={() => onAddChapter(section.subject)} className="min-h-11 text-sm font-semibold text-accent">
              + Add a {words.one} to {section.subject}
            </button>
            {counts.hidden > 0 && (
              <button type="button" onClick={() => setShowHidden((value) => !value)} className="min-h-11 text-sm font-semibold text-muted" data-testid="toggle-hidden">
                {showHidden ? "Don't show hidden" : `Show hidden (${counts.hidden})`}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
