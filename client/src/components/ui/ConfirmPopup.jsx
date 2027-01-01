// "Delete …?" with Cancel and a red button, instead of the browser's own OK / Cancel box.
// Show it only while asking: {asking && <ConfirmPopup … />}
//   onConfirm  does the work (may be async). The popup waits for it, then closes; if it fails, the
//              popup stays open and says why.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { getErrorMessage } from '../../api/client.js';
import FormMessage from './FormMessage.jsx';
import Popup from './Popup.jsx';

export default function ConfirmPopup({ title, text, confirmLabel = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    // alertdialog: a screen reader reads the title and the text at once. No closing while it's being deleted.
    <Popup open title={title} onClose={() => !busy && onClose()} testId="confirm-popup" role="alertdialog" aria-describedby="confirm-popup-text">
      <Text as="p" display="block" id="confirm-popup-text" textWrap="pretty">
        {text}
      </Text>
      <FormMessage text={error} />
      <div className="grid grid-cols-2 gap-3">
        <Button width="100%" onClick={onClose} isDisabled={busy} label="Cancel" />
        <Button variant="delete" width="100%" onClick={confirm} isLoading={busy} label={confirmLabel} />
      </div>
    </Popup>
  );
}
