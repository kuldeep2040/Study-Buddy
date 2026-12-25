// The form in the "Add a topic" popup: pick the subject, say when it was studied (today / yesterday), then tap one of the
// subject's syllabus chapters / questions (one tap adds it) or type any other topic.
// Revision 1 is then due the day after. Stays open after adding, for the next one.
import { useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import { friendlyDay, todayIst } from '../../utils/format.js';
import { addDays } from '../../utils/week.js';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
import TextField from '../ui/TextField.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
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
    <form onSubmit={submit} className="space-y-4" data-testid="add-topic">
      <SubjectPicker subjects={subjects} value={selectedSubject} onChange={setSubject} disabled={saving} />
      <SegmentedControl label="When did you study it?" options={WHEN} value={when} onChange={setWhen} size="sm" />
      <SyllabusPicks
        key={selectedSubject}
        subject={selectedSubject}
        topics={topics}
        onAdd={(pick) => onAdd({ ...pick, studiedOn: studiedOn() })}
        onRemove={onRemove}
      />
      <TextField
        label="Topic"
        value={name}
        maxLength={MAX_LENGTH}
        placeholder="e.g. Rotational motion"
        hint={name.length > MAX_LENGTH - 20 ? `${name.length}/${MAX_LENGTH}` : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <Alert tone="error">{error}</Alert>
      {added && (
        <Alert tone="success">
          Added “{added.name}”. First revision {friendlyDay(added.next.dueDate)}. 📚
        </Alert>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="flex-1" loading={saving} disabled={!name.trim() || !selectedSubject}>
          Add topic
        </Button>
        <Button type="button" variant="secondary" onClick={onClose}>
          Done
        </Button>
      </div>
    </form>
  );
}
