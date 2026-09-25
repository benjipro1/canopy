// sections.jsx — All landing sections, parameterized by `cfg` (variant + theme).
// Each section reads from cfg to pick fonts, atmosphere, hardware presentation, etc.

const { useState: useStateS } = React;

// --- Small primitives -------------------------------------------------------

function StripedPlaceholder({ label, ratio = "16/9", height, cfg, accent = false }) {
  const { ink, paper, mono, line } = cfg;
  const c = accent ? cfg.accent : ink;
  return (
    <div style={{
      position: "relative",
      width: "100%",
      aspectRatio: height ? undefined : ratio,
      height: height || undefined,
      backgroundImage: `repeating-linear-gradient(135deg, ${c}0a 0px, ${c}0a 1px, transparent 1px, transparent 9px)`,
      border: `1px solid ${line}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 2,
    }}>
      <span style={{
        fontFamily: mono, fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase",
        color: `${ink}88`, padding: "6px 10px", background: paper,
        border: `1px solid ${line}`, borderRadius: 2,
      }}>
        {label}
      </span>
    </div>
  );
}

function Rule({ cfg, label, num }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, color: `${cfg.ink}b0` }}>
      {num && <span style={{ fontFamily: cfg.mono, fontSize: 11, letterSpacing: 0.8 }}>{num}</span>}
      {label && <span style={{ fontFamily: cfg.mono, fontSize: 11, letterSpacing: 1.2, textTransform: "uppercase" }}>{label}</span>}
      <span style={{ flex: 1, height: 1, background: cfg.line }} />
    </div>
  );
}

// --- Waitlist form ----------------------------------------------------------

function WaitlistForm({ cfg, segmented = false, variant = "compact" }) {
  const [email, setEmail] = useStateS("");
  const [name, setName] = useStateS("");
  const [kind, setKind] = useStateS("hobbyista");
  const [status, setStatus] = useStateS("idle"); // idle | error | success
  const [touched, setTouched] = useStateS(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && (!segmented || name.trim().length > 1);

  const submit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) { setStatus("error"); return; }
    setStatus("success");
  };

  const fieldStyle = {
    background: "transparent",
    border: "none",
    borderBottom: `1px solid ${cfg.ink}33`,
    padding: "10px 0",
    fontSize: 15,
    color: cfg.ink,
    fontFamily: cfg.body,
    outline: "none",
    width: "100%",
  };

  if (status === "success") {
    return (
      <div style={{
        padding: variant === "compact" ? "16px 20px" : "28px 32px",
        border: `1px solid ${cfg.accent}40`,
        background: `${cfg.accent}0a`,
        borderRadius: 2,
        display: "flex", alignItems: "center", gap: 14,
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: "50%",
          background: cfg.accent,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
        }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7.5l2.5 2.5L11 4.5" stroke={cfg.paper} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div>
          <div style={{ fontFamily: cfg.display, fontSize: 18, color: cfg.ink, fontWeight: 400 }}>Estás en la lista.</div>
          <div style={{ fontSize: 13, color: `${cfg.ink}99`, marginTop: 2 }}>Te escribimos cuando abramos la beta privada.</div>
        </div>
      </div>
    );
  }

  if (!segmented) {
    return (
      <form onSubmit={submit} style={{ display: "flex", gap: 0, alignItems: "stretch", maxWidth: 480, position: "relative" }}>
        <input
          type="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setStatus("idle"); }}
          placeholder="tu@email.com"
          style={{
            ...fieldStyle,
            padding: "16px 18px",
            border: `1px solid ${cfg.ink}26`,
            borderRight: "none",
            background: cfg.paper,
            flex: 1,
            borderRadius: "2px 0 0 2px",
          }}
        />
        <button type="submit" style={{
          padding: "16px 22px",
          background: cfg.accent,
          color: cfg.paper,
          border: "none",
          fontFamily: cfg.body,
          fontSize: 14,
          fontWeight: 500,
          letterSpacing: 0.3,
          cursor: "pointer",
          borderRadius: "0 2px 2px 0",
          whiteSpace: "nowrap",
        }}>
          Sumarme →
        </button>
        {touched && !valid && status === "error" && (
          <div style={{ position: "absolute", top: "100%", left: 0, marginTop: 8, fontSize: 12, color: "#b8895e", fontFamily: cfg.mono }}>
            Revisá el email.
          </div>
        )}
      </form>
    );
  }

  // segmented (final CTA)
  return (
    <form onSubmit={submit} style={{
      padding: "32px 36px",
      background: cfg.paper,
      border: `1px solid ${cfg.ink}22`,
      borderRadius: 2,
      display: "flex", flexDirection: "column", gap: 22,
    }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: `${cfg.ink}99` }}>Nombre</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setStatus("idle"); }} placeholder="Como te llamamos" style={fieldStyle} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: `${cfg.ink}99` }}>Email</span>
          <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setStatus("idle"); }} placeholder="tu@email.com" style={fieldStyle} />
        </label>
      </div>
      <div>
        <div style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: `${cfg.ink}99`, marginBottom: 10 }}>Cómo cultivás</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { id: "hobbyista", label: "Hobbyista" },
            { id: "mediano", label: "Mediana escala" },
            { id: "comercial", label: "Comercial" },
            { id: "exploro", label: "Estoy explorando" },
          ].map((opt) => (
            <button key={opt.id} type="button" onClick={() => setKind(opt.id)} style={{
              padding: "8px 14px",
              background: kind === opt.id ? cfg.accent : "transparent",
              color: kind === opt.id ? cfg.paper : cfg.ink,
              border: `1px solid ${kind === opt.id ? cfg.accent : `${cfg.ink}33`}`,
              fontSize: 13,
              fontFamily: cfg.body,
              cursor: "pointer",
              borderRadius: 999,
              transition: "all 180ms ease",
            }}>{opt.label}</button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginTop: 4 }}>
        <span style={{ fontSize: 12, color: `${cfg.ink}88`, fontFamily: cfg.body }}>Sin spam. Solo cuando abrimos la beta o liberamos el hardware.</span>
        <button type="submit" style={{
          padding: "14px 24px",
          background: cfg.ink,
          color: cfg.paper,
          border: "none",
          fontFamily: cfg.body,
          fontSize: 14,
          fontWeight: 500,
          letterSpacing: 0.3,
          cursor: "pointer",
          borderRadius: 2,
          whiteSpace: "nowrap",
        }}>Sumarme a la lista →</button>
      </div>
      {touched && !valid && status === "error" && (
        <div style={{ fontSize: 12, color: "#b8895e", fontFamily: cfg.mono }}>Completá tu nombre y un email válido.</div>
      )}
    </form>
  );
}

// --- TopNav -----------------------------------------------------------------

function TopNav({ cfg }) {
  return (
    <header className="reveal" style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "26px 64px",
      borderBottom: `1px solid ${cfg.line}`,
      position: "relative", zIndex: 2,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {/* Mark: a stylized canopy — concentric arcs */}
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <path d="M11 19 C 4 19, 1 13, 1 9 C 1 5, 4 3, 11 3 C 18 3, 21 5, 21 9 C 21 13, 18 19, 11 19 Z" stroke={cfg.accent} strokeWidth="1.3" fill="none" />
          <path d="M11 19 L 11 9" stroke={cfg.accent} strokeWidth="1.3" />
          <path d="M11 12 L 6 9" stroke={cfg.accent} strokeWidth="1" opacity="0.7" />
          <path d="M11 12 L 16 9" stroke={cfg.accent} strokeWidth="1" opacity="0.7" />
        </svg>
        <span style={{ fontFamily: cfg.display, fontSize: 22, color: cfg.ink, letterSpacing: -0.4, fontWeight: 400 }}>Canopy</span>
      </div>
      <nav style={{ display: "flex", gap: 32, alignItems: "center" }}>
        <a href="#solucion" style={{ color: `${cfg.ink}cc`, textDecoration: "none", fontSize: 14 }}>La solución</a>
        <a href="#como" style={{ color: `${cfg.ink}cc`, textDecoration: "none", fontSize: 14 }}>Cómo funciona</a>
        <a href="#hardware" style={{ color: `${cfg.ink}cc`, textDecoration: "none", fontSize: 14 }}>Hardware</a>
        <a href="#historia" style={{ color: `${cfg.ink}cc`, textDecoration: "none", fontSize: 14 }}>Historia</a>
        <span style={{
          padding: "5px 10px",
          fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase",
          color: cfg.accent,
          border: `1px solid ${cfg.accent}40`,
          borderRadius: 999,
        }}>En construcción</span>
      </nav>
    </header>
  );
}

// --- Hero (variant-aware) ---------------------------------------------------

function Hero({ cfg }) {
  const v = cfg.variant;
  return (
    <section style={{
      padding: "100px 64px 120px",
      position: "relative",
      overflow: "hidden",
      background: v === "atmosferica"
        ? `radial-gradient(ellipse at 70% 30%, ${cfg.accent}1a, transparent 60%), radial-gradient(ellipse at 20% 80%, ${cfg.accentSoft}14, transparent 55%), ${cfg.paper}`
        : v === "producto"
          ? `linear-gradient(180deg, ${cfg.paper} 0%, ${cfg.paperAlt} 100%)`
          : cfg.paper,
    }}>
      {/* Variant-specific atmospheric overlay */}
      {v === "atmosferica" && (
        <div style={{
          position: "absolute", inset: 0,
          background: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.7' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.18  0 0 0 0 0.29  0 0 0 0 0.24  0 0 0 0.08 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`,
          mixBlendMode: "multiply",
          pointerEvents: "none",
        }} />
      )}
      {v === "producto" && (
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: `linear-gradient(${cfg.ink}06 1px, transparent 1px), linear-gradient(90deg, ${cfg.ink}06 1px, transparent 1px)`,
          backgroundSize: "64px 64px",
          pointerEvents: "none",
        }} />
      )}

      <div style={{ position: "relative", display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 64, alignItems: "center" }}>
        <div>
          <div className="reveal" data-delay="1" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 36 }}>
            <span style={{ width: 24, height: 1, background: cfg.accent }} />
            <span style={{ fontFamily: cfg.mono, fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: cfg.accent }}>
              Bitácora y monitoreo de cultivo indoor
            </span>
          </div>
          <h1 className="reveal" data-delay="2" style={{
            fontFamily: cfg.display,
            fontSize: v === "producto" ? 84 : 96,
            lineHeight: 0.98,
            letterSpacing: -2.6,
            color: cfg.ink,
            margin: 0,
            fontWeight: v === "atmosferica" ? 300 : 400,
            fontStyle: v === "atmosferica" ? "italic" : "normal",
            textWrap: "balance",
          }}>
            Cuida tu cultivo<br />
            <span style={{ color: cfg.accent, fontStyle: v === "atmosferica" ? "italic" : "normal" }}>como se merece.</span>
          </h1>
          <p className="reveal" data-delay="3" style={{
            fontFamily: cfg.body,
            fontSize: 19,
            lineHeight: 1.5,
            color: `${cfg.ink}c0`,
            margin: "36px 0 0",
            maxWidth: 500,
            textWrap: "pretty",
          }}>
            Registra, monitorea y entiende cada variable de tu espacio — desde el ambiente hasta cada planta. Empieza gratis con tu bitácora; conéctale sensores cuando quieras.
          </p>
          <div className="reveal" data-delay="4" style={{ marginTop: 44, maxWidth: 480 }}>
            <WaitlistForm cfg={cfg} />
            <div style={{ marginTop: 14, fontSize: 12.5, color: `${cfg.ink}88`, fontFamily: cfg.body }}>
              Lista de espera · sé de los primeros en probar la beta y el hardware.
            </div>
          </div>
        </div>

        {/* Hero visual — varies by variant */}
        <div className="reveal" data-delay="3" style={{ position: "relative", aspectRatio: "4/5" }}>
          {v === "editorial" && <HeroVisualEditorial cfg={cfg} />}
          {v === "producto" && <HeroVisualProducto cfg={cfg} />}
          {v === "atmosferica" && <HeroVisualAtmosferica cfg={cfg} />}
        </div>
      </div>
    </section>
  );
}

function HeroVisualEditorial({ cfg }) {
  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      <StripedPlaceholder label="atmósfera del cultivo" height="100%" cfg={cfg} />
      {/* small overlaid data card */}
      <div style={{
        position: "absolute", bottom: 28, left: 28, right: 28,
        background: cfg.paper,
        border: `1px solid ${cfg.ink}22`,
        padding: "16px 18px",
        display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 14,
        fontFamily: cfg.mono,
      }}>
        {[
          ["Temp", "24.2°"],
          ["HR", "58%"],
          ["VPD", "0.94"],
          ["pH", "6.05"],
        ].map(([k, v]) => (
          <div key={k}>
            <div style={{ fontSize: 9.5, color: `${cfg.ink}88`, letterSpacing: 0.8, textTransform: "uppercase" }}>{k}</div>
            <div style={{ fontSize: 17, color: cfg.ink, fontVariantNumeric: "tabular-nums", marginTop: 4 }}>{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HeroVisualProducto({ cfg }) {
  // Schematic-style hero: device illustration + data lines
  return (
    <div style={{ position: "relative", height: "100%", width: "100%", background: cfg.paper, border: `1px solid ${cfg.line}`, borderRadius: 2, padding: 32 }}>
      <div style={{ position: "absolute", top: 14, right: 16, fontFamily: cfg.mono, fontSize: 10, letterSpacing: 0.8, color: `${cfg.ink}66`, textTransform: "uppercase" }}>
        canopy · sensor unit 01
      </div>
      <svg viewBox="0 0 320 380" style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid meet">
        {/* device body */}
        <rect x="80" y="110" width="160" height="100" rx="6" fill="none" stroke={cfg.ink} strokeWidth="1.2" />
        <rect x="92" y="122" width="40" height="22" fill="none" stroke={cfg.ink} strokeWidth="0.8" opacity="0.5" />
        <rect x="138" y="122" width="90" height="22" fill={cfg.accent} opacity="0.18" />
        <text x="148" y="138" fontFamily="'IBM Plex Mono', monospace" fontSize="10" fill={cfg.accent}>● ONLINE</text>
        <circle cx="98" cy="180" r="3" fill={cfg.accent} />
        <circle cx="112" cy="180" r="3" fill={cfg.ink} opacity="0.3" />
        <text x="98" y="198" fontFamily="'IBM Plex Mono', monospace" fontSize="8" fill={cfg.ink} opacity="0.6" textAnchor="middle">PWR</text>
        <text x="125" y="198" fontFamily="'IBM Plex Mono', monospace" fontSize="8" fill={cfg.ink} opacity="0.6" textAnchor="middle">WIFI</text>
        {/* sensor probes */}
        <line x1="160" y1="110" x2="160" y2="60" stroke={cfg.ink} strokeWidth="1" />
        <circle cx="160" cy="56" r="6" fill="none" stroke={cfg.ink} strokeWidth="1" />
        <line x1="80" y1="160" x2="30" y2="160" stroke={cfg.ink} strokeWidth="1" />
        <line x1="240" y1="160" x2="290" y2="160" stroke={cfg.ink} strokeWidth="1" />
        <line x1="160" y1="210" x2="160" y2="290" stroke={cfg.ink} strokeWidth="1" strokeDasharray="3 3" />
        {/* labels */}
        <text x="160" y="44" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.ink} opacity="0.7" textAnchor="middle">temp · hr</text>
        <text x="24" y="155" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.ink} opacity="0.7" textAnchor="end">lux</text>
        <text x="296" y="155" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.ink} opacity="0.7">ec · ph</text>
        <text x="160" y="306" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.accent} textAnchor="middle">→ canopy cloud</text>
        {/* signal arc */}
        <path d="M 240 130 Q 270 130 270 100" stroke={cfg.accent} strokeWidth="1" fill="none" opacity="0.5" />
        <path d="M 260 120 Q 280 120 280 100" stroke={cfg.accent} strokeWidth="1" fill="none" opacity="0.3" />
      </svg>
    </div>
  );
}

function HeroVisualAtmosferica({ cfg }) {
  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse at 50% 40%, ${cfg.accent}30, ${cfg.accent}10 50%, transparent 75%)`,
        borderRadius: 2,
      }} />
      <StripedPlaceholder label="foto · planta en luz cálida" height="100%" cfg={cfg} accent />
      <div style={{
        position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
        width: 220, height: 220,
        border: `1px solid ${cfg.paper}`,
        borderRadius: "50%",
        boxShadow: `0 0 0 1px ${cfg.accent}30, inset 0 0 60px ${cfg.accent}20`,
        opacity: 0.7,
      }} />
      <div style={{
        position: "absolute", bottom: 24, left: 24,
        fontFamily: cfg.display,
        fontStyle: "italic", fontWeight: 300,
        fontSize: 17, color: cfg.paper,
        textShadow: `0 1px 12px ${cfg.ink}80`,
        maxWidth: 220, lineHeight: 1.35,
      }}>
        “Cultivar es escuchar lo que la planta pide en silencio.”
      </div>
    </div>
  );
}

// --- Problem ----------------------------------------------------------------

function Problem({ cfg }) {
  return (
    <section style={{ padding: "120px 64px", borderTop: `1px solid ${cfg.line}`, background: cfg.paper }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 64 }}>
        <Rule cfg={cfg} num="01" label="El problema" />
        <div>
          <h2 style={{
            fontFamily: cfg.display,
            fontSize: cfg.variant === "atmosferica" ? 56 : 60,
            fontStyle: cfg.variant === "atmosferica" ? "italic" : "normal",
            fontWeight: cfg.variant === "atmosferica" ? 300 : 400,
            lineHeight: 1.05,
            letterSpacing: -1.2,
            margin: 0,
            color: cfg.ink,
            textWrap: "balance",
          }}>
            Cultivar sin medir es <em style={{ fontStyle: "italic", color: cfg.accent }}>cultivar a ciegas.</em>
          </h2>
          <div style={{ marginTop: 44, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48 }}>
            <p style={{ fontFamily: cfg.body, fontSize: 17, lineHeight: 1.55, color: `${cfg.ink}c0`, margin: 0, textWrap: "pretty" }}>
              El pH se desvía dos décimas. La humedad sube veintidós puntos en cuatro horas. El EC del runoff no concuerda con lo que entró. Pequeños desfases que, cuando se acumulan, terminan en una cosecha que pudo ser mejor — o que se perdió sin entender por qué.
            </p>
            <p style={{ fontFamily: cfg.body, fontSize: 17, lineHeight: 1.55, color: `${cfg.ink}c0`, margin: 0, textWrap: "pretty" }}>
              La memoria humana no compite con cuatro semanas de vegetativo y diez de floración. Cuando algo sale mal, miras atrás y no hay datos: hay intuiciones. Canopy convierte tu cuidado en un registro que vuelve, ciclo a ciclo, cada vez más afilado.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// --- Solution (two columns) -------------------------------------------------

function Solution({ cfg }) {
  return (
    <section id="solucion" style={{ padding: "120px 64px", background: cfg.paperAlt, borderTop: `1px solid ${cfg.line}` }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 64, marginBottom: 64 }}>
        <Rule cfg={cfg} num="02" label="La solución" />
        <h2 style={{
          fontFamily: cfg.display, fontSize: 52, lineHeight: 1.05, letterSpacing: -1, margin: 0, color: cfg.ink, fontWeight: 400,
          fontStyle: cfg.variant === "atmosferica" ? "italic" : "normal",
        }}>
          Dos caminos. Uno empieza hoy, gratis.
        </h2>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
        <SolutionCard
          cfg={cfg}
          tag="Disponible"
          tagAccent
          title="Bitácora manual"
          price="Gratis · siempre"
          points={[
            "Registra riegos, EC entrada, EC runoff, pH y observaciones por planta.",
            "Variedades, fenotipos y etapas — varias plantas conviviendo en un mismo espacio.",
            "Notas y fotos por planta. Tu cultivo, contado con tus palabras.",
          ]}
        />
        <SolutionCard
          cfg={cfg}
          tag="Próximamente"
          title="Kit de sensores"
          price="Hardware plug-and-play"
          points={[
            "Sensores ESP32: temperatura, humedad, luz y VPD calculado.",
            "Se enchufa, se conecta a tu Wi-Fi y arranca a registrar — sin código, sin tutoriales.",
            "Tu bitácora se llena sola con el ambiente. Tú decides el riego.",
          ]}
        />
      </div>
    </section>
  );
}

function SolutionCard({ cfg, tag, tagAccent, title, price, points }) {
  return (
    <div style={{
      padding: "40px 36px",
      background: cfg.paper,
      border: `1px solid ${cfg.line}`,
      borderRadius: 2,
      display: "flex", flexDirection: "column",
      position: "relative",
    }}>
      <div style={{
        alignSelf: "flex-start",
        padding: "5px 10px",
        fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase",
        color: tagAccent ? cfg.accent : `${cfg.ink}99`,
        border: `1px solid ${tagAccent ? `${cfg.accent}40` : `${cfg.ink}26`}`,
        borderRadius: 999,
        marginBottom: 24,
      }}>{tag}</div>
      <h3 style={{ fontFamily: cfg.display, fontSize: 38, fontWeight: 400, letterSpacing: -0.6, margin: 0, color: cfg.ink }}>{title}</h3>
      <div style={{ fontFamily: cfg.mono, fontSize: 13, color: `${cfg.ink}99`, marginTop: 6, letterSpacing: 0.2 }}>{price}</div>
      <ul style={{ listStyle: "none", padding: 0, margin: "28px 0 0", display: "flex", flexDirection: "column", gap: 16 }}>
        {points.map((p, i) => (
          <li key={i} style={{ display: "flex", gap: 14, fontSize: 15, lineHeight: 1.55, color: `${cfg.ink}cc`, fontFamily: cfg.body }}>
            <span style={{ flexShrink: 0, width: 5, height: 5, marginTop: 9, background: cfg.accent, borderRadius: 0 }} />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

// --- HowItWorks (3 steps) ---------------------------------------------------

function HowItWorks({ cfg }) {
  const steps = [
    { n: "I", t: "Registra", d: "Cada riego, cada lectura, cada nota — desde tu teléfono, en segundos. Un flujo pensado por quien cultiva, no por una agencia." },
    { n: "II", t: "Monitorea", d: "Tu bitácora se vuelve un historial vivo. Compara fenotipos bajo el mismo ambiente. Encuentra el patrón antes de que te lo recuerden las hojas." },
    { n: "III", t: "Recibe alertas", d: "Cuando algo se sale de rango — temperatura, humedad, EC — Canopy te avisa por Telegram o WhatsApp. Solo lo importante, cuando importa." },
  ];
  return (
    <section id="como" style={{ padding: "120px 64px", background: cfg.paper, borderTop: `1px solid ${cfg.line}` }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 64, marginBottom: 80 }}>
        <Rule cfg={cfg} num="03" label="Cómo funciona" />
        <h2 style={{ fontFamily: cfg.display, fontSize: 52, lineHeight: 1.05, letterSpacing: -1, margin: 0, color: cfg.ink, fontWeight: 400, fontStyle: cfg.variant === "atmosferica" ? "italic" : "normal" }}>
          Tres movimientos, sin ceremonias.
        </h2>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 0, borderTop: `1px solid ${cfg.line}`, borderBottom: `1px solid ${cfg.line}` }}>
        {steps.map((s, i) => (
          <div key={i} style={{ padding: "40px 36px", borderLeft: i === 0 ? "none" : `1px solid ${cfg.line}` }}>
            <div style={{ fontFamily: cfg.display, fontSize: 56, fontWeight: 300, color: cfg.accent, lineHeight: 1, fontStyle: cfg.variant === "atmosferica" ? "italic" : "normal" }}>{s.n}</div>
            <h4 style={{ fontFamily: cfg.display, fontSize: 26, fontWeight: 400, letterSpacing: -0.3, margin: "28px 0 14px", color: cfg.ink }}>{s.t}</h4>
            <p style={{ fontFamily: cfg.body, fontSize: 15, lineHeight: 1.55, color: `${cfg.ink}b8`, margin: 0, textWrap: "pretty" }}>{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// --- PlantControl (with the live dashboard) ---------------------------------

function PlantControl({ cfg }) {
  return (
    <section style={{ padding: "120px 64px", background: cfg.paperAlt, borderTop: `1px solid ${cfg.line}` }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 64, marginBottom: 56 }}>
        <Rule cfg={cfg} num="04" label="Control por planta" />
        <div>
          <h2 style={{ fontFamily: cfg.display, fontSize: 52, lineHeight: 1.05, letterSpacing: -1, margin: 0, color: cfg.ink, fontWeight: 400, fontStyle: cfg.variant === "atmosferica" ? "italic" : "normal" }}>
            Varias plantas. Un solo ambiente. Diferencias que importan.
          </h2>
          <p style={{ fontFamily: cfg.body, fontSize: 17, lineHeight: 1.55, color: `${cfg.ink}b8`, margin: "24px 0 0", maxWidth: 640, textWrap: "pretty" }}>
            Cada planta es individual: su variedad, su fenotipo, su etapa. Comparten temperatura, humedad y luz — pero responden distinto. Canopy te deja seguir cada una sin perder de vista el espacio entero. Comparás fenotipos bajo idénticas condiciones; ahí es donde aparece lo interesante.
          </p>
        </div>
      </div>
      <CanopyDashboard accent={cfg.accent} ink={cfg.ink} paper={cfg.paper} title="Carpa A · Vegetativa" />
    </section>
  );
}

Object.assign(window, {
  StripedPlaceholder, Rule, WaitlistForm, TopNav, Hero, Problem, Solution, SolutionCard, HowItWorks, PlantControl,
});
