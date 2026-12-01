// Mes Clims — pilotage infrarouge direct depuis le téléphone
const IR = window.IRCODES;
const PROTOCOLS = Object.keys(IR);
const MODES = [["cool","Froid","❄︎"],["auto","Auto","A"],["dry","Déshum.","💧"],["fan","Ventil.","🌀"]];
const FANS = [["auto","Auto"],["low","1"],["medium","2"],["high","3"]];
const DEF_ROOMS = [{id:"chambre",name:"Chambre"},{id:"salon",name:"Salon"},{id:"bureau",name:"Bureau"}];
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

const mem = {};
const store = {
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return k in mem?mem[k]:d}},
  set(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};

let cfg = store.get("clim_cfg", DEF_ROOMS.map(r=>({...r, proto:"GREE"})));
cfg.forEach(r=>{ if(!IR[r.proto]) r.proto="GREE"; });
let st = store.get("clim_state", {});
cfg.forEach(r=>{ st[r.id]=Object.assign({power:false,mode:"cool",temp:24,fan:"auto",swing:false,light:true}, st[r.id]||{}); });
let cur = store.get("clim_cur", cfg[0].id);
const $ = id => document.getElementById(id);

// ---------- Infrarouge ----------
const bridge = window.Android || null;
const hasIr = !!(bridge && bridge.hasIr && bridge.hasIr());

function decode(proto, code){
  const d = IR[proto].durs; const out = new Array(code.length);
  for(let i=0;i<code.length;i++) out[i]=d[B64.indexOf(code[i])];
  return out;
}
function stateKey(proto, s){
  const P = IR[proto];
  if(!s.power) return "off";
  let k = `${s.mode}_${s.temp}_${s.fan}`;
  if(P.swing==="state") k += "_" + (s.swing?1:0);
  if(P.light==="state") k += "_" + (s.light?1:0);
  return k;
}
// Renvoie la liste des durées (µs, marque/espace alternés) pour une action
function buildPattern(proto, s, action){
  const P = IR[proto];
  if(action==="light" && P.light==="toggle") return decode(proto, P.toggles.light);
  if(action==="swing" && P.swing==="toggle") return decode(proto, P.toggles.swing);
  return decode(proto, P.frames[stateKey(proto, s)]);
}
function transmit(r, action){
  const pattern = buildPattern(r.proto, st[r.id], action);
  store.set("clim_state", st);
  $("panel").classList.remove("flash"); void $("panel").offsetWidth; $("panel").classList.add("flash");
  if(!hasIr) return true;
  const ok = bridge.transmit(IR[r.proto].freq, pattern.join(","));
  if(!ok) toast("Échec de l'envoi infrarouge");
  return ok;
}
let deb; function sendSoon(){ const r=room(); clearTimeout(deb); deb=setTimeout(()=>transmit(r,"state"),300); }

// ---------- Interface ----------
function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("show"),2200)}
function room(){return cfg.find(r=>r.id===cur)||cfg[0]}
function modeName(m){return MODES.find(x=>x[0]===m)[1]}

function renderRooms(){
  $("rooms").innerHTML = cfg.map(r=>{const s=st[r.id];
    return `<button class="room ${r.id===cur?"sel":""}" data-id="${r.id}"><span class="dot ${s.power?"on":""}"></span><div class="n">${r.name}</div><div class="s">${s.power?s.temp+"° · "+modeName(s.mode):"Éteint"}</div></button>`}).join("");
  const n = cfg.filter(r=>st[r.id].power).length;
  $("summary").textContent = n ? `${n} allumé${n>1?"s":""} sur ${cfg.length}` : "Tous éteints";
}
function render(){
  const r=room(), s=st[r.id];
  $("roomTitle").textContent=r.name; $("proto").textContent=r.proto;
  $("temp").textContent=s.temp;
  $("modeLbl").textContent=s.power?modeName(s.mode):"Éteint";
  const frac=(s.temp-16)/14; $("arc").setAttribute("stroke-dasharray",`${(207.3*frac).toFixed(1)} 276.5`);
  $("arc").style.stroke=s.power?"var(--acc)":"#3a4766";
  $("power").classList.toggle("on",s.power); $("powerTxt").textContent=s.power?"Éteindre":"Allumer";
  $("modes").innerHTML=MODES.map(m=>`<button class="chip ${s.mode===m[0]?"sel":""}" data-mode="${m[0]}"><i>${m[2]}</i>${m[1]}</button>`).join("");
  $("fans").innerHTML=FANS.map(f=>`<button class="chip ${s.fan===f[0]?"sel":""}" data-fan="${f[0]}">${f[1]}</button>`).join("");
  $("light").classList.toggle("on",s.light); $("swing").classList.toggle("on",s.swing);
  $("ctl").classList.toggle("dis",!s.power||s.mode==="fan");
  $("opts").classList.toggle("dis",!s.power);
  $("noIr").hidden=hasIr;
  renderRooms();
}

$("rooms").onclick=e=>{const b=e.target.closest(".room");if(!b)return;cur=b.dataset.id;store.set("clim_cur",cur);render()};
$("plus").onclick=()=>{const s=st[cur];if(s.temp<30){s.temp++;render();sendSoon()}};
$("minus").onclick=()=>{const s=st[cur];if(s.temp>16){s.temp--;render();sendSoon()}};
$("power").onclick=()=>{const s=st[cur];s.power=!s.power;render();transmit(room(),"state")};
$("modes").onclick=e=>{const b=e.target.closest("[data-mode]");if(!b)return;st[cur].mode=b.dataset.mode;render();transmit(room(),"state")};
$("fans").onclick=e=>{const b=e.target.closest("[data-fan]");if(!b)return;st[cur].fan=b.dataset.fan;render();transmit(room(),"state")};
$("swing").onclick=()=>{st[cur].swing=!st[cur].swing;render();transmit(room(),"swing")};
$("light").onclick=()=>{const s=st[cur];s.light=!s.light;render();if(transmit(room(),"light"))toast(s.light?"Lumière de la clim allumée":"Lumière de la clim éteinte")};

function openCfg(){
  $("cfgList").innerHTML=cfg.map((r,i)=>`<div class="cfg"><b>${r.name}</b>
    <div class="row"><div><label>Nom</label><input data-i="${i}" data-k="name" value="${r.name}"></div>
    <div><label>Protocole</label><select data-i="${i}" data-k="proto">${PROTOCOLS.map(p=>`<option ${p===r.proto?"selected":""}>${p}</option>`).join("")}</select></div></div>
    <button class="smallbtn" data-test="${i}">Tester : allumer en Froid 24°</button></div>`).join("");
  $("sheet").classList.add("open");
}
function readCfg(){document.querySelectorAll("#cfgList [data-k]").forEach(el=>{cfg[el.dataset.i][el.dataset.k]=el.value.trim()||cfg[el.dataset.i][el.dataset.k]})}
$("openCfg").onclick=openCfg;
$("closeCfg").onclick=()=>$("sheet").classList.remove("open");
$("saveCfg").onclick=()=>{readCfg();store.set("clim_cfg",cfg);$("sheet").classList.remove("open");render();toast("Réglages enregistrés")};
$("cfgList").onclick=e=>{const b=e.target.closest("[data-test]");if(!b)return;readCfg();const r=cfg[b.dataset.test];
  Object.assign(st[r.id],{power:true,mode:"cool",temp:24,fan:"auto"});
  const ok=transmit(r,"state");
  b.textContent=!hasIr?"Mode démo : pas d'émetteur IR":ok?`Envoyé en ${r.proto} — la clim a bipé ? Sinon, changez de protocole`:"Échec de l'envoi";
};
$("sheet").onclick=e=>{if(e.target.id==="sheet")$("sheet").classList.remove("open")};

render();
