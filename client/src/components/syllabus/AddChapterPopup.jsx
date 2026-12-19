// "Add a chapter / question": the round + in the bottom-right corner (just above the tab bar,
// lined up with the page column) and the popup with the form it opens.
// `adding` = null (closed) or { subject } (open, with that subject picked if given).
import { unitWords } from '../../utils/syllabus.js';
import Icon from '../ui/Icon.jsx';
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

      {!adding && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30">
          <div className="mx-auto flex max-w-xl justify-end px-4">
            <button
              type="button"
              onClick={onOpen}
              aria-label={`Add a ${words.one}`}
              data-testid="add-chapter-fab"
              className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-black/20 transition hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <Icon name="plus" className="h-7 w-7" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
