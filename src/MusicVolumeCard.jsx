import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, X } from 'lucide-react';

export default function MusicVolumeCard({ track, onAction, onClose, textColor, bgColor }) {
  const [volume, setVolume] = useState(Math.round((track.volume ?? 0) * 100));
  const [position, setPosition] = useState(null);
  const dragging = useRef(false);
  const pending = useRef(null);
  const sending = useRef(false);
  const timer = useRef(null);
  const card = useRef(null);
  const trackId = useRef(track.id);
  useEffect(() => { if (!dragging.current && !sending.current && pending.current === null) setVolume(Math.round((track.volume ?? 0) * 100)); }, [track.volume]);
  useEffect(() => { if (track.id !== trackId.current) onClose(); }, [track.id, onClose]);
  useLayoutEffect(() => {
    const update = () => {
      const island = document.getElementById('Island');
      if (!island) return;
      const box = island.getBoundingClientRect();
      const width = 78, height = 194, gap = 8;
      const left = box.right + width + gap <= window.innerWidth ? box.right + gap : Math.max(0, box.left - width - gap);
      const top = Math.max(8, Math.min(box.top + (box.height - height) / 2, window.innerHeight - height - 8));
      setPosition({ left, top });
      requestAnimationFrame(() => window.dispatchEvent(new Event('codedock-volume-shape')));
    };
    update();
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('resize', update); requestAnimationFrame(() => window.dispatchEvent(new Event('codedock-volume-shape'))); };
  }, []);
  useEffect(() => {
    const outside = event => { if (!card.current?.contains(event.target) && !event.target.closest?.('[data-music-volume-trigger]')) onClose(); };
    const keyboard = event => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } };
    const blur = () => onClose();
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', keyboard, true);
    window.addEventListener('blur', blur);
    return () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', keyboard, true); window.removeEventListener('blur', blur); clearTimeout(timer.current); };
  }, [onClose]);
  const flush = async () => {
    if (sending.current || pending.current === null) return;
    sending.current = true;
    const next = pending.current;
    pending.current = null;
    try { await onAction('volume', next / 100); }
    finally { sending.current = false; if (pending.current !== null) flush(); }
  };
  const change = event => {
    const next = Number(event.target.value);
    setVolume(next);
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 80);
  };
  if (!position) return null;
  return createPortal(<motion.div id="music-volume-card" ref={card} className="music-volume-card" style={{ ...position, '--island-bg-color': bgColor, '--island-text-color': textColor }}
    initial={{ opacity: 0, scaleX: .75, scaleY: .8 }} animate={{ opacity: 1, scaleX: 1, scaleY: 1 }} exit={{ opacity: 0, scaleX: .75, scaleY: .8 }} transition={{ type: 'spring', stiffness: 370, damping: 17, mass: .8 }}
    onAnimationComplete={() => window.dispatchEvent(new Event('codedock-volume-shape'))} onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>
    <button className="music-volume-close" type="button" aria-label="Fechar volume" onClick={onClose}><X size={14} /></button>
    {volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
    <span className="music-volume-label">Música</span>
    {track.canVolume ? <>
      <input aria-label="Volume da música" type="range" min="0" max="100" step="1" value={volume} style={{ '--volume-level': `${volume}%` }} onPointerDown={() => { dragging.current = true; }} onPointerUp={() => { dragging.current = false; clearTimeout(timer.current); flush(); }} onPointerCancel={() => { dragging.current = false; }} onChange={change} />
      <span className="music-volume-value">{volume}%</span>
    </> : <span className="music-volume-unavailable">Volume indisponível. Feche outras abas com áudio e tente novamente.</span>}
  </motion.div>, document.body);
}
