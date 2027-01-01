// Gives every Astryx component our theme (studyBuddyTheme.js) and the current light/dark mode, and
// makes their links change page inside the app instead of reloading it.
import { Link } from 'react-router-dom';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { useTheme } from '../hooks/useTheme.js';
import { studyBuddyTheme } from './study-buddy.js';

// Astryx says `href`, react-router says `to`.
function RouterLink({ href, ...props }) {
  return <Link to={href} {...props} />;
}

export default function ThemeProvider({ children }) {
  const { mode } = useTheme(); // the same switch as before: top bar + Settings → Appearance
  return (
    <LinkProvider component={RouterLink}>
      <Theme theme={studyBuddyTheme} mode={mode}>
        {children}
      </Theme>
    </LinkProvider>
  );
}
