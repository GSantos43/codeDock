import { useCallback, useEffect, useState } from "react";
import { ExternalLink, RefreshCw, Server } from "lucide-react";

const localUrl = (address, port) => {
  const host = ["0.0.0.0", "::", "*"].includes(address) ? "localhost"
    : address.includes(":") ? `[${address}]` : address;
  return `http://${host}:${port}`;
};

export default function NodePortsTab() {
  const [ports, setPorts] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const result = await window.electronAPI.getNodePorts();
      setPorts(result.ports);
      setError(result.error);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, [refresh]);

  return (
    <div className="node-ports-tab">
      <div className="node-ports-heading">
        <div className="node-ports-title"><Server size={16} /> Portas Node</div>
        <button className="node-ports-refresh" onClick={refresh} title="Atualizar portas">
          <RefreshCw size={14} />
        </button>
      </div>
      <p className="node-ports-hint">Servidores em escuta dos seus processos Node · atualização a cada 5 s</p>
      <div className="node-ports-list">
        {error && <p className="node-ports-message">{error}</p>}
        {!error && loading && <p className="node-ports-message">Consultando portas…</p>}
        {!error && !loading && ports.length === 0 && (
          <p className="node-ports-message">Nenhuma porta Node em escuta.</p>
        )}
        {!error && ports.map(({ address, port, pid, process, project, cwd }) => (
          <div className="node-ports-row" key={`${pid}:${address}:${port}`}>
            <div className="node-ports-main">
              <span className="node-ports-number">:{port}</span>
              <span className="node-ports-project" title={cwd || process}>{project || process}</span>
              <span className="node-ports-pid">PID {pid}</span>
            </div>
            <div className="node-ports-sub">
              <span title={address}>{address}</span>
              <button
                onClick={() => window.electronAPI.openExternal(localUrl(address, port))}
                title={`Abrir ${localUrl(address, port)} no navegador`}
              >
                Abrir <ExternalLink size={11} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
