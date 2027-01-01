// Moon/sun button in the top bar: switches between light and dark (and remembers it on this device).
// Settings → Appearance also offers "Auto" (follow the phone).
import { IconButton } from '@astryxdesign/core/IconButton';
import { useTheme } from '../../hooks/useTheme.js';
import Icon from '../ui/Icon.jsx';

export default function ThemeToggle() {
  const { mode, toggle } = useTheme();
  const label = `Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`;
  return <IconButton variant="ghost" onClick={toggle} label={label} tooltip={label} icon={<Icon name={mode === 'dark' ? 'sun' : 'moon'} className="h-5 w-5" />} />;
}
