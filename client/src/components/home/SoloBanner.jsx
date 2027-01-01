// "You're studying solo" — shown while no supporter is linked. "Not today" hides it until
// tomorrow on THIS device (saved in localStorage with today's date).
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { todayIst } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

const KEY = 'studybuddy:soloBannerDismissedOn';

function dismissedToday() {
  try {
    return localStorage.getItem(KEY) === todayIst();
  } catch {
    return false; // storage blocked → just show the banner
  }
}

export default function SoloBanner() {
  const [hidden, setHidden] = useState(dismissedToday);
  if (hidden) return null;

  function dismiss() {
    try {
      localStorage.setItem(KEY, todayIst());
    } catch {
      /* ignore */
    }
    setHidden(true);
  }

  return (
    <Card>
      <HStack gap={3}>
        <Icon name="invite" className="mt-0.5 h-6 w-6 shrink-0 text-(--color-icon-accent)" />
        <VStack gap={3}>
          <VStack>
            <Text weight="semibold">You&apos;re studying solo.</Text>
            <Text color="secondary">Invite a supporter to stay accountable.</Text>
          </VStack>
          <HStack gap={2} wrap="wrap">
            <Button href="/settings" label="Invite someone" />
            <Button variant="ghost" onClick={dismiss} label="Not today" />
          </HStack>
        </VStack>
      </HStack>
    </Card>
  );
}
