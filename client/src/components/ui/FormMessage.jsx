// What happened after a tap on Save: "Saved", or what went wrong. Nothing while there's no text.
import { Banner } from '@astryxdesign/core/Banner';

export default function FormMessage({ tone = 'error', text }) {
  if (!text) return null;
  return <Banner role={tone === 'error' ? 'alert' : 'status'} status={tone} title={text} />;
}
