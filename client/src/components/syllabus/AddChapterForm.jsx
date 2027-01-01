// "Add a chapter": pick a subject (syllabus subjects + your subjects, or type a new one) and a name.
// Stays open after saving, so several chapters can be added in a row.
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { getFormErrors } from '../../api/client.js';
import { unitWords } from '../../utils/syllabus.js';
import SubjectPicker from '../study/SubjectPicker.jsx';

const OTHER = '+ Other subject'; // the last chip: type a new subject

const errorStatus = (message) => (message ? { type: 'error', message } : undefined);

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
  const chips = [...subjects.map((s) => ({ id: s, name: s })), { id: OTHER, name: OTHER, noDot: true }];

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
      setAdded(`Added “${name.trim()}”`);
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
    <form onSubmit={handleSubmit} noValidate data-testid="add-chapter-form">
      <VStack gap={4}>
        {subjects.length > 0 && (
          <VStack gap={2}>
            <Text type="label">Subject</Text>
            <SubjectPicker subjects={chips} value={subject} onChange={setPicked} disabled={busy} />
          </VStack>
        )}
        {typing && (
          <TextInput label="New subject" htmlName="subject" maxLength={30} placeholder="e.g. English" value={otherSubject} onChange={setOtherSubject} status={errorStatus(fieldErrors.subject)} />
        )}
        <TextInput
          label={words.One}
          htmlName="chapterName"
          maxLength={80}
          placeholder={words.one === 'question' ? 'e.g. Two Sum' : 'e.g. Mathematical Induction'}
          value={name}
          onChange={setName}
          status={errorStatus(fieldErrors.name)}
          hasAutoFocus
        />
        {error && <Banner role="alert" status="error" title={error} />}
        {added && <Banner role="status" status="success" title={added} />}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" className="flex-1" isLoading={busy} label={`Add ${words.one}`} />
          <Button onClick={onClose} isDisabled={busy} label={addedAny ? 'Done' : 'Cancel'} />
        </div>
      </VStack>
    </form>
  );
}
