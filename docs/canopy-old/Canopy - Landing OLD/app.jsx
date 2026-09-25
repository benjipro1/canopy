// app.jsx — Top-level: Design Canvas with 3 landing variations + Tweaks panel.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "dark": false,
}/*EDITMODE-END*/;

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  // Each artboard renders a full Landing. Heights chosen empirically to fit content.
  const W = 1280;
  const H = 5800;

  return (
    <React.Fragment>
      <DesignCanvas>
        <DCSection
          id="canopy-landing"
          title="Canopy — Landing"
          subtitle="Dirección B · Producto — schematic, datos, hardware en detalle"
        >
          <DCArtboard id="producto" label="Landing · Producto" width={W} height={H}>
            <Landing variant="producto" dark={t.dark} />
          </DCArtboard>
        </DCSection>

        <DCPostIt x={W + 80} y={-40} color="cream">
          <strong>Cómo leer esto</strong><br />
          Haz click en la artboard para abrirla en pantalla completa. Esc para volver al canvas.<br /><br />
          El formulario de email es funcional (mock — valida y muestra estado de éxito).
        </DCPostIt>
        <DCPostIt x={W + 80} y={260} color="sage">
          <strong>Pendiente</strong><br />
          · Fotos reales del cultivo y del kit reemplazan los placeholders rayados.<br />
          · Versión responsive (móvil) en pasada siguiente.<br />
          · Vista en inglés cuando el copy esté cerrado.
        </DCPostIt>
      </DesignCanvas>

      <TweaksPanel title="Canopy · Tweaks">
        <TweakSection label="Tema" />
        <TweakToggle
          label="Modo oscuro"
          value={t.dark}
          onChange={(v) => setTweak('dark', v)}
        />
        <TweakSection label="Navegación" />
        <div style={{ fontSize: 11.5, color: "#0009", lineHeight: 1.55, padding: "4px 2px" }}>
          Haz click en cualquier artboard para abrirla en pantalla completa. Usa ←/→ para comparar variaciones y Esc para volver al canvas.
        </div>
      </TweaksPanel>
    </React.Fragment>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
