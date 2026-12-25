// "Add a chapter / question": the round + button and the popup with the form it opens.
// `adding` = null (closed) or { subject } (open, with that subject picked if given).
import { unitWords } from '../../utils/syllabus.js';
import FloatingAddButton from '../ui/FloatingAddButton.jsx';
import Modal from '../ui/Modal.jsx';
import AddChapterForm from './AddChapterForm.jsx';

export default function AddChapterPopup({ adding, onOpen, onClose, words, unitOf, subjects, onSave }) {
  const title = `Add a ${adding?.subject ? unitWords(unitOf(adding.subject)).one : words.one}`;
  return (
    <>
      <Modal open={Boolean(adding)} title={title} onClose={onClose} testId="add-chapter-popup">
        {adding && (
          <AddChapterForm key={adding.subject ?? 'any'} subjects={subjects} initialSubject={adding.subject} unitOf={unitOf} onSave={onSave} onClose={onClose} />
        )}
      </Modal>

      {!adding && <FloatingAddButton label={`Add a ${words.one}`} onClick={onOpen} testId="add-chapter-fab" />}
    </>
  );
}
