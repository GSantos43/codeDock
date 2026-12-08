import DockSelect from "./DockSelect.jsx";
import MusicVolumeCard from './MusicVolumeCard.jsx';
import { AnimatePresence } from 'framer-motion';
import { Music, Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';

const time = seconds => `${Math.floor((seconds || 0) / 60)}:${String(Math.floor((seconds || 0) % 60)).padStart(2, '0')}`;

export default function MediaPlayerTab({ media, selected, onSelect, onAction, message, color, background, volumeOpen, onToggleVolume, onCloseVolume }) {
  const track = media.track;
  return <section className="music-tab" style={{ color }} aria-label="Player de música">
    <div className="music-heading">
      <span><Music size={15} /> Música</span>
      {media.players.length > 0 && <DockSelect aria-label="Aplicativo de música" value={selected || ''} onChange={event => onSelect(event.target.value)}>
        <option value="">Automático</option>
        {media.players.map(player => <option key={player.id} value={player.id}>{player.source}</option>)}
      </DockSelect>}
    </div>
    {!track ? <div className="music-empty">
      <Music size={24} />
      <strong>{media.error ? 'Player indisponível' : 'Nenhuma música em reprodução'}</strong>
      <span>{media.error || 'Abra o Spotify ou reproduza uma música no navegador.'}</span>
    </div> : <div className="music-content">
      {track.artwork_url ? <img className="music-cover" src={track.artwork_url} alt="Capa do álbum" onError={event => { event.currentTarget.style.visibility = 'hidden'; }} />
        : <div className="music-cover music-cover-empty"><Music size={28} /></div>}
      <div className="music-detail">
        <strong title={track.name}>{track.name}</strong>
        <span className="music-artist" title={track.artist}>{track.artist}</span>
        {track.album && <span className="music-album" title={track.album}>{track.album}</span>}
        <div className="music-buttons">
          <button onClick={() => onAction('previous')} disabled={!track.canPrevious} aria-label="Faixa anterior"><SkipBack size={18} fill="currentColor" /></button>
          <button className="music-play" onClick={() => onAction('playpause')} disabled={track.state === 'playing' ? !track.canPause : !track.canPlay} aria-label={track.state === 'playing' ? 'Pausar' : 'Reproduzir'}>
            {track.state === 'playing' ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>
          <button onClick={() => onAction('next')} disabled={!track.canNext} aria-label="Próxima faixa"><SkipForward size={18} fill="currentColor" /></button>
          <button data-music-volume-trigger onClick={onToggleVolume} aria-label="Volume da música" aria-expanded={volumeOpen} title="Volume da música"><Volume2 size={18} /></button>
        </div>
      </div>
    </div>}
    {track && track.length > 0 && <div className="music-progress">
      <span>{time(Math.min(track.position, track.length))}</span>
      <input aria-label="Posição da música" type="range" min="0" max={track.length} step="1" value={Math.min(track.position, track.length)} style={{ '--music-progress': `${Math.min(100, Math.max(0, track.position / track.length * 100))}%` }} disabled={!track.canSeek} onChange={event => onAction('seek', Number(event.target.value))} />
      <span>{time(track.length)}</span>
    </div>}
    {message && <div className="music-message" role="status">{message}</div>}
    <AnimatePresence>{volumeOpen && track && <MusicVolumeCard key="volume" track={track} onAction={onAction} onClose={onCloseVolume} textColor={color} bgColor={background} />}</AnimatePresence>
  </section>;
}
