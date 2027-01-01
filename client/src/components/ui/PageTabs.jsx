// A row of tabs that splits a long page into smaller parts (supporter's student page).
// Sticks under the top bar while scrolling, and scrolls sideways if the labels don't fit; the open tab
// is always in view. The arrow keys move between the tabs.
import { Tab, TabList } from '@astryxdesign/core/TabList';

export default function PageTabs({ label, tabs, value, onChange, idPrefix }) {
  return (
    <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 bg-(--color-background-body)">
      <TabList role="tablist" aria-label={label} value={value} onChange={onChange} hasDivider>
        {tabs.map((tab) => (
          <Tab key={tab.value} id={`${idPrefix}-tab-${tab.value}`} value={tab.value} label={tab.label} panelId={`${idPrefix}-panel`} />
        ))}
      </TabList>
    </div>
  );
}
