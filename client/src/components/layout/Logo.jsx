// The Study Buddy logo (mark + name), in the version that fits light or dark.
// The files are the owner's logos from public/Logos without the coloured box behind them.
// - normal: the top bar and the first-time setup
// - withTagline: adds "Study together, even apart" below the name. Only where the logo is big
//   (login / signup / forgot password): in the slim top bar that line would be too small to read.
import { useTheme } from '../../hooks/useTheme.js';

const NORMAL = {
  light: '/Logos/app/logo-light.svg',
  dark: '/Logos/app/logo-dark.svg',
  alt: 'Study Buddy',
  width: 891,
  height: 210,
};
const TAGLINE = {
  light: '/Logos/app/logo-tagline-light.svg',
  dark: '/Logos/app/logo-tagline-dark.svg',
  alt: 'Study Buddy: Study together, even apart',
  width: 891,
  height: 210,
};

/** className sets the size (a height like "h-9", or a width): the other side follows. */
export default function Logo({ withTagline = false, className }) {
  const { mode } = useTheme();
  const logo = withTagline ? TAGLINE : NORMAL;
  return <img src={logo[mode]} alt={logo.alt} width={logo.width} height={logo.height} className={className} />;
}
