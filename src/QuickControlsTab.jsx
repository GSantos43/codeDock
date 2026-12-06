import { useCallback, useEffect, useRef, useState } from "react";
import { Bluetooth, BluetoothOff, Camera, ChevronRight, Contrast, Gauge, LockKeyhole, Network, Power, Settings, Sun, Volume2, VolumeX } from "lucide-react";

const profileNames = { performance: "Desempenho", balanced: "Equilibrado", "power-saver": "Economia" };

export default function QuickControlsTab() {
  const [state, setState] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const volumeTimer = useRef();
  const refresh = useCallback(async () => {
    try { setState(await window.electronAPI.getQuickControls()); }
    catch { setError("Não foi possível ler os controles do sistema."); }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => { clearInterval(interval); clearTimeout(volumeTimer.current); };
  }, [refresh]);

  const act = async (name, value) => {
    setError("");
    setBusy(name);
    try {
      const result = await window.electronAPI.quickControlAction(name, value);
      if (result.error) setError(result.error);
      else setState(result.state);
    } catch { setError("Não foi possível executar esta ação."); }
    finally { setBusy(""); }
  };

  const changeVolume = (event) => {
    const volume = Number(event.target.value);
    setState(previous => ({ ...previous, volume }));
    clearTimeout(volumeTimer.current);
    volumeTimer.current = setTimeout(() => act("volume", volume), 100);
  };

  const nextProfile = () => {
    const profiles = state.profiles || [];
    if (!profiles.length) return;
    act("profile", profiles[(profiles.indexOf(state.profile) + 1) % profiles.length]);
  };

  return (
    <div className="quick-controls" aria-label="Controles rápidos">
      <div className="quick-controls-top">
        <button className="quick-round" title="Captura de tela" aria-label="Captura de tela" onClick={() => act("screenshot")}><Camera size={17} /></button>
        <button className="quick-round" title="Configurações" aria-label="Configurações" onClick={() => act("settings")}><Settings size={17} /></button>
        <span className="quick-spacer" />
        <button className="quick-round" title="Bloquear sessão" aria-label="Bloquear sessão" onClick={() => act("lock")}><LockKeyhole size={17} /></button>
        <button className="quick-round" title="Opções de energia" aria-label="Opções de energia" onClick={() => act("power-menu")}><Power size={17} /></button>
      </div>
      <div className="quick-volume">
        <button className="quick-icon" title={state.muted ? "Ativar som" : "Silenciar"} aria-label={state.muted ? "Ativar som" : "Silenciar"} disabled={state.volume == null} onClick={() => act("mute")}>
          {state.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
        <input aria-label="Volume" type="range" min="0" max="100" value={state.volume ?? 0} disabled={state.volume == null} onChange={changeVolume} style={{ "--volume": `${state.volume ?? 0}%` }} />
        <button className="quick-icon" title="Configurações de som" aria-label="Configurações de som" onClick={() => act("sound-settings")}><ChevronRight size={18} /></button>
      </div>
      <div className="quick-controls-grid">
        <div className={`quick-tile ${state.wired ? "active" : ""}`}>
          <button disabled={state.wired == null} onClick={() => act("network-settings")} title="Configurações de rede"><Network size={17} /><span>Cabeada</span></button>
          <button className="quick-tile-more" aria-label="Configurações de rede" onClick={() => act("network-settings")}><ChevronRight size={18} /></button>
        </div>
        <div className={`quick-tile ${state.bluetooth ? "active" : ""}`}>
          <button disabled={state.bluetooth == null || busy === "bluetooth"} aria-pressed={!!state.bluetooth} onClick={() => act("bluetooth", !state.bluetooth)}>{state.bluetooth ? <Bluetooth size={17} /> : <BluetoothOff size={17} />}<span>Bluetooth</span></button>
          <button className="quick-tile-more" aria-label="Configurações Bluetooth" onClick={() => act("bluetooth-settings")}><ChevronRight size={18} /></button>
        </div>
        <div className={`quick-tile ${state.profile === "performance" ? "active" : ""}`}>
          <button disabled={!state.profiles?.length || busy === "profile"} onClick={nextProfile} title="Alterar perfil de energia"><Gauge size={17} /><span>Modo de energia<small>{profileNames[state.profile] || "Indisponível"}</small></span></button>
          <button className="quick-tile-more" aria-label="Configurações de energia" onClick={() => act("power-settings")}><ChevronRight size={18} /></button>
        </div>
        <div className={`quick-tile ${state.night ? "active" : ""}`}>
          <button disabled={state.night == null || busy === "night"} aria-pressed={!!state.night} onClick={() => act("night", !state.night)}><Sun size={17} /><span>Luz noturna</span></button>
        </div>
        <div className={`quick-tile ${state.dark ? "active" : ""}`}>
          <button disabled={state.dark == null || busy === "dark"} aria-pressed={!!state.dark} onClick={() => act("dark", !state.dark)}><Contrast size={17} /><span>Estilo escuro</span></button>
        </div>
      </div>
      {(error || state.error) && <div className="quick-error" role="alert">{error || state.error}</div>}
    </div>
  );
}
