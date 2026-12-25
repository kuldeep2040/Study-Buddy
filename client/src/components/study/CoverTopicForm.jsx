// In the popup after a session: "What did you cover?" (optional). One tap on a chapter / question
// of the subject's syllabus, or type anything else. Each topic added here gets revisions 1, 3, 7 and
// 21 days after this session's day. Several topics can be added one by one.
import { useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import { friendlyDay } from '../../utils/format.js';
import { useTopicList } from '../../hooks/useTopicList.js';
import SyllabusPicks from '../revise/SyllabusPicks.jsx';

export default function CoverTopicForm({ session }) {
  const { data, addTopic, deleteTopic } = useTopicList();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState([]); // topics added from this card

  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError('');
    try {
      const topic = await addTopic({ subject: session.subject, name: name.trim(), sessionId: session.id });
      setAdded((list) => [...list, topic]);
      setName('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 border-t border-line pt-3" data-testid="cover-topic">
      <label htmlFor="cover-topic-input" className="text-sm font-semibold text-ink">
        What did you cover?
      </label>
      <p className="text-xs text-muted">Optional. We&apos;ll plan revisions for it.</p>
      <div className="mt-1.5 empty:hidden">
        <SyllabusPicks
          subject={session.subject}
          topics={data?.topics ?? null}
          onAdd={(pick) => addTopic({ ...pick, sessionId: session.id })}
          onRemove={deleteTopic}
        />
      </div>
      <div className="mt-1.5 flex gap-2">
        <input
          id="cover-topic-input"
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          placeholder={added.length ? 'Another topic?' : 'e.g. Rotational motion'}
          className="block min-h-11 w-full min-w-0 rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-brand-line focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="min-h-11 shrink-0 rounded-2xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
        >
          {saving ? 'Adding…' : 'Add'}
        </button>
      </div>
      {error && <p className="mt-1.5 text-sm text-danger" role="alert">{error}</p>}
      {added.map((topic) => (
        <p key={topic.id} className="mt-1.5 text-sm text-success" role="status">
          ✓ “{topic.name}” added. First revision {friendlyDay(topic.next.dueDate)}.
        </p>
      ))}
    </form>
  );
}
