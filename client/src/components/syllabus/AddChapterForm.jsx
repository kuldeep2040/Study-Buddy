// "Add a chapter": pick a subject (syllabus subjects + your subjects, or type a new one) and a name.
// Stays open after saving, so several chapters can be added in a row.
import { useState } from 'react';
import { getFormErrors } from '../../api/client.js';
import { unitWords } from '../../utils/syllabus.js';
import ChipPicker from '../tests/ChipPicker.jsx';
import TextField from '../ui/TextField.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';

const OTHER = '__other__';

export default function AddChapterForm({ subjects, initialSubject, unitOf = () => undefined, onSave, onClose }) {
  // null = not picked yet: follow the list (it may still be loading when the form opens).
  const [picked, setPicked] = useState(initialSubject ?? null);
  const subject = picked ?? subjects[0] ?? OTHER;
  const [otherSubject, setOtherSubject] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [added, setAdded] = useState(''); // the last success message
  const [addedAny, setAddedAny] = useState(false); // then the second button says Done, not Cancel

  const typing = subject === OTHER;
  const words = unitWords(typing ? undefined : unitOf(subject)); // "Question" in a DSA section
  const options = [...subjects.map((s) => ({ value: s, label: s })), { value: OTHER, label: '+ Other subject' }];

  async function handleSubmit(event) {
    event.preventDefault();
    const finalSubject = (typing ? otherSubject : subject).trim();
    const missing = {};
    if (!finalSubject) missing.subject = 'Please enter a subject';
    if (!name.trim()) missing.name = `Please enter a ${words.one} name`;
    setAdded('');
    if (Object.keys(missing).length) return setFieldErrors(missing);
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      await onSave({ subject: finalSubject, name: name.trim() });
      setAdded(`Added “${name.trim()}” ✓`);
      setAddedAny(true);
      setName('');
    } catch (err) {
      const { formError, fieldErrors: byField } = getFormErrors(err);
      setFieldErrors(byField);
      setError(formError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate data-testid="add-chapter-form">
      <div>
        <p className="mb-1.5 text-sm font-medium text-ink-soft">Subject</p>
        {subjects.length > 0 && <ChipPicker label="Subject" options={options} value={subject} onChange={setPicked} disabled={busy} />}
      </div>
      {typing && (
        <TextField label="New subject" name="subject" maxLength={30} placeholder="e.g. English" value={otherSubject} onChange={(e) => setOtherSubject(e.target.value)} error={fieldErrors.subject} />
      )}
      <TextField
        label={words.One}
        name="chapterName"
        maxLength={80}
        placeholder={words.one === 'question' ? 'e.g. Two Sum' : 'e.g. Mathematical Induction'}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fieldErrors.name}
        autoFocus
      />
      <Alert tone="error">{error}</Alert>
      <Alert tone="success">{added}</Alert>
      <div className="flex gap-2">
        <Button type="submit" className="flex-1" loading={busy}>
          Add {words.one}
        </Button>
        <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
          {addedAny ? 'Done' : 'Cancel'}
        </Button>
      </div>
    </form>
  );
}
