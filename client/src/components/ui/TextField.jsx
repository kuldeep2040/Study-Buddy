// A labelled input with an optional hint and error message underneath.
// A password field (type="password") also gets an eye button to show / hide what's typed.
import { useId, useState } from 'react';
import Icon from './Icon.jsx';

// A visible password is a normal text box, so tell the phone keyboard not to "help":
// no capital first letter, no autocorrect, no spell check.
const PASSWORD_PROPS = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false };

export default function TextField({ label, error, hint, type = 'text', className = '', ...inputProps }) {
  const id = useId(); // unique id so <label> is connected to its <input> (accessibility)
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-soft">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`block min-h-11 w-full rounded-xl border bg-surface text-base text-ink shadow-sm
            placeholder:text-faint focus:outline-none focus:ring-2
            ${isPassword ? 'pl-3.5 pr-12 [&::-ms-reveal]:hidden' : 'px-3.5'}
            ${error ? 'border-danger focus:ring-danger-line' : 'border-line focus:border-accent focus:ring-brand-line'}`}
          {...(isPassword ? PASSWORD_PROPS : {})}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button" // not "submit": tapping the eye must not send the form
            onClick={() => setVisible((now) => !now)}
            onMouseDown={(event) => event.preventDefault()} // keep the cursor (and phone keyboard) in the input
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-xl text-muted
              hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Icon name={visible ? 'eyeOff' : 'eye'} className="h-5 w-5" />
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
