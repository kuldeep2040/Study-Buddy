// A full screen with one message and one button: no connection, page not found, the app crashed.
// Plain HTML on purpose: it must work when the rest of the app didn't load or is what broke, and it's
// part of the very first download, so it has to stay small.
//   action = the button or link; give it className="plain-blue-button"
export default function MessageScreen({ title, text, action, isError = false }) {
  return (
    <main className="paper flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div role={isError ? 'alert' : undefined} className="w-full max-w-md overflow-clip rounded-(--radius-container) bg-(--color-background-card) shadow-(--shadow-med)">
        <div className="main-tile border-b border-(--color-text-primary)/15 px-5 py-5 shadow-none! sm:px-8" data-testid="title-tile">
          <h1 className="font-(family-name:--font-family-heading) text-xl font-bold tracking-tight">{title}</h1>
          {text && <p className="mt-1 text-(--color-text-secondary)">{text}</p>}
        </div>
        <div className="px-5 py-6 sm:px-8">{action}</div>
      </div>
    </main>
  );
}
