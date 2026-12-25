// "Add a topic" on the Revise tab: the round + button and the popup it opens (same as the Syllabus
// tab). The popup stays open after adding, so several topics can be added in a row.
import FloatingAddButton from '../ui/FloatingAddButton.jsx';
import Modal from '../ui/Modal.jsx';
import AddTopicForm from './AddTopicForm.jsx';

export default function AddTopicPopup({ open, onOpen, onClose, ...form }) {
  return (
    <>
      <Modal open={open} title="Add a topic" onClose={onClose} testId="add-topic-popup">
        <AddTopicForm {...form} onClose={onClose} />
      </Modal>
      {!open && <FloatingAddButton label="Add a topic" onClick={onOpen} testId="add-topic-fab" />}
    </>
  );
}
