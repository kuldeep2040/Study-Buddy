// Round "RT" avatar (your initials) in the top bar. Tap → a small menu with your name,
// Settings + "Invite a supporter" (students: Settings isn't a bottom tab for them, and the invite
// opens Settings with the code ready) and Log out.
// Closing on a tap outside / Escape, and the arrow keys, come with the Astryx menu.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@astryxdesign/core/Avatar';
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from '@astryxdesign/core/DropdownMenu';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useAuth } from '../../hooks/useAuth.js';
import Icon from '../ui/Icon.jsx';
import Spinner from '../ui/Spinner.jsx';

const icon = (name) => <Icon name={name} className="h-5 w-5" />;

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <DropdownMenu
      button={{
        label: 'Profile menu',
        variant: 'ghost',
        isIconOnly: true,
        icon: <Avatar name={user.name} size={36} tooltip={false} aria-hidden="true" />,
      }}
      hasChevron={false}
      alignment="end"
      menuWidth={256}
      header={
        <VStack paddingInline={3} paddingBlock={2}>
          <Text weight="semibold" maxLines={1}>
            {user.name}
          </Text>
          <Text type="supporting" color="secondary" maxLines={1}>
            {user.email}
          </Text>
          <Text type="supporting" color="secondary">
            {user.role === 'student' ? 'Student' : 'Supporter'} account
          </Text>
        </VStack>
      }
    >
      {user.role === 'student' && <DropdownMenuItem label="Settings" icon={icon('settings')} onClick={() => navigate('/settings')} />}
      {user.role === 'student' && (
        <DropdownMenuItem
          label="Invite a supporter"
          icon={icon('invite')}
          // `state` tells Settings to open the invite section and have a code ready.
          onClick={() => navigate('/settings', { state: { open: 'invite' } })}
        />
      )}
      {user.role === 'student' && <DropdownMenuDivider />}
      <DropdownMenuItem
        variant="destructive"
        label={loggingOut ? 'Logging out…' : 'Log out'}
        icon={loggingOut ? <Spinner className="h-5 w-5" /> : icon('logout')}
        isDisabled={loggingOut}
        hasCloseOnSelect={false}
        onClick={handleLogout}
      />
    </DropdownMenu>
  );
}
