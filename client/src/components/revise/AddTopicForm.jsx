// The form in the "Add a topic" popup: pick the subject, say when it was studied (today / yesterday), then tap one of the
// subject's syllabus chapters / questions (one tap adds it) or type any other topic.
// Revision 1 is then due the day after. Stays open after adding, for the next one.
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { getErrorMessage } from '../../api/client.js';
import { friendlyDay, todayIst } from '../../utils/format.js';
import { addDays } from '../../utils/week.js';
import SubjectPicker from '../study/SubjectPicker.jsx';
import SyllabusPicks from './SyllabusPicks.jsx';

const WHEN = [
  { value: 'today', label: 'Studied today' },
  { value: 'yesterday', label: 'Yesterday' },
];
const MAX_LENGTH = 80;

export default function AddTopicForm({ subjects, topics, onAdd, onRemove, onClose }) {
  const [subject, setSubject] = useState('');
  const [name, setName] = useState('');
  const [when, setWhen] = useState('today');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(null); // the topic just added, for the "Added!" message

  const selectedSubject = subjects.some((s) => s.name === subject) ? subject : (subjects[0]?.name ?? '');

  const studiedOn = () => (when === 'today' ? todayIst() : addDays(todayIst(), -1));

  async function submit(event) {
    event.preventDefault();
    if (!name.trim() || !selectedSubject) return;
    setSaving(true);
    setError('');
    setAdded(null);
    try {
      setAdded(await onAdd({ subject: selectedSubject, name: name.trim(), studiedOn: studiedOn() }));
      setName('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} data-testid="add-topic">
      <VStack gap={4}>
        <SubjectPicker subjects={subjects} value={selectedSubject} onChange={setSubject} disabled={saving} />
        <SegmentedControl label="When did you study it?" layout="fill" value={when} onChange={setWhen}>
          {WHEN.map((option) => (
            <SegmentedControlItem key={option.value} value={option.value} label={option.label} />
          ))}
        </SegmentedControl>
        <SyllabusPicks
          key={selectedSubject}
          subject={selectedSubject}
          topics={topics}
          onAdd={(pick) => onAdd({ ...pick, studiedOn: studiedOn() })}
          onRemove={onRemove}
        />
        <VStack gap={1}>
          <TextInput label="Topic" value={name} maxLength={MAX_LENGTH} placeholder="e.g. Rotational motion" onChange={setName} />
          {name.length > MAX_LENGTH - 20 && (
            <p className="text-sm text-(--color-text-secondary)">
              {name.length}/{MAX_LENGTH}
            </p>
          )}
        </VStack>
        {error && <Banner role="alert" status="error" title={error} />}
        {added && <Banner role="status" status="success" title={`Added “${added.name}”. First revision ${friendlyDay(added.next.dueDate)}. 📚`} />}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" className="flex-1" label="Add topic" isLoading={saving} isDisabled={!name.trim() || !selectedSubject} />
          <Button label="Done" onClick={onClose} />
        </div>
      </VStack>
    </form>
  );
}
