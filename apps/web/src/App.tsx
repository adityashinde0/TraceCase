import { useEffect, useState } from 'react';
import { HealthResponse } from '@tracecase/contracts';

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/health')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data: HealthResponse) => {
        setHealth(data);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="container">
      <header>
        <h1>
          TraceCase
          <span className="badge">Milestone 0: Baseline</span>
        </h1>
        <p>Evidence-linked customer churn investigations, powered by connected context.</p>
        <div className="status-indicator">
          <div className={`dot ${health ? '' : 'offline'}`} />
          <span>
            {loading
              ? 'Checking local service...'
              : health
                ? `Local API Active (v${health.version}, uptime ${health.uptimeSeconds}s)`
                : `API Disconnected: ${error}`}
          </span>
        </div>
      </header>

      <main>
        <section className="card">
          <h2>Architecture & Security Baseline</h2>
          <p>
            TraceCase runs local-first with embedded Relate graph storage. All queries are strictly allowlisted
            and parameterized; user input is never executed as raw Cypher.
          </p>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem' }}>
            <button
              onClick={() => {
                setLoading(true);
                fetch('/api/v1/health')
                  .then((res) => res.json())
                  .then((data) => setHealth(data))
                  .catch((err) => setError(err.message))
                  .finally(() => setLoading(false));
              }}
            >
              Refresh API Status
            </button>
          </div>
        </section>

        <section className="card">
          <h2>Next Phase: Milestone 1 (Relate Integration Spike)</h2>
          <p>
            Verify embedded Relate database open, directory store persistence across restarts, and allowlisted Cypher execution.
          </p>
        </section>
      </main>
    </div>
  );
}

export default App;
