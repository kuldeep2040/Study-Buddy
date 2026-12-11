// "Add a topic": pick the subject, type the topic, say when it was studied (today / yesterday).
// Revision 1 is then due the day after. The chosen subject is remembered while the page is open.
import { useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import { friendlyDay, todayIst } from '../../utils/format.js';
import { addDays } from '../../utils/week.js';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
import TextField from '../ui/TextField.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import SubjectPicker from '../study/SubjectPicker.jsx';

const WHEN = [
  { value: 'today', label: 'Studied today' },
  { value: 'yesterday', label: 'Yesterday' },
];
const MAX_LENGTH = 80;

export default function AddTopicForm({ subjects, onAdd }) {
  const [subject, setSubject] = useState('');
  const [name, setName] = useState('');
  const [when, setWhen] = useState('today');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(null); // the topic just added, for the "Added!" message

  const selectedSubject = subjects.some((s) => s.name === subject) ? subject : (subjects[0]?.name ?? '');

  async function submit(event) {
    event.preventDefault();
    if (!name.trim() || !selectedSubject) return;
    setSaving(true);
    setError('');
    setAdded(null);
    try {
      const studiedOn = when === 'today' ? todayIst() : addDays(todayIst(), -1);
      setAdded(await onAdd({ subject: selectedSubject, name: name.trim(), studiedOn }));
      setName('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card as="form" onSubmit={submit} className="space-y-3" data-testid="add-topic">
      <h2 className="text-lg font-bold text-ink">Add a topic</h2>
      <SubjectPicker subjects={subjects} value={selectedSubject} onChange={setSubject} disabled={saving} />
      <TextField
        label="Topic"
        value={name}
        maxLength={MAX_LENGTH}
        placeholder="e.g. Rotational motion"
        hint={name.length > MAX_LENGTH - 20 ? `${name.length}/${MAX_LENGTH}` : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <SegmentedControl label="When did you study it?" options={WHEN} value={when} onChange={setWhen} size="sm" />
      <Alert tone="error">{error}</Alert>
      {added && (
        <Alert tone="success">
          Added “{added.name}”. First revision {friendlyDay(added.next.dueDate)}. 📚
        </Alert>
      )}
      <Button type="submit" className="w-full" loading={saving} disabled={!name.trim() || !selectedSubject}>
        Add topic
      </Button>
    </Card>
  );
}
