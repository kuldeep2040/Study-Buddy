// Small line icons drawn as inline SVG (no icon library needed). They use `currentColor`,
// so they take the text colour of whatever they're inside.
const PATHS = {
  home: <path d="M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9" />,
  stats: <path d="M5 20V10M10 20V4M15 20v-7M20 20v-4" />,
  // a clipboard with a tick: mock tests
  tests: <path d="M9 4h6v3H9zM9 5.5H6.5A1.5 1.5 0 0 0 5 7v12.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V7a1.5 1.5 0 0 0-1.5-1.5H15M9 14l2 2 4-4" />,
  // an open book: the syllabus
  syllabus: <path d="M12 6.5C10.2 5.2 7.4 4.6 4 5v13c3.4-.4 6.2.2 8 1.5m0-13c1.8-1.3 4.6-1.9 8-1.5v13c-3.4-.4-6.2.2-8 1.5m0-13v13" />,
  revise: <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" />,
  settings: (
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" />
  ),
  // a graduation cap: "I'm a student"
  cap: <path d="M12 5 2.5 9.5 12 14l9.5-4.5L12 5ZM6.5 11.5V16c1.4 1.3 3.3 2 5.5 2s4.1-.7 5.5-2v-4.5M21.5 9.5V15" />,
  students: <path d="M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 20v-1a4 4 0 0 0-3-3.87M16 4.13a3.5 3.5 0 0 1 0 6.75" />,
  info: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5M12 8h.01" />,
  send: <path d="M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  back: <path d="m15 6-6 6 6 6" />,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  sun: <path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />,
  invite: <path d="M15 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M8.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM19 8v6M22 11h-6" />,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  pause: <path d="M9 5v14M15 5v14" />,
  play: <path d="M7 5.5v13l11-6.5-11-6.5Z" />,
  stop: <path d="M6 6h12v12H6z" />,
  search: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4" />,
  grip: <path d="M5 8h14M5 12h14M5 16h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  // show / hide a password
  eye: <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
  eyeOff: <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4 4l16 16" />,
  flame: <path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-3-1.6-4.9-3.2-6.7C13.9 6.2 12.9 4.9 12.8 3c-2.6 1.3-4.3 3.8-4.1 6.7-.9-.4-1.5-1.2-1.7-2.2-1 1.7-1.5 4.3-1.5 7A6.5 6.5 0 0 0 12 21Z" />,
  calendar: <path d="M5 6h14v14H5zM5 10.5h14M9 3.5V7M15 3.5V7" />,
  bolt: <path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12L13 3Z" />,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  thumb: <path d="M7.5 10.5v9H4v-9h3.5ZM7.5 10.5 11.5 3.5c1.5 0 2.3 1.1 2 2.5l-.7 3.5h5.4c1.3 0 2.2 1.2 1.9 2.4l-1.5 6c-.2.9-1 1.6-1.9 1.6H7.5" />,
  pencil: <path d="M4.5 19.5 5.5 15 15.5 5l3.5 3.5L9 18.5l-4.5 1ZM13 7.5l3.5 3.5" />,
  flag: <path d="M6 21V4.5M6 5h11.5L15 9l2.5 4H6" />,
  circle: <path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" />,
  trash: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 10.5v5.5M14 10.5v5.5" />,
  lock: <path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />,
  clock: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 2" />,
  trophy: <path d="M8 4h8v6a4 4 0 0 1-8 0V4ZM8 6H4.5c0 3 1.3 4.5 3.7 4.7M16 6h3.5c0 3-1.3 4.5-3.7 4.7M12 14v3.5M8.5 20h7M12 17.5c-1.5 0-2.5 1-2.5 2.5h5c0-1.5-1-2.5-2.5-2.5Z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  // a speech bubble: replies
  chat: <path d="M4.5 5h15v11.5H12L7.5 20.5v-4h-3V5Z" />,
  bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2ZM10 21h4" />,
  bellOff: <path d="M6 11v5.5l-1.5 2h13M8.2 6.400A6 6 0 0 1 18 11v4M10 21h4M3.500 3.500l17 17" />,
  person: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5a7.5 7.5 0 0 1 15 0" />,
  logout: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />,
};

export default function Icon({ name, className = 'h-6 w-6' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
