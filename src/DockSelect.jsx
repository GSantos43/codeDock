import { Children, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export default function DockSelect({ value, onChange, children, disabled = false, 'aria-label': ariaLabel }) {
  const options = Children.toArray(children).filter(child => child?.type === 'option').map(child => ({
    value: String(child.props.value ?? child.props.children), label: child.props.children, disabled: child.props.disabled,
  }));
  const selected = options.findIndex(option => option.value === String(value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState(null);
  const [fieldLabel, setFieldLabel] = useState('');
  const trigger = useRef(null);
  const menu = useRef(null);
  const id = useId().replace(/:/g, '');
  const island = trigger.current?.closest('#Island');

  useLayoutEffect(() => {
    setFieldLabel(trigger.current?.closest('.settings-row')?.querySelector('.settings-label')?.textContent || '');
  }, []);

  const close = () => { setOpen(false); setPosition(null); };
  const show = () => {
    if (disabled || !trigger.current) return;
    const root = trigger.current.closest('#Island');
    if (!root) return;
    const box = root.getBoundingClientRect();
    const anchor = trigger.current.getBoundingClientRect();
    const scaleX = box.width / root.offsetWidth || 1;
    const scaleY = box.height / root.offsetHeight || 1;
    const left = (anchor.left - box.left) / scaleX;
    const top = (anchor.top - box.top) / scaleY;
    const width = Math.min(Math.max(anchor.width / scaleX, 150), root.offsetWidth - 24);
    const height = Math.min(options.length * 34 + 12, 210);
    const below = root.offsetHeight - (top + anchor.height / scaleY) - 10;
    const above = top - 10;
    const placeBelow = below >= Math.min(height, 75) || below >= above;
    const available = Math.max(45, placeBelow ? below : above);
    const maxHeight = Math.min(height, available);
    setPosition({ left: Math.max(12, Math.min(left + anchor.width / scaleX - width, root.offsetWidth - width - 12)), top: placeBelow ? top + anchor.height / scaleY + 5 : Math.max(8, top - maxHeight - 5), width, maxHeight });
    setActive(selected >= 0 && !options[selected]?.disabled ? selected : Math.max(0, options.findIndex(option => !option.disabled)));
    setOpen(true);
  };
  const choose = index => {
    const option = options[index];
    if (!option || option.disabled) return;
    if (option.value !== String(value)) onChange?.({ target: { value: option.value } });
    close();
    trigger.current?.focus();
  };
  const move = (start, step) => {
    for (let n = 1; n <= options.length; n++) {
      const next = (start + step * n + options.length * 2) % options.length;
      if (!options[next].disabled) return next;
    }
    return start;
  };
  const keydown = event => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(event.key)) event.stopPropagation();
    if (event.key === 'Escape' && open) { event.preventDefault(); close(); return; }
    if (event.key === 'Tab') { close(); return; }
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (!open) show();
      else if (event.key === 'Enter' || event.key === ' ') choose(active);
      else setActive(current => move(current, event.key === 'ArrowDown' ? 1 : -1));
    } else if (open && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      setActive(event.key === 'Home' ? move(-1, 1) : move(0, -1));
    }
  };
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!trigger.current?.contains(event.target) && !menu.current?.contains(event.target)) close(); };
    const scroll = event => { if (!menu.current?.contains(event.target)) close(); };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', close); };
  }, [open]);
  useEffect(() => { if (open) menu.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [active, open]);

  return <>
    <button ref={trigger} type="button" className="dock-select" role="combobox" aria-label={ariaLabel || fieldLabel || 'Selecionar opção'} aria-expanded={open} aria-controls={open ? `${id}-list` : undefined} aria-activedescendant={open ? `${id}-option-${active}` : undefined} aria-haspopup="listbox" disabled={disabled} onClick={() => open ? close() : show()} onKeyDown={keydown}>
      <span>{options[selected]?.label ?? options[0]?.label ?? 'Selecionar'}</span><ChevronDown size={15} className={open ? 'dock-select-chevron open' : 'dock-select-chevron'} />
    </button>
    {open && island && position && createPortal(<div ref={menu} id={`${id}-list`} role="listbox" aria-label={ariaLabel || fieldLabel || 'Opções'} className="dock-select-menu" style={position} onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()} onWheel={event => event.stopPropagation()}>
      {options.map((option, index) => <div key={`${option.value}-${index}`} id={`${id}-option-${index}`} data-index={index} role="option" aria-selected={index === selected} aria-disabled={option.disabled || undefined} className={`dock-select-option${index === active ? ' active' : ''}${option.disabled ? ' disabled' : ''}`} onMouseEnter={() => !option.disabled && setActive(index)} onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}><span>{option.label}</span>{index === selected && <Check size={14} />}</div>)}
    </div>, island)}
  </>;
}
