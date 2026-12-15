import { useEffect, useId, useRef, useState } from 'react';

// فقط یک دراپ‌داون در کل صفحه باز می‌ماند
const selectListeners = new Set();
let openSelectId = null;

function notifySelectOpen(id) {
  openSelectId = id;
  selectListeners.forEach((listener) => listener(id));
}

function notifySelectClosed(id) {
  if (openSelectId === id) openSelectId = null;
}

function Chevron() {
  return (
    <svg
      className="select-chevron"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export default function Select({
  value,
  onChange,
  options = [],
  placeholder = 'انتخاب کنید',
  disabled = false,
  className = '',
  id,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const generatedId = useId();
  const selectId = id || generatedId;

  const normalized = options.map((option) =>
    typeof option === 'object' ? option : { value: option, label: option },
  );
  const selected = normalized.find((option) => String(option.value) === String(value ?? ''));
  const display = selected ? selected.label : placeholder;

  useEffect(() => {
    const listener = (openId) => {
      if (openId !== generatedId) setOpen(false);
    };
    selectListeners.add(listener);
    return () => {
      selectListeners.delete(listener);
      notifySelectClosed(generatedId);
    };
  }, [generatedId]);

  useEffect(() => {
    if (!open) return undefined;
    setHighlight(
      Math.max(normalized.findIndex((option) => String(option.value) === String(value ?? '')), 0),
    );

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        notifySelectClosed(generatedId);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || !menuRef.current) return;
    menuRef.current.querySelector('.custom-select-option.highlighted')?.scrollIntoView({ block: 'nearest' });
  }, [highlight, open]);

  function choose(option) {
    onChange?.(option.value);
    setOpen(false);
    notifySelectClosed(generatedId);
  }

  function toggleOpen() {
    if (disabled) return;
    if (open) {
      setOpen(false);
      notifySelectClosed(generatedId);
    } else {
      setOpen(true);
      notifySelectOpen(generatedId);
    }
  }

  function onKeyDown(event) {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (normalized[highlight]) choose(normalized[highlight]);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      else setHighlight((current) => Math.min(current + 1, normalized.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      else setHighlight((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Escape') {
      setOpen(false);
      notifySelectClosed(generatedId);
    } else if (event.key === 'Home') {
      setHighlight(0);
    } else if (event.key === 'End') {
      setHighlight(normalized.length - 1);
    }
  }

  return (
    <div
      ref={rootRef}
      className={`custom-select ${open ? 'open' : ''} ${disabled ? 'disabled' : ''} ${className}`.trim()}
    >
      <button
        type="button"
        id={selectId}
        className="custom-select-trigger"
        onClick={toggleOpen}
        onKeyDown={onKeyDown}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className={selected ? '' : 'placeholder'}>{display}</span>
        <Chevron />
      </button>

      {open ? (
        <ul ref={menuRef} className="custom-select-menu" role="listbox" aria-labelledby={selectId}>
          {normalized.length === 0 ? (
            <li className="custom-select-empty">گزینه‌ای وجود ندارد</li>
          ) : (
            normalized.map((option, index) => {
              const isSelected = String(option.value) === String(value ?? '');
              return (
                <li
                  key={`${option.value}-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  className={`custom-select-option ${isSelected ? 'selected' : ''} ${
                    index === highlight ? 'highlighted' : ''
                  }`}
                  onMouseEnter={() => setHighlight(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  <span>{option.label}</span>
                  {isSelected ? <span className="check">✓</span> : null}
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}
