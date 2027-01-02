// The frame around every logged-in page: a slim top bar (logo · boosts · light/dark · profile menu), the
// page content, and a bottom tab bar (like a phone app). The tabs follow the PAGE: under /supporter
// the supporter ones, elsewhere the student ones (one account can have both, see utils/roles.js).
import { Fragment, Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import BoostsProvider from '../../context/BoostsProvider.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import BoostBell from '../boosts/BoostBell.jsx';
import Icon from '../ui/Icon.jsx';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import ProfileNote from './ProfileNote.jsx';
import Spinner from '../ui/Spinner.jsx';
import { preloadPages } from '../../utils/lazyPage.js';
import { profileOfPath, profilesOf, rememberProfile } from '../../utils/roles.js';

const TABS_BY_ROLE = {
  student: [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/stats', label: 'Stats', icon: 'stats' },
    { to: '/syllabus', label: 'Syllabus', icon: 'syllabus' },
    { to: '/revise', label: 'Revise', icon: 'revise' },
    { to: '/tests', label: 'Tests', icon: 'tests' }
    // Settings is in the profile menu (avatar) for students (owner, 2026-12-17).
  ],
  supporter: [
    { to: '/supporter', label: 'Students', icon: 'students', end: true, alsoActiveFor: '/supporter/students' },
    { to: '/supporter/settings', label: 'Settings', icon: 'settings' },
  ],
};

export default function AppLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const profile = profileOfPath(pathname);
  const tabs = TABS_BY_ROLE[profile];
  // Everyone who studies gets boosts, on every page, also while looking at their supporter profile.
  const isStudent = profilesOf(user).includes('student');
  const Frame = isStudent ? BoostsProvider : Fragment;

  useEffect(() => preloadPages(profile), [profile]); // so the other tabs open at once
  useEffect(() => rememberProfile(user, profile), [user, profile]); // the app opens here next time

  return (
    <Frame>
      <div className="paper min-h-dvh">
        <header className="sticky top-0 z-20 border-b border-(--color-border) bg-(--color-background-surface) pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-14 max-w-xl items-center gap-1 px-4">
            <Link to={tabs[0].to} className="-ml-0.5 flex min-h-11 items-center rounded-lg">
              <Logo className="h-9 w-auto max-w-none" />
            </Link>
            <div className="-mr-1 ml-auto flex items-center">
              {isStudent && <BoostBell />}
              <ThemeToggle />
              <ProfileMenu />
            </div>
          </div>
        </header>

        {/* pb-28 leaves room so the last card isn't hidden behind the tab bar */}
        <main className="mx-auto max-w-xl px-4 pt-4 pb-28">
          {/* While a page is being fetched, the bars stay and only this part waits. */}
          <Suspense
            fallback={
              <div role="status" aria-label="Loading" className="flex justify-center py-24 text-(--color-icon-accent)">
                <Spinner />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>

        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-(--color-border) bg-(--color-background-surface) pb-[env(safe-area-inset-bottom)]"
        >
          <ul className="mx-auto flex max-w-xl">
            {tabs.map((tab) => (
              <li key={tab.to} className="flex-1">
                <NavLink
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) => {
                    const active = isActive || (tab.alsoActiveFor && pathname.startsWith(tab.alsoActiveFor));
                    return `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors focus-visible:-outline-offset-4 ${
                      active ? 'text-(--color-text-accent)' : 'text-(--color-text-secondary) hover:text-(--color-text-primary)'
                    }`;
                  }}
                >
                  <Icon name={tab.icon} className="h-5 w-5" />
                  {tab.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <ProfileNote />
      </div>
    </Frame>
  );
}
