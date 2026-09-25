// sections-tail.jsx — Hardware, Story, FinalCTA, Footer. Variant-aware.

// --- Hardware ---------------------------------------------------------------

function Hardware({ cfg }) {
  const v = cfg.variant;
  return (
    <section id="hardware" style={{
      padding: "120px 64px",
      background: v === "atmosferica" ? `linear-gradient(180deg, ${cfg.paper}, ${cfg.accent}10 80%, ${cfg.accent}1a)` : cfg.paper,
      borderTop: `1px solid ${cfg.line}`,
      position: "relative",
      overflow: "hidden",
    }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 64, marginBottom: 64 }}>
        <Rule cfg={cfg} num="05" label="Hardware" />
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <h2 style={{ fontFamily: cfg.display, fontSize: 52, lineHeight: 1.05, letterSpacing: -1, margin: 0, color: cfg.ink, fontWeight: 400, fontStyle: v === "atmosferica" ? "italic" : "normal" }}>
            El kit que mide por ti.
          </h2>
          <span style={{
            padding: "5px 10px",
            fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase",
            color: cfg.accent, border: `1px solid ${cfg.accent}40`, borderRadius: 999,
          }}>Próximamente</span>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: v === "producto" ? "1.2fr 1fr" : "1fr 1fr", gap: 56, alignItems: "center" }}>
        <div>
          {v === "editorial" && <HardwareEditorial cfg={cfg} />}
          {v === "producto" && <HardwareProducto cfg={cfg} />}
          {v === "atmosferica" && <HardwareAtmosferica cfg={cfg} />}
        </div>
        <div>
          <p style={{ fontFamily: cfg.body, fontSize: 18, lineHeight: 1.55, color: `${cfg.ink}c0`, margin: 0, textWrap: "pretty" }}>
            Un módulo ESP32 con sensores calibrados de temperatura, humedad, luz y los cálculos derivados — VPD, déficit, picos. Lo enchufas. Se conecta a tu Wi-Fi. Tu bitácora se llena sola.
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: "32px 0 0", display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              ["Plug-and-play", "Sin código, sin firmware, sin foros. Sale de la caja listo."],
              ["Sensores calibrados", "Temperatura, humedad, lux. VPD calculado en el dispositivo."],
              ["Una sola cuenta", "Hardware y bitácora hablan el mismo idioma desde el primer día."],
            ].map(([t, d], i) => (
              <li key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 18, borderTop: i === 0 ? `1px solid ${cfg.line}` : "none", borderBottom: `1px solid ${cfg.line}`, padding: "16px 0" }}>
                <span style={{ fontFamily: cfg.mono, fontSize: 11, letterSpacing: 0.8, color: cfg.accent, textTransform: "uppercase", paddingTop: 2 }}>0{i + 1}</span>
                <div>
                  <div style={{ fontFamily: cfg.display, fontSize: 19, color: cfg.ink, fontWeight: 400 }}>{t}</div>
                  <div style={{ fontFamily: cfg.body, fontSize: 14.5, color: `${cfg.ink}a0`, marginTop: 4, lineHeight: 1.5 }}>{d}</div>
                </div>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: 32, padding: "20px 22px", background: `${cfg.accent}0d`, border: `1px solid ${cfg.accent}33`, borderRadius: 2 }}>
            <div style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: cfg.accent, marginBottom: 8 }}>Acceso anticipado</div>
            <div style={{ fontFamily: cfg.body, fontSize: 14.5, color: cfg.ink, lineHeight: 1.5 }}>
              Sé el primero en probarlo. Los que están en la lista de espera reciben el kit antes que nadie, a precio fundador.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HardwareEditorial({ cfg }) {
  // line-drawing approach: refined, restrained
  return (
    <div style={{ position: "relative", aspectRatio: "5/4", padding: 0 }}>
      <svg viewBox="0 0 500 400" style={{ width: "100%", height: "100%" }}>
        <defs>
          <pattern id="hatch" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke={cfg.ink} strokeWidth="0.4" opacity="0.3" />
          </pattern>
        </defs>
        <rect x="140" y="120" width="220" height="160" rx="4" fill={cfg.paperAlt} stroke={cfg.ink} strokeWidth="1" />
        <rect x="140" y="120" width="220" height="32" fill="url(#hatch)" />
        <text x="156" y="142" fontFamily="'IBM Plex Mono', monospace" fontSize="11" fill={cfg.ink}>canopy / sensor</text>
        <circle cx="340" cy="136" r="3" fill={cfg.accent} />
        <rect x="170" y="180" width="160" height="60" fill="none" stroke={cfg.ink} strokeWidth="0.6" opacity="0.5" />
        <text x="250" y="216" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.ink} opacity="0.6" textAnchor="middle">ESP32 · I²C · WiFi</text>
        {/* sensor probes */}
        <line x1="250" y1="120" x2="250" y2="60" stroke={cfg.ink} strokeWidth="0.8" />
        <circle cx="250" cy="56" r="8" fill="none" stroke={cfg.ink} strokeWidth="0.8" />
        <line x1="246" y1="56" x2="254" y2="56" stroke={cfg.ink} strokeWidth="0.8" />
        <line x1="140" y1="200" x2="60" y2="200" stroke={cfg.ink} strokeWidth="0.8" />
        <rect x="36" y="194" width="24" height="12" fill="none" stroke={cfg.ink} strokeWidth="0.8" />
        <line x1="360" y1="200" x2="440" y2="200" stroke={cfg.ink} strokeWidth="0.8" />
        <rect x="440" y="194" width="24" height="12" fill="none" stroke={cfg.ink} strokeWidth="0.8" />
        {/* labels */}
        <text x="250" y="44" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.ink} opacity="0.7" textAnchor="middle">SENSOR DE LUZ</text>
        <text x="48" y="184" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.ink} opacity="0.7" textAnchor="middle">TEMP · HR</text>
        <text x="452" y="184" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.ink} opacity="0.7" textAnchor="middle">VPD</text>
        {/* dimension lines */}
        <line x1="140" y1="300" x2="360" y2="300" stroke={cfg.ink} strokeWidth="0.4" opacity="0.5" />
        <text x="250" y="316" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.ink} opacity="0.6" textAnchor="middle">110 mm</text>
      </svg>
    </div>
  );
}

function HardwareProducto({ cfg }) {
  // photoreal-ish SVG mockup of the unit with depth
  return (
    <div style={{ position: "relative", aspectRatio: "5/4", padding: 24, background: cfg.paperAlt, border: `1px solid ${cfg.line}`, borderRadius: 4 }}>
      <svg viewBox="0 0 500 380" style={{ width: "100%", height: "100%" }}>
        <defs>
          <linearGradient id="bodyG" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={cfg.ink} stopOpacity="0.95" />
            <stop offset="1" stopColor={cfg.ink} stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="screenG" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor={cfg.accent} stopOpacity="0.8" />
            <stop offset="1" stopColor={cfg.accent} stopOpacity="0.4" />
          </linearGradient>
        </defs>
        {/* shadow */}
        <ellipse cx="250" cy="340" rx="180" ry="14" fill={cfg.ink} opacity="0.12" />
        {/* main body */}
        <rect x="110" y="100" width="280" height="200" rx="14" fill="url(#bodyG)" />
        <rect x="120" y="110" width="260" height="180" rx="10" fill="none" stroke={cfg.paper} strokeWidth="0.4" opacity="0.2" />
        {/* screen */}
        <rect x="140" y="130" width="220" height="80" rx="3" fill="url(#screenG)" />
        <text x="156" y="158" fontFamily="'IBM Plex Mono', monospace" fontSize="11" fill={cfg.paper} opacity="0.95">canopy</text>
        <text x="156" y="180" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.paper} opacity="0.7">24.2°C · 58% HR</text>
        <text x="156" y="196" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.paper} opacity="0.7">VPD 0.94 · LUX 42k</text>
        <circle cx="346" cy="146" r="3" fill="#9ed6a6" />
        <text x="346" y="166" fontFamily="'IBM Plex Mono', monospace" fontSize="7" fill={cfg.paper} opacity="0.6" textAnchor="middle">●</text>
        {/* buttons / vents */}
        <rect x="140" y="230" width="60" height="40" rx="3" fill={cfg.paper} opacity="0.06" />
        <text x="170" y="254" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.paper} opacity="0.7" textAnchor="middle">PWR</text>
        <rect x="210" y="230" width="60" height="40" rx="3" fill={cfg.paper} opacity="0.06" />
        <text x="240" y="254" fontFamily="'IBM Plex Mono', monospace" fontSize="9" fill={cfg.paper} opacity="0.7" textAnchor="middle">PAIR</text>
        <rect x="280" y="230" width="80" height="40" rx="3" fill={cfg.paper} opacity="0.06" />
        <g stroke={cfg.paper} strokeWidth="0.6" opacity="0.5">
          {[0, 1, 2, 3, 4].map(i => <line key={i} x1={290} y1={240 + i * 5} x2={350} y2={240 + i * 5} />)}
        </g>
        {/* USB-C on top */}
        <rect x="232" y="92" width="36" height="8" rx="3" fill={cfg.ink} opacity="0.4" />
        {/* probe cables */}
        <path d="M 110 200 C 70 200, 60 240, 40 250" stroke={cfg.ink} strokeWidth="2" fill="none" opacity="0.5" />
        <circle cx="38" cy="252" r="6" fill={cfg.ink} opacity="0.4" />
        <path d="M 390 200 C 430 200, 440 240, 460 250" stroke={cfg.ink} strokeWidth="2" fill="none" opacity="0.5" />
        <circle cx="462" cy="252" r="6" fill={cfg.ink} opacity="0.4" />
      </svg>
      <div style={{ position: "absolute", top: 14, left: 16, fontFamily: cfg.mono, fontSize: 10, letterSpacing: 0.8, color: `${cfg.ink}80`, textTransform: "uppercase" }}>
        Render preliminar · diseño industrial en curso
      </div>
    </div>
  );
}

function HardwareAtmosferica({ cfg }) {
  // hardware nestled in a soft scene
  return (
    <div style={{ position: "relative", aspectRatio: "5/4", borderRadius: 2, overflow: "hidden" }}>
      <StripedPlaceholder label="foto · kit en la carpa" height="100%" cfg={cfg} accent />
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse at 35% 60%, ${cfg.accent}40, transparent 50%)`,
      }} />
      <div style={{
        position: "absolute", bottom: 32, right: 32,
        padding: "20px 22px",
        background: `${cfg.paper}f0`,
        backdropFilter: "blur(8px)",
        border: `1px solid ${cfg.ink}1a`,
        borderRadius: 2,
        minWidth: 220,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.accent }} />
          <span style={{ fontFamily: cfg.mono, fontSize: 10, letterSpacing: 0.8, textTransform: "uppercase", color: cfg.accent }}>canopy · en vivo</span>
        </div>
        <div style={{ fontFamily: cfg.mono, fontSize: 13, color: cfg.ink, lineHeight: 1.7 }}>
          <div>Temp · <strong style={{ fontWeight: 500 }}>24.2°C</strong></div>
          <div>HR · <strong style={{ fontWeight: 500 }}>58%</strong></div>
          <div>VPD · <strong style={{ fontWeight: 500 }}>0.94 kPa</strong></div>
        </div>
      </div>
    </div>
  );
}

// --- Story ------------------------------------------------------------------

function Story({ cfg }) {
  return (
    <section id="historia" style={{ padding: "140px 64px", background: cfg.paperAlt, borderTop: `1px solid ${cfg.line}` }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 64 }}>
        <Rule cfg={cfg} num="06" label="Por qué Canopy" />
        <div style={{ maxWidth: 760 }}>
          <h2 style={{ fontFamily: cfg.display, fontSize: 56, lineHeight: 1.05, letterSpacing: -1.1, margin: 0, color: cfg.ink, fontWeight: 400, fontStyle: cfg.variant === "atmosferica" ? "italic" : "normal", textWrap: "balance" }}>
            Nació de una carpa, no de una hoja de cálculo.
          </h2>
          <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 24 }}>
            <p style={{ fontFamily: cfg.body, fontSize: 18, lineHeight: 1.6, color: `${cfg.ink}cc`, margin: 0, textWrap: "pretty" }}>
              Canopy lo arma alguien que cultiva. Cansado de bitácoras armadas en libretas, planillas que se rompen, apps que piden ingresar la marca del fertilizante como un campo de texto libre. Cansado de mirar un cultivo y saber que algo anda raro sin tener cómo demostrárselo a sí mismo.
            </p>
            <p style={{ fontFamily: cfg.body, fontSize: 18, lineHeight: 1.6, color: `${cfg.ink}cc`, margin: 0, textWrap: "pretty" }}>
              No vendemos sensores. Vendemos la tranquilidad de saber qué pasó, cuándo pasó, y poder repetirlo — o evitarlo — el ciclo que viene. El cuidado lo pones tú. Nosotros nos encargamos de que ese cuidado deje rastro.
            </p>
            <div style={{ padding: "28px 32px", borderLeft: `2px solid ${cfg.accent}`, background: `${cfg.accent}08`, marginTop: 8 }}>
              <div style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: cfg.accent, marginBottom: 12 }}>Honestidad</div>
              <p style={{ fontFamily: cfg.display, fontSize: 22, lineHeight: 1.4, color: cfg.ink, margin: 0, fontStyle: cfg.variant === "atmosferica" ? "italic" : "normal", fontWeight: 400, textWrap: "pretty" }}>
                Estamos construyendo esto. No hay producto en góndola ni testimonios de Twitter. Hay un equipo chico, un plan claro, y la decisión de hacerlo bien. Súmate desde el inicio.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// --- FinalCTA ---------------------------------------------------------------

function FinalCTA({ cfg }) {
  const v = cfg.variant;
  return (
    <section style={{
      padding: "140px 64px",
      background: v === "atmosferica"
        ? `radial-gradient(ellipse at 50% 100%, ${cfg.accent}30, transparent 60%), ${cfg.ink}`
        : cfg.ink,
      color: cfg.paper,
      borderTop: `1px solid ${cfg.line}`,
      position: "relative",
      overflow: "hidden",
    }}>
      <div style={{ maxWidth: 880, margin: "0 auto", textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 32 }}>
          <span style={{ width: 24, height: 1, background: cfg.paper, opacity: 0.4 }} />
          <span style={{ fontFamily: cfg.mono, fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: cfg.paper, opacity: 0.7 }}>Lista de espera</span>
          <span style={{ width: 24, height: 1, background: cfg.paper, opacity: 0.4 }} />
        </div>
        <h2 style={{
          fontFamily: cfg.display, fontSize: 76, lineHeight: 1.02, letterSpacing: -2, margin: 0,
          color: cfg.paper, fontWeight: 400, fontStyle: v === "atmosferica" ? "italic" : "normal",
          textWrap: "balance",
        }}>
          Planta la primera fila.
        </h2>
        <p style={{ fontFamily: cfg.body, fontSize: 18, lineHeight: 1.55, color: `${cfg.paper}b0`, margin: "28px auto 0", maxWidth: 560, textWrap: "pretty" }}>
          La beta privada abre en cuotas chicas. Los que están en la lista entran primero — y reciben el kit de hardware antes que nadie, a precio fundador.
        </p>
        <div style={{ marginTop: 48 }}>
          <FinalForm cfg={cfg} />
        </div>
      </div>
    </section>
  );
}

function FinalForm({ cfg }) {
  // Same as WaitlistForm segmented, but tuned for dark background.
  const darkCfg = { ...cfg, paper: `${cfg.paper}`, ink: cfg.paper, line: `${cfg.paper}33` };
  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <div style={{
        padding: "36px 40px",
        background: `${cfg.paper}08`,
        border: `1px solid ${cfg.paper}1f`,
        borderRadius: 2,
        backdropFilter: "blur(8px)",
      }}>
        <FinalFormInner cfg={cfg} />
      </div>
    </div>
  );
}

function FinalFormInner({ cfg }) {
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [kind, setKind] = React.useState("hobbyista");
  const [status, setStatus] = React.useState("idle");
  const [touched, setTouched] = React.useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && name.trim().length > 1;

  const submit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) { setStatus("error"); return; }
    setStatus("success");
  };

  if (status === "success") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 18, justifyContent: "center", padding: "10px 0" }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", background: cfg.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <svg width="16" height="16" viewBox="0 0 14 14" fill="none">
            <path d="M3 7.5l2.5 2.5L11 4.5" stroke={cfg.paper} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div style={{ textAlign: "left" }}>
          <div style={{ fontFamily: cfg.display, fontSize: 22, color: cfg.paper, fontWeight: 400 }}>Estás en la lista.</div>
          <div style={{ fontSize: 13.5, color: `${cfg.paper}90`, marginTop: 4 }}>Te escribimos cuando abramos la próxima cuota. Mientras tanto, te buscamos en redes.</div>
        </div>
      </div>
    );
  }

  const fieldStyle = {
    background: "transparent",
    border: "none",
    borderBottom: `1px solid ${cfg.paper}33`,
    padding: "12px 0",
    fontSize: 15.5,
    color: cfg.paper,
    fontFamily: cfg.body,
    outline: "none",
    width: "100%",
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 24, textAlign: "left" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: `${cfg.paper}99` }}>Nombre</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setStatus("idle"); }} placeholder="Como te llamamos" style={fieldStyle} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: `${cfg.paper}99` }}>Email</span>
          <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setStatus("idle"); }} placeholder="tu@email.com" style={fieldStyle} />
        </label>
      </div>
      <div>
        <div style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: `${cfg.paper}99`, marginBottom: 12 }}>Cómo cultivás</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { id: "hobbyista", label: "Hobbyista" },
            { id: "mediano", label: "Mediana escala" },
            { id: "comercial", label: "Comercial" },
            { id: "exploro", label: "Estoy explorando" },
          ].map((opt) => (
            <button key={opt.id} type="button" onClick={() => setKind(opt.id)} style={{
              padding: "9px 16px",
              background: kind === opt.id ? cfg.paper : "transparent",
              color: kind === opt.id ? cfg.ink : cfg.paper,
              border: `1px solid ${kind === opt.id ? cfg.paper : `${cfg.paper}33`}`,
              fontSize: 13,
              fontFamily: cfg.body,
              cursor: "pointer",
              borderRadius: 999,
              transition: "all 180ms ease",
            }}>{opt.label}</button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginTop: 8 }}>
        <span style={{ fontSize: 12, color: `${cfg.paper}88`, fontFamily: cfg.body }}>Sin spam. Solo cuando abrimos cuota o liberamos el hardware.</span>
        <button type="submit" style={{
          padding: "14px 26px",
          background: cfg.accent,
          color: cfg.paper,
          border: "none",
          fontFamily: cfg.body,
          fontSize: 14.5,
          fontWeight: 500,
          letterSpacing: 0.3,
          cursor: "pointer",
          borderRadius: 2,
          whiteSpace: "nowrap",
        }}>Sumarme a la lista →</button>
      </div>
      {touched && !valid && status === "error" && (
        <div style={{ fontSize: 12, color: "#e9b896", fontFamily: cfg.mono }}>Completá tu nombre y un email válido.</div>
      )}
    </form>
  );
}

// --- Footer -----------------------------------------------------------------

function Footer({ cfg }) {
  const v = cfg.variant;
  return (
    <footer style={{
      padding: "56px 64px 40px",
      background: v === "atmosferica" ? `${cfg.ink}` : cfg.ink,
      color: cfg.paper,
      fontFamily: cfg.body,
    }}>
      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr 1fr", gap: 48, paddingBottom: 48, borderBottom: `1px solid ${cfg.paper}1a` }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none">
              <path d="M11 19 C 4 19, 1 13, 1 9 C 1 5, 4 3, 11 3 C 18 3, 21 5, 21 9 C 21 13, 18 19, 11 19 Z" stroke={cfg.paper} strokeWidth="1.2" fill="none" opacity="0.9" />
              <path d="M11 19 L 11 9" stroke={cfg.paper} strokeWidth="1.2" opacity="0.9" />
              <path d="M11 12 L 6 9 M 11 12 L 16 9" stroke={cfg.paper} strokeWidth="1" opacity="0.6" />
            </svg>
            <span style={{ fontFamily: cfg.display, fontSize: 22, color: cfg.paper, letterSpacing: -0.4 }}>Canopy</span>
          </div>
          <p style={{ fontSize: 13.5, color: `${cfg.paper}99`, margin: 0, maxWidth: 320, lineHeight: 1.55 }}>
            Bitácora y monitoreo de cultivo indoor. Construido con tiempo y cuidado, igual que un buen ciclo.
          </p>
        </div>
        <FooterCol cfg={cfg} title="Producto" links={["Bitácora", "Hardware · Próximamente", "Alertas Telegram/WhatsApp", "Roadmap"]} />
        <FooterCol cfg={cfg} title="Contacto" links={["hola@canopy.farm", "Reportar un fallo", "Sugerir una idea"]} />
        <FooterCol cfg={cfg} title="Comunidad" links={["Instagram", "Twitter / X", "Telegram", "GitHub"]} />
      </div>
      <div style={{ paddingTop: 28, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: `${cfg.paper}80` }}>
        <span>© 2026 Canopy. Pre-lanzamiento — todo lo que ves está en construcción.</span>
        <span style={{ fontFamily: cfg.mono, letterSpacing: 0.6 }}>Hecho con paciencia en LatAm.</span>
      </div>
    </footer>
  );
}

function FooterCol({ cfg, title, links }) {
  return (
    <div>
      <div style={{ fontFamily: cfg.mono, fontSize: 10.5, letterSpacing: 0.8, textTransform: "uppercase", color: `${cfg.paper}99`, marginBottom: 16 }}>{title}</div>
      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        {links.map((l, i) => (
          <li key={i}>
            <a href="#" style={{ color: `${cfg.paper}cc`, textDecoration: "none", fontSize: 13.5 }}>{l}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

Object.assign(window, { Hardware, Story, FinalCTA, Footer });
