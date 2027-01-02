// A student who wants to support someone too: enter that person's invite code. The first code that
// works adds the supporter profile (server: link.service.js redeemInvite), and we go there.
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import LinkStudentForm from '../supporter/LinkStudentForm.jsx';
import Popup from '../ui/Popup.jsx';
import { SWITCH_TIP } from './ProfileNote.jsx';

export default function AddSupporterPopup({ onClose }) {
  const { updateUser } = useAuth();
  const navigate = useNavigate();

  function linked({ user, student }) {
    if (user) updateUser(user); // now with both profiles
    onClose();
    navigate('/supporter', { state: { profileNote: `You're now following ${student.name} 🎉`, tip: SWITCH_TIP } });
  }

  return (
    <Popup open title="Add supporter profile" onClose={onClose} testId="add-supporter-popup">
      <p>Cheer on a friend, brother or sister. Enter the invite code they sent you. Your own study stays as it is.</p>
      <LinkStudentForm onLinked={linked} />
      <p className="text-sm text-(--color-text-secondary)">
        No code yet? Ask them to open <strong className="font-semibold text-(--color-text-primary)">Settings → Invite a supporter</strong> and send you
        the code.
      </p>
      <p className="text-sm text-(--color-text-secondary)">
        They will see your name and email. They can&apos;t see your study, unless you invite them as your supporter too.
      </p>
    </Popup>
  );
}
