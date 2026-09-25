// app.jsx — Canopy · Espacio (Carpa A)

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "estado": "Manual",
  "accent": "#2d4a3e",
  "layout": "Móvil"
}/*EDITMODE-END*/;

const STATE_LABELS = ["Manual", "En vivo", "Fuera de rango", "Vacío"];

function App(){
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [sheet, setSheet] = useState(false);

  const live    = t.estado === "En vivo";
  const outRange = t.estado === "Fuera de rango";
  const empty   = t.estado === "Vacío";
  const desktop = t.layout === "Escritorio";

  // close sheet on Escape
  useEffect(()=>{
    const h = (e)=>{ if(e.key==='Escape') setSheet(false); };
    window.addEventListener('keydown', h); return ()=>window.removeEventListener('keydown', h);
  },[]);

  const rootStyle = { '--accent': t.accent };

  const plantsCount = empty ? 0 : PLANTS.length;
  const varieties = empty ? 0 : new Set(PLANTS.map(p=>p.variety)).size;

  const AmbientBlock = empty
    ? <EmptyAmbient />
    : <Ambient live={live} outOfRange={outRange} />;

  const PlantsBlock = (
    <>
      <div className="sec">
        <h2>Plantas</h2>
        {!empty && <span className="count">{plantsCount} plantas · {varieties} variedades</span>}
      </div>
      {empty
        ? <EmptyPlants onAdd={()=>setSheet(true)} />
        : <div className="plants">
            {PLANTS.map((p,i)=>(
              <div className="reveal" style={{'--d':(180+i*90)+'ms'}} key={p.id}>
                <PlantCard p={p} outOfRange={outRange} />
              </div>
            ))}
          </div>}
    </>
  );

  const ActivityBlock = !empty && (
    <>
      <div className="sec"><h2>Actividad reciente</h2></div>
      <div className="reveal" style={{'--d':'420ms'}}><Activity /></div>
    </>
  );

  return (
    <div className="stage">
      <div className={'app'+(desktop?' desktop':'')} style={rootStyle}>
        <div className="screen">
          <div className="reveal" style={{'--d':'0ms'}}><Header /></div>

          {desktop ? (
            <div className="colwrap">
              <div className="col-left">
                <div className="reveal" style={{'--d':'80ms'}}>{AmbientBlock}</div>
                {ActivityBlock}
              </div>
              <div className="col-right">
                {PlantsBlock}
              </div>
            </div>
          ) : (
            <>
              <div className="reveal" style={{'--d':'80ms'}}>{AmbientBlock}</div>
              {PlantsBlock}
              {ActivityBlock}
              <div className="botspace"></div>
            </>
          )}
        </div>

        <button className="fab" onClick={()=>setSheet(true)}>{I.plus()} Registrar</button>
        <RegisterSheet open={sheet} onClose={()=>setSheet(false)} />

        <TweaksPanel>
          <TweakSection label="Estado de la pantalla" />
          <TweakSelect label="Estado" value={t.estado} options={STATE_LABELS}
                       onChange={(v)=>setTweak('estado', v)} />
          <TweakSection label="Identidad" />
          <TweakColor label="Verde de acento" value={t.accent}
                      options={["#2d4a3e", "#6b7f5e", "#3f5a45", "#869a6f"]}
                      onChange={(v)=>setTweak('accent', v)} />
          <TweakSection label="Disposición" />
          <TweakRadio label="Vista" value={t.layout} options={["Móvil", "Escritorio"]}
                      onChange={(v)=>setTweak('layout', v)} />
        </TweaksPanel>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
