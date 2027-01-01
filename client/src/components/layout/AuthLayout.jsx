// The centered frame used by the Login, Signup and Forgot password pages: the logo, then the card.
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { preloadPages } from '../../utils/lazyPage.js';
import Logo from './Logo.jsx';
import TitleCard from './TitleCard.jsx';

export default function AuthLayout({ title, subtitle, children, footer }) {
  useEffect(() => preloadPages('guest'), []); // so the links between these pages open at once

  return (
    <div className="paper min-h-dvh">
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
        <Link to="/login" className="mx-auto mb-5 rounded-lg">
          <Logo withTagline className="h-auto w-72" />
        </Link>

        <TitleCard title={title} subtitle={subtitle}>
          {children}
        </TitleCard>

        {footer && <p className="mt-4 text-center text-(--color-text-secondary)">{footer}</p>}
      </main>
    </div>
  );
}
