// "Score trend": a card with a hand-drawn SVG line chart (no chart library). Percent, not marks, so tests out
// of different totals can be compared. Points are evenly spaced, oldest → newest (the last 20).
// The overall line is blue; tapping a subject chip adds that subject's line in its own colour.
import { useMemo, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import { subjectColor } from '../../utils/subjectColors.js';
import { chronological, formatPercent, percentRange, shortDay, subjectsInTests } from '../../utils/mockTests.js';

const MAX_POINTS = 20;
const W = 320;
const H = 180;
const PAD = { left: 36, right: 12, top: 20, bottom: 26 };
const LINE = 'var(--color-icon-accent)'; // the overall line

function linePath(points) {
  return points.map((point, i) => `${i === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
}

export default function ScoreGraph({ tests }) {
  const [shown, setShown] = useState([]); // subject names whose lines are on
  // Sorting up to 300 tests: only redone when the list itself changes, not on every chip tap.
  const ordered = useMemo(() => chronological(tests).slice(-MAX_POINTS), [tests]);
  const subjects = useMemo(() => subjectsInTests(ordered), [ordered]);
  const activeSubjects = shown.filter((name) => subjects.includes(name));

  const subjectPercents = activeSubjects.flatMap((name) =>
    ordered.flatMap((test) => test.subjects.filter((item) => item.subject.toLowerCase() === name.toLowerCase()).map((item) => item.percent)),
  );
  const { min, max } = percentRange([...ordered.map((test) => test.percent), ...subjectPercents]);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (index) => (ordered.length === 1 ? PAD.left + plotW / 2 : PAD.left + (index / (ordered.length - 1)) * plotW);
  const y = (percent) => PAD.top + ((max - percent) / (max - min)) * plotH;
  const ticks = [min, ...[0, 25, 50, 75, 100].filter((tick) => tick > min)];

  const overall = ordered.map((test, index) => ({ x: x(index), y: y(test.percent), test }));
  const subjectLines = activeSubjects.map((name) => ({
    name,
    color: subjectColor(name),
    points: ordered.flatMap((test, index) => {
      const item = test.subjects.find((s) => s.subject.toLowerCase() === name.toLowerCase());
      return item ? [{ x: x(index), y: y(item.percent) }] : [];
    }),
  }));
  const last = overall.at(-1);
  // One date label when every point is on the same day (or there's only one test).
  const sameDay = ordered.length > 0 && ordered[0].date === ordered.at(-1).date;
  const toggle = (name) => setShown((current) => (current.includes(name) ? current.filter((n) => n !== name) : [...current, name]));

  return (
    <Card>
      <VStack gap={2}>
        <Heading level={2}>Score trend</Heading>
        <figure data-testid="score-graph">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Mock test scores over time, in percent">
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--color-border)" strokeWidth="1" strokeDasharray={tick === 0 ? undefined : '3 4'} />
                <text x={PAD.left - 6} y={y(tick) + 4} textAnchor="end" fontSize="11.5" fill="var(--color-text-secondary)">
                  {tick}%
                </text>
              </g>
            ))}

            {subjectLines.map((line) => (
              <g key={line.name} data-line={line.name}>
                {line.points.length > 1 && <path d={linePath(line.points)} fill="none" stroke={line.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
                {line.points.map((point, i) => (
                  <circle key={i} cx={point.x} cy={point.y} r="2.75" fill={line.color} />
                ))}
              </g>
            ))}

            {overall.length > 1 && <path d={linePath(overall)} fill="none" stroke={LINE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
            {overall.map((point, i) => (
              <circle key={point.test.id} cx={point.x} cy={point.y} r={i === overall.length - 1 ? 5 : 3.5} fill={i === overall.length - 1 ? LINE : 'var(--color-background-card)'} stroke={LINE} strokeWidth="2">
                <title>{`${point.test.name}: ${formatPercent(point.test.percent)}`}</title>
              </circle>
            ))}
            {/* the stroke = an edge in the card's colour, so a line behind the number doesn't cross it out */}
        {last && (
              <text x={Math.min(last.x, W - PAD.right - 4)} y={Math.max(last.y - 10, 11)} textAnchor={ordered.length === 1 ? 'middle' : 'end'} fontSize="14" fontWeight="700" fontFamily="var(--font-family-heading)" stroke="var(--color-background-card)" strokeWidth="4" paintOrder="stroke" fill="var(--color-text-accent)">
                {formatPercent(last.test.percent)}
              </text>
            )}

            {ordered.length > 0 && (
              <>
                <text x={sameDay ? W / 2 : x(0)} y={H - 6} textAnchor={sameDay ? 'middle' : 'start'} fontSize="11.5" fill="var(--color-text-secondary)">
                  {shortDay(ordered[0].date)}
                </text>
                {!sameDay && (
                  <text x={x(ordered.length - 1)} y={H - 6} textAnchor="end" fontSize="11.5" fill="var(--color-text-secondary)">
                    {shortDay(ordered.at(-1).date)}
                  </text>
                )}
              </>
            )}
          </svg>

          {ordered.length === 1 && <p className="mt-1 text-center text-sm text-(--color-text-secondary)">Add another test to see your progress line.</p>}
          {tests.length > MAX_POINTS && <p className="mt-1 text-center text-sm text-(--color-text-secondary)">Showing your last {MAX_POINTS} tests.</p>}

          {subjects.length > 0 && (
            <div role="group" className="mt-3 flex flex-wrap items-center gap-2" aria-label="Subject lines">
              <span className="mr-1 flex items-center gap-1.5 text-sm font-semibold">
                <span className="h-1 w-4 rounded-full bg-(--color-icon-accent)" aria-hidden="true" /> Overall
              </span>
              {subjects.map((name) => {
                const on = activeSubjects.includes(name);
                const color = subjectColor(name);
                return (
                  // On: a ring in the colour of its line, and the dot becomes a piece of that line.
                  <Button
                    key={name}
                    size="sm"
                    variant="chip"
                    aria-pressed={on}
                    onClick={() => toggle(name)}
                    style={on ? { boxShadow: `inset 0 0 0 2px ${color}` } : undefined}
                    label={name}
                    icon={<span className={`rounded-full ${on ? 'h-1 w-4' : 'h-2 w-2'}`} style={{ backgroundColor: color }} aria-hidden="true" />}
                  />
                );
              })}
            </div>
          )}

          <figcaption className="sr-only">{ordered.map((test) => `${test.name}, ${shortDay(test.date)}: ${formatPercent(test.percent)}`).join('; ')}</figcaption>
        </figure>
      </VStack>
    </Card>
  );
}
