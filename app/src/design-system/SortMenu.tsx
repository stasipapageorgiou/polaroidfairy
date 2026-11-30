import { useId, useRef } from 'react';
import { SORT_OPTIONS, type SortOption } from '../services/gallery/sort';
import './SortMenu.css';

/** The Sort button and its menu: Newest, Oldest, Recently added. The current choice shows a checkmark. */
export function SortMenu({ value, onChange }: { value: SortOption; onChange: (v: SortOption) => void }) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const current = SORT_OPTIONS.find((o) => o.value === value)!;

  return (
    <>
      <button type="button" className="sort-button" popoverTarget={id} aria-haspopup="menu">
        <span className="visually-hidden">Sort by </span>
        <span aria-hidden="true">Sort: </span>
        {current.label}
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      <div ref={menu} id={id} popover="auto" className="sort-menu" role="menu" aria-label="Sort Polaroids">
        {SORT_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="menuitemradio"
            aria-checked={o.value === value}
            className="sort-menu__item"
            onClick={() => {
              onChange(o.value);
              menu.current?.hidePopover();
            }}
          >
            <svg className="sort-menu__check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {o.label}
          </button>
        ))}
      </div>
    </>
  );
}
