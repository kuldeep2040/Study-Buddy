// "0:52:01" for a running timer. All digits are equally wide, so the number doesn't wobble every second,
// but our heading font then makes the ":" just as wide. So each ":" gets its normal, narrow shape back.
export default function TimerDigits({ text }) {
  return text.split(':').map((part, index) => (
    <span key={index}>
      {index > 0 && <span className="normal-nums">:</span>}
      {part}
    </span>
  ));
}
