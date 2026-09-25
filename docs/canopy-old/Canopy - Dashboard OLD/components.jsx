// components.jsx — Canopy · Espacio (Carpa A)
const { useState, useEffect, useRef } = React;

/* ---------------- minimal line icons (1.6 stroke) ---------------- */
const I = {
  back: (p) => <svg width="19" height="19" viewBox="0 0 24 24" fill="none" {...p}><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  dots: (p) => <svg width="19" height="19" viewBox="0 0 24 24" fill="none" {...p}><circle cx="12" cy="5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="19" r="1.5" fill="currentColor"/></svg>,
  arrow: (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" {...p}><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  arrowUR: (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" {...p}><path d="M7 17L17 7M9 7h8v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  drop: (p) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" {...p}><path d="M12 3.5s6 6.4 6 10.4a6 6 0 11-12 0c0-4 6-10.4 6-10.4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg>,
  note: (p) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" {...p}><path d="M5 4.5h14v15H5zM8.5 9h7M8.5 13h7M8.5 17h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  wave: (p) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" {...p}><path d="M3 12h3l2.5-6 4 13 3-9 2 4h3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  sensor: (p) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" {...p}><circle cx="12" cy="12" r="2.4" stroke="currentColor" strokeWidth="1.6"/><path d="M7.7 7.7a6 6 0 000 8.6M16.3 16.3a6 6 0 000-8.6M5 5a9.4 9.4 0 000 14M19 19a9.4 9.4 0 000-14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
  leaf: (p) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" {...p}><path d="M5 19c0-8 6-13 14-13 0 8-5 14-13 14-1 0-1-1-1-1zM7 17c3.5-3.5 6-6 9-7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  plus: (p) => <svg width="17" height="17" viewBox="0 0 24 24" fill="none" {...p}><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>,
  alert: (p) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" {...p}><path d="M12 8v5M12 16.5v.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5"/></svg>,
  clock: (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" {...p}><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5"/><path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
};

/* ---------------- data ---------------- */
const AMBIENT = { temp: '24.2', tempU:'°C', hr:'59', hrU:'%', lux:'42.2k', luxU:'lux', vpd:'0.94', vpdU:'kPa' };

const PLANTS = [
  { id:'01', variety:'Lemon Haze',     feno:'P-2', stage:'Vegetativa', day:24, ecIn:'1.36', ecRun:'1.75', ph:'6.07', water:'hace 3 h' },
  { id:'02', variety:'Lemon Haze',     feno:'P-5', stage:'Vegetativa', day:24, ecIn:'1.37', ecRun:'1.87', ph:'5.92', water:'hace 3 h', phOut:true },
  { id:'03', variety:'Northern Lights',feno:'P-1', stage:'Vegetativa', day:21, ecIn:'1.36', ecRun:'1.49', ph:'6.21', water:'ayer' },
];

const ACTIVITY = [
  { type:'Riego', kind:'water', plant:'Planta 01', when:'hace 3 h', sum:<>EC <span className="mono">1.36</span> → runoff <span className="mono">1.75</span> · pH <span className="mono">6.07</span></> },
  { type:'Riego', kind:'water', plant:'Planta 02', when:'hace 3 h', sum:<>EC <span className="mono">1.37</span> → runoff <span className="mono">1.87</span> · pH <span className="mono">5.92</span></> },
  { type:'Nota',  kind:'note',  plant:'Planta 02', when:'ayer',     sum:<em>“Hojas inferiores amarillean levemente”</em> },
  { type:'Lectura de ambiente', kind:'read', plant:null, when:'hace 3 h', sum:<><span className="mono">24.2 °C</span> / <span className="mono">59 % HR</span></> },
];

/* ---------------- Header ---------------- */
function Header(){
  return (
    <div className="hdr">
      <button className="icon-btn" aria-label="Volver a Inicio">{I.back()}</button>
      <div className="hdr-title">
        <h1>Carpa A</h1>
        <span className="stage-pill"><span className="dot"></span>Vegetativa</span>
      </div>
      <button className="icon-btn" aria-label="Ajustes del espacio">{I.dots()}</button>
    </div>
  );
}

/* ---------------- Ambient hero ---------------- */
function Ambient({ live, outOfRange }){
  const metrics = [
    { k:'Temp',  v:AMBIENT.temp, u:AMBIENT.tempU, ok:true },
    { k:'Humedad', v:AMBIENT.hr, u:AMBIENT.hrU, ok:true },
    { k:'Lux',   v:AMBIENT.lux, u:'', sub:'42 200 lx', ok:true },
    { k:'VPD',   v:AMBIENT.vpd, u:AMBIENT.vpdU, ok:true, calc:true },
  ];
  return (
    <div className="ambient">
      <div className="ambient-top">
        <span className="eyebrow">Ambiente · el aire compartido</span>
        {live
          ? <span className="live-badge"><span className="pulse"></span>En vivo</span>
          : <span className="status">{I.clock({style:{opacity:.6}})} hace 3 h</span>}
      </div>

      <div className="metrics">
        {metrics.map((m,i)=>(
          <div className="metric" key={i}>
            <div className="ml">
              <span className="eyebrow">{m.k}</span>
              <span className={'rdot'+(m.ok?'':' warn')}></span>
            </div>
            <div className="val">{m.v}{m.u && <span className="u">{m.u}</span>}</div>
            <div className="sub">{m.calc ? 'calculado · temp + hr' : (m.sub || (m.ok ? 'en rango' : 'fuera de rango'))}</div>
          </div>
        ))}
      </div>

      <div className="ambient-foot">
        {live
          ? <span className="status" style={{color:'rgba(238,240,232,.6)'}}>Sensor ESP32 · última señal hace 12 s</span>
          : <>
              <span className="status">Última lectura · hace 3 h</span>
              <a className="nudge">Conecta un sensor para datos en vivo {I.arrow()}</a>
            </>}
      </div>
    </div>
  );
}

/* ---------------- Plant card ---------------- */
function PlantCard({ p, showVpd, outOfRange }){
  const flagged = outOfRange && p.phOut;
  return (
    <div className="pcard">
      <div className="pcard-top">
        <div>
          <div className="pcard-id">
            <span className="num">Planta {p.id}</span>
            <span className="variety">{p.variety}</span>
          </div>
          <div className="pcard-meta">{p.stage} · Día {p.day}</div>
        </div>
        <span className="feno">{p.feno}</span>
      </div>

      <div className="pgrid">
        <div className="pg">
          <span className="eyebrow">EC entrada</span>
          <div className="v">{p.ecIn}<span className="u">mS</span></div>
        </div>
        <div className="pg">
          <span className="eyebrow">EC runoff</span>
          <div className="v">{p.ecRun}<span className="u">mS</span></div>
        </div>
        <div className="pg">
          <span className="eyebrow">pH</span>
          <div className={'v'+(flagged?' flag':'')}>{p.ph}{flagged && <span className="warnflag">{I.alert()}</span>}</div>
        </div>
      </div>

      {flagged && (
        <div className="outnote">{I.alert()} pH bajo la meta 6.0–6.5 · revisa la próxima nutrición</div>
      )}

      <div className="pcard-foot">
        <span className="lastwater">{I.drop()} Último riego · {p.water}</span>
        <span className="ver">Ver {I.arrowUR()}</span>
      </div>
    </div>
  );
}

/* ---------------- Activity feed ---------------- */
function Activity(){
  return (
    <div className="feed">
      {ACTIVITY.map((e,i)=>(
        <div className="ev" key={i}>
          <div className={'ev-ic '+(e.kind==='note'?'note':e.kind==='read'?'read':'')}>
            {e.kind==='water'?I.drop():e.kind==='note'?I.note():I.wave()}
          </div>
          <div className="ev-body">
            <div className="ev-line1">
              <span className="ev-type">{e.type}{e.plant && <span style={{color:'var(--ink-3)',fontWeight:400}}> · {e.plant}</span>}</span>
              <span className="ev-when">{e.when}</span>
            </div>
            <div className="ev-sum">{e.sum}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Empty states ---------------- */
function EmptyPlants({ onAdd }){
  return (
    <div className="empty">
      <div className="ico">{I.leaf()}</div>
      <h3>Aún no hay plantas</h3>
      <p>Agrega tu primera planta para empezar a seguir su variedad, fenotipo y nutrición.</p>
      <button className="btn" onClick={onAdd}>{I.plus()} Agregar planta</button>
    </div>
  );
}
function EmptyAmbient(){
  return (
    <div className="ambient" style={{paddingTop:26,paddingBottom:24}}>
      <div className="ambient-top"><span className="eyebrow">Ambiente · el aire compartido</span></div>
      <div style={{textAlign:'center',padding:'14px 6px 6px'}}>
        <div style={{color:'rgba(191,230,196,.9)',marginBottom:12,display:'flex',justifyContent:'center'}}>{I.sensor({width:30,height:30})}</div>
        <div style={{fontFamily:'var(--display)',fontSize:20,color:'#f3f5ee',marginBottom:6}}>Sin lecturas todavía</div>
        <div style={{fontSize:13,color:'rgba(238,240,232,.62)',maxWidth:250,margin:'0 auto',lineHeight:1.5}}>
          Registra tu primera lectura de ambiente — con solo temperatura y humedad calculamos tu VPD.
        </div>
      </div>
    </div>
  );
}

/* ---------------- Register sheet ---------------- */
function RegisterSheet({ open, onClose }){
  return (
    <>
      <div className={'scrim'+(open?' open':'')} onClick={onClose}></div>
      <div className={'sheet'+(open?' open':'')} role="dialog" aria-modal="true">
        <div className="grab"></div>
        <h3>Registrar</h3>
        <div className="sub">Tres movimientos, sin ceremonias. ¿Qué anotas?</div>
        <div className="choices">
          <button className="choice" onClick={onClose}>
            <span className="ci amb">{I.wave({stroke:'currentColor'})}</span>
            <span className="ct"><strong>Lectura de ambiente</strong><span>Temp · HR · Lux — el VPD se calcula solo</span></span>
            <span className="arr">{I.arrow()}</span>
          </button>
          <button className="choice" onClick={onClose}>
            <span className="ci water">{I.drop()}</span>
            <span className="ct"><strong>Riego / Nutrición</strong><span>EC entrada · EC runoff · pH por planta</span></span>
            <span className="arr">{I.arrow()}</span>
          </button>
          <button className="choice" onClick={onClose}>
            <span className="ci note">{I.note()}</span>
            <span className="ct"><strong>Nota / Foto</strong><span>Una observación o imagen del cultivo</span></span>
            <span className="arr">{I.arrow()}</span>
          </button>
        </div>
      </div>
    </>
  );
}

Object.assign(window, { I, AMBIENT, PLANTS, ACTIVITY, Header, Ambient, PlantCard, Activity, EmptyPlants, EmptyAmbient, RegisterSheet });
