// One-tap adding to the revision planner: the chapters / questions of ONE subject, from the student's
// syllabus, each with "+ Revise". Already planned ones say "✓ In revision"; one added just now can be
// undone (a mistaken tap) until its first revision is ticked. Shows nothing when the subject has no chapters, or while things load.
//   topics           = the student's revision topics (null while loading)
//   onAdd(chapter)   → the new topic; onRemove(topicId). Both throw on failure.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { getErrorMessage } from '../../api/client.js';
import { getSyllabus } from '../../api/syllabus.js';
import { usePolledData } from '../../hooks/usePolledData.js';
import { sectionOf, unitWords, visibleChapters } from '../../utils/syllabus.js';

const keyOf = (text) => text.trim().toLowerCase();

export default function SyllabusPicks({ subject, topics, onAdd, onRemove, title }) {
  const { data: syllabus } = usePolledData(getSyllabus, { intervalMs: 300000, cacheKey: 'syllabus' }); // same key as the Syllabus tab
  const [justAdded, setJustAdded] = useState(() => new Set()); // topic ids added here: these can be undone
  const [busy, setBusy] = useState(() => new Set()); // chapter ids being saved
  const [error, setError] = useState('');

  const section = syllabus && sectionOf(syllabus, subject);
  const chapters = section ? visibleChapters(section) : []; // without the hidden ones
  if (!topics || chapters.length === 0) return null;

  const planned = new Map(topics.filter((t) => keyOf(t.subject) === keyOf(section.subject)).map((t) => [keyOf(t.name), t]));

  async function run(chapter, action) {
    setBusy((ids) => new Set(ids).add(chapter.id));
    setError('');
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy((ids) => new Set([...ids].filter((id) => id !== chapter.id)));
    }
  }
  const add = (chapter) =>
    run(chapter, async () => {
      const topic = await onAdd({ subject: section.subject, name: chapter.name });
      setJustAdded((ids) => new Set(ids).add(topic.id));
    });

  return (
    <div data-testid="syllabus-picks">
      <p className="text-sm font-semibold">{title ?? `Tap a ${unitWords(section.unit).one} to add it, or type a topic below`}</p>
      {/* A long list scrolls inside its own box, so the page stays short. */}
      <ul className="mt-1.5 max-h-64 divide-y divide-(--color-border) overflow-y-auto rounded-(--radius-element) bg-(--color-background-surface) px-3 text-left ring-1 ring-(--color-border-emphasized) ring-inset">
        {chapters.map((chapter) => {
          const topic = planned.get(keyOf(chapter.name));
          const saving = busy.has(chapter.id);
          return (
            <li key={chapter.id} className="flex min-h-11 items-center gap-2" data-testid="syllabus-pick">
              <span className="min-w-0 flex-1 py-1.5 text-sm">{chapter.name}</span>
              {!topic ? (
                <Button variant="ghost" className="-mr-3 shrink-0 text-(--color-text-accent)!" isDisabled={saving} onClick={() => add(chapter)} label={`Add ${chapter.name} to revision`}>
                  {saving ? 'Adding…' : '+ Revise'}
                </Button>
              ) : justAdded.has(topic.id) && topic.stepsDone === 0 ? (
                <Button variant="ghost" className="-mr-3 shrink-0 text-(--color-text-success)!" isDisabled={saving} onClick={() => run(chapter, () => onRemove(topic.id))} label={`Undo adding ${chapter.name}`}>
                  ✓ Added · <span className="underline">Undo</span>
                </Button>
              ) : (
                <span className="shrink-0 px-1 text-sm font-semibold text-(--color-text-success)">✓ In revision</span>
              )}
            </li>
          );
        })}
      </ul>
      {error && (
        <p className="mt-1.5 text-sm text-(--color-text-error)" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
