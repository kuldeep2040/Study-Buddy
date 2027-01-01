// One subject of the syllabus: a header you tap to open/close ("Physics · 5 of 20 done" + bar),
// then its chapters (Chemistry in Physical / Inorganic / Organic groups), "Show hidden (N)" and
// "+ Add a chapter to Physics". With a status filter or a search on, it's always open and shows only matches.
import { useId, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { subjectColor } from '../../utils/subjectColors.js';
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
  // The rows are made when a subject is first opened (dozens of menus at once would be slow), then only
  // hidden, so a half-typed new name isn't lost.
  const [wasOpened, setWasOpened] = useState(isOpen);
  if (isOpen && !wasOpened) setWasOpened(true);
  // The supporter (readOnly) always sees hidden chapters, marked hidden (owner, 2026-12-17).
  const chapters = visibleChapters(section, { filter, query, showHidden: readOnly || (showHidden && !filtering) });
  const { counts } = section;
  const words = unitWords(section.unit); // "question" for DSA sections

  return (
    <Card as="section" padding={0} data-testid="subject-section" data-subject={section.subject}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        disabled={filtering}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 rounded-(--radius-container) p-4 text-left focus-visible:-outline-offset-2 enabled:cursor-pointer enabled:hover:bg-(--color-background-muted)/50"
      >
        <span className="grid min-w-0 flex-1 gap-2">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(section.subject) }} aria-hidden="true" />
            <Heading level={3} className="min-w-0 flex-1">
              {section.subject}
            </Heading>
            <Text weight="semibold" hasTabularNumbers>
              {percentDone(counts)}%
            </Text>
          </span>
          <SyllabusBar counts={counts} />
          <Text type="supporting" color="secondary">
            {summaryText(counts, words)}
          </Text>
        </span>
        {!filtering && <Icon name="chevron" className={`h-5 w-5 shrink-0 text-(--color-icon-secondary) ${isOpen ? '-rotate-90' : 'rotate-90'}`} />}
      </button>

      <div id={contentId} hidden={!isOpen} className="px-4 pb-3">
        {wasOpened &&
          groupChapters(chapters).map(({ group, chapters: inGroup }, index) => (
            <div key={`${group ?? 'none'}-${index}`}>
              {group && <h4 className="pt-3 pb-1 text-sm font-semibold text-(--color-text-secondary)">{group}</h4>}
              <ul className="divide-y divide-(--color-border)">
                {inGroup.map((chapter) => (
                  <ChapterRow key={chapter.id} chapter={chapter} unit={section.unit} readOnly={readOnly} actions={actions} />
                ))}
              </ul>
            </div>
          ))}

        {!readOnly && !filtering && (
          <div className="-mx-3 flex flex-wrap">
            <Button
              size="sm"
              variant="ghost"
              className="text-(--color-text-accent)!"
              label={`+ Add a ${words.one} to ${section.subject}`}
              onClick={() => onAddChapter(section.subject)}
            />
            {counts.hidden > 0 && (
              <Button
                size="sm"
                variant="ghost"
                label={showHidden ? "Don't show hidden" : `Show hidden (${counts.hidden})`}
                onClick={() => setShowHidden((value) => !value)}
                data-testid="toggle-hidden"
              />
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
