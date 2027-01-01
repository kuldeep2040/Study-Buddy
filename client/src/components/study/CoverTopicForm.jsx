// In the popup after a session: "What did you cover?" (optional). One tap on a chapter / question
// of the subject's syllabus, or type anything else. Each topic added here gets revisions 1, 3, 7 and
// 21 days after this session's day. Several topics can be added one by one.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { StackItem } from '@astryxdesign/core/Stack';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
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
    <form onSubmit={submit} className="border-t border-(--color-border) pt-4" data-testid="cover-topic">
      <VStack gap={2}>
        <div>
          <label htmlFor="cover-topic-input" className="font-semibold">
            What did you cover?
          </label>
          <p className="text-sm text-(--color-text-secondary)">Optional. We&apos;ll plan revisions for it.</p>
        </div>
        <SyllabusPicks
          subject={session.subject}
          topics={data?.topics ?? null}
          onAdd={(pick) => addTopic({ ...pick, sessionId: session.id })}
          onRemove={deleteTopic}
        />
        <div className="flex gap-2">
          <StackItem size="fill">
            <TextInput
              id="cover-topic-input"
              label="What did you cover?"
              isLabelHidden
              value={name}
              maxLength={80}
              onChange={setName}
              placeholder={added.length ? 'Another topic?' : 'e.g. Rotational motion'}
            />
          </StackItem>
          <Button type="submit" isDisabled={saving || !name.trim()} label={saving ? 'Adding…' : 'Add'} />
        </div>
        {error && <p className="text-sm text-(--color-text-error)" role="alert">{error}</p>}
        {added.map((topic) => (
          <p key={topic.id} className="text-sm text-(--color-text-success)" role="status">
            ✓ “{topic.name}” added. First revision {friendlyDay(topic.next.dueDate)}.
          </p>
        ))}
      </VStack>
    </form>
  );
}
