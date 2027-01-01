// The student's status pill as a dropdown. Tap it → pick a status, or (below a line) the chapter's
// other actions: Hide (built-in chapters) or Rename / Delete (the student's own chapters).
// Closing (a pick, a tap outside, Escape), the arrow keys and opening upward come with the Astryx menu.
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@astryxdesign/core/DropdownMenu';
import { CHAPTER_STATUSES, statusInfo, unitWords } from '../../utils/syllabus.js';
import Icon from '../ui/Icon.jsx';
import StatusChip from './StatusChip.jsx';

const icon = (name) => <Icon name={name} className="h-5 w-5" />;

export default function ChapterMenu({ chapter, unit, onPick, onHide, onRename, onDelete }) {
  return (
    <DropdownMenu
      alignment="end"
      menuWidth={256}
      menuMaxHeight={420}
      renderTrigger={(props) => (
        <button
          {...props}
          type="button"
          aria-label={`${chapter.name}: ${statusInfo(chapter.status).label}. Change status`}
          // The button is 44px tall (tap target); the pill inside stays slim.
          className="flex min-h-11 shrink-0 cursor-pointer items-center rounded-full"
          data-testid="status-chip"
          data-status={chapter.status}
        >
          <StatusChip status={chapter.status} withArrow />
        </button>
      )}
    >
      <DropdownMenuRadioGroup label={`${chapter.name} status`} value={chapter.status} onChange={onPick}>
        {CHAPTER_STATUSES.map((status) => (
          <DropdownMenuRadioItem key={status.value} value={status.value} label={status.label} icon={icon(status.icon)} />
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuDivider />
      {chapter.kind === 'custom' ? (
        <>
          <DropdownMenuItem label="Rename" icon={icon('pencil')} onClick={onRename} />
          <DropdownMenuItem label="Delete" icon={icon('trash')} variant="destructive" onClick={onDelete} />
        </>
      ) : (
        <DropdownMenuItem
          label={`Hide this ${unitWords(unit).one}`}
          // whitespace-normal: the menu would cut this to one line, and the last part matters most.
          description={
            <span className="block max-w-52 whitespace-normal">Not studying it? It won&apos;t count in your progress. Supporters see it as hidden.</span>
          }
          icon={icon('eyeOff')}
          onClick={onHide}
        />
      )}
    </DropdownMenu>
  );
}
