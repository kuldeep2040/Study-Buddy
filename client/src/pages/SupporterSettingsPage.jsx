// Supporter settings: appearance, account (change password) + where Telegram lives.
// Log out is in the top bar (profile menu).
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import { useTheme } from '../hooks/useTheme.js';
import { useAuth } from '../hooks/useAuth.js';
import ChangePasswordForm from '../components/settings/ChangePasswordForm.jsx';
import AppearanceSettings from '../components/settings/AppearanceSettings.jsx';
import SettingsSection, { SettingsGroup } from '../components/settings/SettingsSection.jsx';
import Icon from '../components/ui/Icon.jsx';

const THEME_LABEL = { auto: 'Auto (follows your device)', light: 'Light', dark: 'Dark' };

export default function SupporterSettingsPage() {
  const { preference } = useTheme();
  const { user } = useAuth();
  return (
    <VStack gap={4}>
      <Heading level={1}>Settings</Heading>
      <SettingsGroup>
        <SettingsSection icon="sun" title="Appearance" summary={THEME_LABEL[preference]}>
          <AppearanceSettings />
        </SettingsSection>
        <section className="flex gap-3 px-4 py-4">
          <Icon name="send" className="h-6 w-6 shrink-0 text-(--color-icon-secondary)" />
          <div className="grid min-w-0 gap-0.5">
            <h2 className="font-semibold">Telegram updates</h2>
            <p className="text-sm text-(--color-text-secondary)">
              Connect or disconnect Telegram on each student&apos;s page (Students → tap a student). Once connected, it&apos;s
              reused for students you link later.
            </p>
          </div>
        </section>
        <SettingsSection icon="person" title="Account" summary={`${user?.email ?? ''}\u00a0· Change password`}>
          <ChangePasswordForm email={user?.email} />
        </SettingsSection>
      </SettingsGroup>
    </VStack>
  );
}
