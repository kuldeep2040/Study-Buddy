// A password box with an eye button to show / hide what's typed (new design).
import { useState } from 'react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { InputGroup } from '@astryxdesign/core/InputGroup';
import { TextInput } from '@astryxdesign/core/TextInput';
import Icon from './Icon.jsx';

export default function PasswordField({ label, error, hint, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  return (
    <InputGroup label={label} description={hint} status={error ? { type: 'error', message: error } : undefined}>
      <TextInput
        label="" // the group around it already says the label; with both, a screen reader reads it twice
        isLabelHidden
        status={error ? { type: 'error' } : undefined} // red border; the message itself is on the group
        type={visible ? 'text' : 'password'}
        controlClassName="[&_input::-ms-reveal]:hidden" // Edge has its own eye button; ours is enough
        // A visible password is a normal text box, so tell the phone keyboard not to "help".
        autoCapitalize="none"
        hasAutoCorrect={false}
        hasSpellCheck={false}
        {...inputProps}
      />
      <IconButton
        label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
        onClick={() => setVisible((now) => !now)}
        onMouseDown={(event) => event.preventDefault()} // keep the cursor (and phone keyboard) in the box
        icon={<Icon name={visible ? 'eyeOff' : 'eye'} className="h-5 w-5" />}
      />
    </InputGroup>
  );
}
