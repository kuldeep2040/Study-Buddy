// Boosts for every student page: loads them once, and owns the two things that can show up anywhere:
// the toast when a boost arrives, and the popup behind the bell. Home's line and the bell in the top
// bar read the same data with useBoosts().
import { useCallback, useMemo, useState } from 'react';
import BoostsPopup from '../components/boosts/BoostsPopup.jsx';
import BoostToast from '../components/boosts/BoostToast.jsx';
import { useBoostInbox } from '../hooks/useBoostInbox.js';
import { BoostsContext } from './boostsContext.js';

export default function BoostsProvider({ children }) {
  const inbox = useBoostInbox();
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const { closeFresh } = inbox;
  const openFromToast = useCallback(() => {
    closeFresh();
    setIsOpen(true);
  }, [closeFresh]);
  const value = useMemo(() => ({ ...inbox, isOpen, open }), [inbox, isOpen, open]);

  return (
    <BoostsContext value={value}>
      {children}
      <BoostToast boost={inbox.fresh} onClose={closeFresh} onReply={inbox.reply} onOpen={openFromToast} />
      {isOpen && <BoostsPopup inbox={inbox} onClose={() => setIsOpen(false)} />}
    </BoostsContext>
  );
}
