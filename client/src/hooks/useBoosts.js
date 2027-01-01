// const { boosts, latest, total, reply, open } = useBoosts();  (usable on every student page, see BoostsProvider)
import { useContext } from 'react';
import { BoostsContext } from '../context/boostsContext.js';

export function useBoosts() {
  const context = useContext(BoostsContext);
  if (!context) throw new Error('useBoosts must be used inside <BoostsProvider>');
  return context;
}
