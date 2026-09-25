// dashboard.jsx — Mini interactive dashboard for the "Control por planta" section.
// Shows two plants sharing a space; each plant has fenotipo + variables that drift
// gently over time. User can hover/click rows to inspect.

const { useState, useEffect, useRef } = React;

function useDrift(initial, range, period) {
  // Returns a value that drifts smoothly within ±range around `initial`.
  const [v, setV] = useState(initial);
  const t0 = useRef(performance.now() + Math.random() * 2000);
  useEffect(() => {
    let raf;
    const tick = (t) => {
      const phase = ((t - t0.current) / period) * Math.PI * 2;
      const next = initial + Math.sin(phase) * range + (Math.random() - 0.5) * range * 0.15;
      setV(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [initial, range, period]);
  return v;
}

function MiniSparkline({ value, min, max, accent }) {
  // generates a faux-history sparkline by sampling drift offsets from `value`
  const pts = useRef(Array.from({ length: 28 }, (_, i) => value));
  pts.current = [...pts.current.slice(1), value];
  const w = 80, h = 22;
  const norm = (v) => h - ((v - min) / (max - min)) * h;
  const d = pts.current.map((v, i) => `${i === 0 ? "M" : "L"} ${(i / 27) * w} ${norm(v)}`).join(" ");
  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      <path d={d} fill="none" stroke={accent} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
    </svg>
  );
}

function VarPill({ label, value, unit, accent, ink }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", gap: 4,
      padding: "10px 14px",
      borderLeft: `1px solid ${ink}1a`,
      minWidth: 96,
    }}>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, letterSpacing: 0.6, color: `${ink}99`, textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 18, color: ink, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
        {value}
        <span style={{ fontSize: 11, color: `${ink}80`, marginLeft: 4 }}>{unit}</span>
      </div>
      <MiniSparkline value={parseFloat(value)} min={parseFloat(value) - 0.5} max={parseFloat(value) + 0.5} accent={accent} />
    </div>
  );
}

function PlantRow({ plant, accent, ink, paper, isActive, onHover }) {
  const ec = useDrift(plant.ec, 0.08, 6000);
  const ph = useDrift(plant.ph, 0.06, 7500);
  const vpd = useDrift(plant.vpd, 0.04, 5500);
  const ecRunoff = useDrift(plant.ecRunoff, 0.1, 6800);

  return (
    <div
      onMouseEnter={onHover}
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(220px, 1.4fr) repeat(4, minmax(0, 1fr)) auto",
        alignItems: "center",
        padding: "0",
        background: isActive ? `${accent}0a` : "transparent",
        borderTop: `1px solid ${ink}14`,
        transition: "background 200ms ease",
      }}
    >
      <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{
            width: 8, height: 8, borderRadius: "50%",
            background: plant.healthy ? accent : "#b8895e",
            boxShadow: plant.healthy ? `0 0 0 3px ${accent}1f` : "0 0 0 3px #b8895e1f",
          }} />
          <span style={{ fontFamily: "'Fraunces', serif", fontSize: 20, fontWeight: 400, color: ink, letterSpacing: -0.2 }}>{plant.name}</span>
        </div>
        <div style={{ display: "flex", gap: 10, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: `${ink}88`, textTransform: "uppercase", letterSpacing: 0.6, paddingLeft: 16 }}>
          <span>{plant.variety}</span>
          <span style={{ opacity: 0.4 }}>·</span>
          <span>Fenotipo {plant.pheno}</span>
          <span style={{ opacity: 0.4 }}>·</span>
          <span>{plant.stage}</span>
        </div>
      </div>
      <VarPill label="EC entrada" value={ec.toFixed(2)} unit="mS" accent={accent} ink={ink} />
      <VarPill label="EC runoff" value={ecRunoff.toFixed(2)} unit="mS" accent={accent} ink={ink} />
      <VarPill label="pH" value={ph.toFixed(2)} unit="" accent={accent} ink={ink} />
      <VarPill label="VPD" value={vpd.toFixed(2)} unit="kPa" accent={accent} ink={ink} />
      <div style={{ padding: "0 20px" }}>
        <button style={{
          background: "transparent",
          border: `1px solid ${ink}26`,
          color: ink,
          padding: "8px 12px",
          fontSize: 11,
          fontFamily: "'IBM Plex Sans', sans-serif",
          letterSpacing: 0.3,
          cursor: "pointer",
          borderRadius: 2,
        }}>
          Ver ↗
        </button>
      </div>
    </div>
  );
}

function CanopyDashboard({ accent = "#2d4a3e", ink = "#1a1d18", paper = "#f4f1ea", title = "Carpa A · Veg" }) {
  const plants = [
    { name: "Planta 01", variety: "Lemon Haze", pheno: "P-2", stage: "Vegetativa · día 24", ec: 1.42, ecRunoff: 1.68, ph: 6.05, vpd: 0.94, healthy: true },
    { name: "Planta 02", variety: "Lemon Haze", pheno: "P-5", stage: "Vegetativa · día 24", ec: 1.42, ecRunoff: 1.82, ph: 5.88, vpd: 0.94, healthy: true },
    { name: "Planta 03", variety: "Northern", pheno: "P-1", stage: "Vegetativa · día 21", ec: 1.42, ecRunoff: 1.51, ph: 6.22, vpd: 0.94, healthy: false },
  ];
  const [active, setActive] = useState(1);
  const temp = useDrift(24.2, 0.3, 12000);
  const hum = useDrift(58, 1.8, 9000);
  const lux = useDrift(42000, 600, 14000);

  return (
    <div style={{
      background: paper,
      border: `1px solid ${ink}1f`,
      borderRadius: 4,
      overflow: "hidden",
      fontFamily: "'IBM Plex Sans', sans-serif",
      boxShadow: `0 1px 0 ${ink}08, 0 30px 60px -30px ${ink}1a`,
    }}>
      {/* Header: shared environment */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "18px 22px",
        borderBottom: `1px solid ${ink}14`,
        background: `linear-gradient(180deg, ${accent}08, transparent)`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: `${ink}99`, letterSpacing: 0.8, textTransform: "uppercase" }}>Espacio</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 22, color: ink, fontWeight: 400, letterSpacing: -0.3 }}>{title}</div>
          <div style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "4px 10px",
            background: `${accent}14`,
            color: accent,
            fontSize: 10.5,
            fontFamily: "'IBM Plex Mono', monospace",
            letterSpacing: 0.6,
            textTransform: "uppercase",
            borderRadius: 999,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: accent, animation: "pulse 2s ease-in-out infinite" }} />
            En vivo
          </div>
        </div>
        <div style={{ display: "flex", gap: 18, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: `${ink}b0` }}>
          <span><span style={{ color: `${ink}66`, fontSize: 10, letterSpacing: 0.6, textTransform: "uppercase", marginRight: 6 }}>Temp</span>{temp.toFixed(1)}°C</span>
          <span><span style={{ color: `${ink}66`, fontSize: 10, letterSpacing: 0.6, textTransform: "uppercase", marginRight: 6 }}>HR</span>{hum.toFixed(0)}%</span>
          <span><span style={{ color: `${ink}66`, fontSize: 10, letterSpacing: 0.6, textTransform: "uppercase", marginRight: 6 }}>Lux</span>{(lux/1000).toFixed(1)}k</span>
        </div>
      </div>

      {/* Column headers */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "minmax(220px, 1.4fr) repeat(4, minmax(0, 1fr)) auto",
        padding: "10px 0",
        background: `${ink}04`,
        borderBottom: `1px solid ${ink}10`,
      }}>
        <div style={{ padding: "0 20px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: `${ink}88`, letterSpacing: 0.8, textTransform: "uppercase" }}>Planta · Fenotipo</div>
        <div style={{ padding: "0 14px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: `${ink}88`, letterSpacing: 0.8, textTransform: "uppercase" }}>EC entrada</div>
        <div style={{ padding: "0 14px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: `${ink}88`, letterSpacing: 0.8, textTransform: "uppercase" }}>EC runoff</div>
        <div style={{ padding: "0 14px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: `${ink}88`, letterSpacing: 0.8, textTransform: "uppercase" }}>pH</div>
        <div style={{ padding: "0 14px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: `${ink}88`, letterSpacing: 0.8, textTransform: "uppercase" }}>VPD</div>
        <div style={{ padding: "0 20px" }} />
      </div>

      {plants.map((p, i) => (
        <PlantRow key={i} plant={p} accent={accent} ink={ink} paper={paper} isActive={active === i} onHover={() => setActive(i)} />
      ))}

      {/* Footer hint */}
      <div style={{
        padding: "12px 22px",
        borderTop: `1px solid ${ink}14`,
        background: `${ink}03`,
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 10.5,
        color: `${ink}88`,
        letterSpacing: 0.4,
        display: "flex", justifyContent: "space-between",
      }}>
        <span>3 plantas · 2 variedades · ambiente compartido</span>
        <span>Última lectura · hace 12 s</span>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.85); }
        }
      `}</style>
    </div>
  );
}

Object.assign(window, { CanopyDashboard });
