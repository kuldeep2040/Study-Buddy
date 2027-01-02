// Round "RT" avatar (your initials) in the top bar. Tap → a small menu: your name, your profiles
// (student / supporter: switch, or add the second one), Settings + "Invite a supporter" (student
// profile: Settings isn't a bottom tab there, and the invite opens Settings with the code ready), Log out.
// Double tap → straight to the other profile, like on Instagram.
// Closing on a tap outside / Escape, and the arrow keys, come with the Astryx menu.
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@astryxdesign/core/Avatar';
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from '@astryxdesign/core/DropdownMenu';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useAuth } from '../../hooks/useAuth.js';
import { useProfileSwitch } from '../../hooks/useProfileSwitch.js';
import { PROFILE_NAME } from '../../utils/roles.js';
import Icon from '../ui/Icon.jsx';
import Spinner from '../ui/Spinner.jsx';
import AddSupporterPopup from './AddSupporterPopup.jsx';

const DOUBLE_TAP_MS = 400;
const PROFILE_ICON = { student: 'cap', supporter: 'heart' };
const ADD_TEXT = { student: 'Track your own study time', supporter: 'Cheer on a friend or sibling' };
const icon = (name) => <Icon name={name} className="h-5 w-5" />;
// The round picture of a profile; a dashed circle with + = not added yet.
const profileIcon = (name) => (
  <span
    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
      name === 'plus' ? 'border border-dashed border-(--color-border-emphasized) text-(--color-text-secondary)' : 'bg-(--color-accent) text-(--color-on-accent)'
    }`}
  >
    <Icon name={name} className="h-5 w-5" />
  </span>
);

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const { active, other, canSwitch, switchProfile } = useProfileSwitch();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [adding, setAdding] = useState(false); // the "Add supporter profile" popup
  const lastTap = useRef(0);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  }

  // The first tap opens the menu as always (no waiting to see if a second one comes). Our own clock,
  // because iPhones don't send "double click" reliably. detail 0 = keyboard: Enter twice isn't a double tap.
  function noticeDoubleTap(event) {
    if (!canSwitch || event.detail === 0 || event.target.closest('[role="menu"]')) return;
    const isSecond = event.timeStamp - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = isSecond ? 0 : event.timeStamp;
    if (isSecond) switchProfile();
  }

  function openOther() {
    if (canSwitch) switchProfile();
    else if (other === 'supporter') setAdding(true);
    else navigate('/onboarding/student');
  }

  return (
    <div className="relative touch-manipulation" onClick={noticeDoubleTap}>
      <DropdownMenu
        button={{
          label: canSwitch ? `Profile menu, ${PROFILE_NAME[active]} profile` : 'Profile menu',
          variant: 'ghost',
          isIconOnly: true,
          icon: <Avatar name={user.name} size={36} tooltip={false} aria-hidden="true" />,
        }}
        hasChevron={false}
        alignment="end"
        menuWidth={272}
        menuMaxHeight={420} // all rows at once; Astryx's own limit cuts off "Log out"
        header={
          <VStack paddingInline={3} paddingBlock={2}>
            <Text weight="semibold" maxLines={1}>
              {user.name}
            </Text>
            <Text type="supporting" color="secondary" maxLines={1}>
              {user.email}
            </Text>
          </VStack>
        }
      >
        <DropdownMenuItem
          data-testid="profile-active"
          aria-current="true"
          label={PROFILE_NAME[active]}
          description="You are here"
          className="bg-(--sb-tile)/50"
          icon={profileIcon(PROFILE_ICON[active])}
          endContent={<Icon name="check" className="h-5 w-5 text-(--color-icon-accent)" />}
        />
        <DropdownMenuItem
          data-testid="profile-other"
          label={canSwitch ? PROFILE_NAME[other] : `Add ${other} profile`}
          description={canSwitch ? 'Tap to switch' : ADD_TEXT[other]}
          icon={profileIcon(canSwitch ? PROFILE_ICON[other] : 'plus')}
          onClick={openOther}
        />
        <DropdownMenuDivider />
        {active === 'student' && <DropdownMenuItem className="min-h-11" label="Settings" icon={icon('settings')} onClick={() => navigate('/settings')} />}
        {active === 'student' && (
          <DropdownMenuItem
            className="min-h-11"
            label="Invite a supporter"
            icon={icon('invite')}
            // `state` tells Settings to open the invite section and have a code ready.
            onClick={() => navigate('/settings', { state: { open: 'invite' } })}
          />
        )}
        {active === 'student' && <DropdownMenuDivider />}
        <DropdownMenuItem
          variant="destructive"
          className="min-h-11"
          label={loggingOut ? 'Logging out…' : 'Log out'}
          icon={loggingOut ? <Spinner className="h-5 w-5" /> : icon('logout')}
          isDisabled={loggingOut}
          hasCloseOnSelect={false}
          onClick={handleLogout}
        />
      </DropdownMenu>
      {/* Which profile you're on; only for people with both. */}
      {canSwitch && (
        <span
          aria-hidden="true"
          data-testid="profile-badge"
          className="pointer-events-none absolute -right-1 -bottom-0.5 flex h-[1.125rem] w-[1.125rem] items-center justify-center rounded-full border border-(--color-border) bg-(--color-background-surface) text-(--color-icon-accent)"
        >
          <Icon name={PROFILE_ICON[active]} className="h-3 w-3" />
        </span>
      )}
      {adding && <AddSupporterPopup onClose={() => setAdding(false)} />}
    </div>
  );
}
