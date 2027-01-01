// A number to type in the mock test form. It hands over the TEXT that's in the box (utils/mockTestForm.js
// checks it), so an empty box stays empty and the total can be counted while typing. Astryx's own
// NumberInput only reports a number, after you leave the box.
// type="number": phones then show a keyboard that has a minus sign too (negative marking).
import { TextInput } from '@astryxdesign/core/TextInput';

export default function NumberBox({ error, ...props }) {
  return <TextInput type="number" step="any" status={error ? { type: 'error', message: error } : undefined} {...props} />;
}
