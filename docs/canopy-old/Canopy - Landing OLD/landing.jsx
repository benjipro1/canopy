// landing.jsx — Landing wrapper. Builds `cfg` from variant + theme and renders all sections.

function buildCfg(variant, dark) {
  // Palettes per theme
  const light = {
    paper:    "#f4f1ea",
    paperAlt: "#efeadf",
    ink:      "#1a1d18",
    inkSoft:  "#3a3d36",
    mute:     "#6c6e64",
    line:     "#d8d3c6",
    accent:   "#2d4a3e",
    accentSoft: "#4a5d3a",
  };
  const dk = {
    paper:    "#15171a",
    paperAlt: "#1c1f1d",
    ink:      "#ece8de",
    inkSoft:  "#c8c3b4",
    mute:     "#8c8c80",
    line:     "#2c2f2b",
    accent:   "#8ab59a",
    accentSoft: "#6a8f7a",
  };
  const palette = dark ? dk : light;

  // Display font varies by variant; body stays as IBM Plex Sans throughout
  const displayFonts = {
    editorial:    "'Fraunces', 'Newsreader', serif",
    producto:     "'Fraunces', serif",
    atmosferica:  "'Newsreader', 'Instrument Serif', serif",
  };

  return {
    variant,
    dark,
    ...palette,
    display: displayFonts[variant],
    body: "'IBM Plex Sans', system-ui, sans-serif",
    mono: "'IBM Plex Mono', monospace",
  };
}

function Landing({ variant = "editorial", dark = false }) {
  const cfg = buildCfg(variant, dark);
  return (
    <div style={{
      background: cfg.paper,
      color: cfg.ink,
      fontFamily: cfg.body,
      minHeight: "100%",
      position: "relative",
    }}>
      <TopNav cfg={cfg} />
      <Hero cfg={cfg} />
      <Problem cfg={cfg} />
      <Solution cfg={cfg} />
      <HowItWorks cfg={cfg} />
      <PlantControl cfg={cfg} />
      <Hardware cfg={cfg} />
      <Story cfg={cfg} />
      <FinalCTA cfg={cfg} />
      <Footer cfg={cfg} />
    </div>
  );
}

Object.assign(window, { Landing, buildCfg });
