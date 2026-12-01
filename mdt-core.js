/* MDT Professionals — shared engine: records database, cloud sync, settings, page header, PDF helpers */
(function(){
const DB_KEY = "mdt_records_v1", CFG_KEY = "mdt_sync_cfg", ST_KEY = "mdt_sync_status", SEC = "d";
const MDT = window.MDT = {};
const AUTH = () => window.MDT_AUTH || { role:"developer", names:{developer:"Developer"}, can:()=>true };
MDT.can = w => AUTH().can(w);

/* ---------- records ---------- */
let _raw = null, _db = null;
function load(){ let raw = null; try{ raw = localStorage.getItem(DB_KEY); }catch(e){}
  if(_db && raw === _raw) return _db;
  let r = null; try{ r = JSON.parse(raw); }catch(e){}
  _db = (r && r.records) ? r : { version:1, records:{} }; _raw = raw; return _db; }
function save(db){ const s = JSON.stringify(db); localStorage.setItem(DB_KEY, s); _raw = s; _db = db; }
MDT.load = load;
MDT.get = key => { const x = load().records[key]; const p = x && x[SEC]; return (p && !p.deleted) ? p : null; };
MDT.list = prefix => { const db = load(), out = [];
  Object.keys(db.records).forEach(k => { if(k.indexOf(prefix) !== 0) return; const p = db.records[k][SEC]; if(p && !p.deleted) out.push(p); }); return out; };
function putRaw(key, payload){
  const db = load(); if(!db.records[key]) db.records[key] = {};
  payload.updated = new Date().toISOString(); db.records[key][SEC] = payload; save(db);
  push([{ date:key, section:SEC, updated:payload.updated, payload:payload }]);
  return true;
}
MDT.put = (key, payload) => { if(!MDT.can("edit")) return false;
  try{ return putRaw(key, payload); }catch(e){ alert("Could not save (storage full or blocked). Download a backup from Settings."); return false; } };
MDT.del = key => { if(!MDT.can("edit")) return false; try{ return putRaw(key, { deleted:true }); }catch(e){ return false; } };

/* ---------- small helpers ---------- */
MDT.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
MDT.esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
MDT.num = v => { const n = parseFloat(String(v == null ? "" : v).replace(/,/g,"")); return isFinite(n) ? n : 0; };
MDT.r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
MDT.money = n => "K " + MDT.r2(n).toLocaleString("en-US", { minimumFractionDigits:2, maximumFractionDigits:2 });
MDT.moneyP = n => "K" + MDT.r2(n).toLocaleString("en-US", { minimumFractionDigits:2, maximumFractionDigits:2 });
MDT.MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
MDT.mon = i => MDT.MONTHS[i].slice(0,3);
MDT.today = () => { const d = new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
MDT.fileDate = () => { const t = MDT.today().split("-"); return t[2]+" "+t[1]+" "+t[0]; };
MDT.thisMonth = () => MDT.today().slice(0,7);
MDT.fmtDate = s => { if(!/^\d{4}-\d{2}-\d{2}/.test(s||"")) return s || ""; const p = s.split("-"); return parseInt(p[2],10) + " " + MDT.mon(parseInt(p[1],10)-1) + " " + p[0]; };
MDT.monthLabel = ym => { const p = String(ym).split("-"); return MDT.MONTHS[parseInt(p[1],10)-1] + " " + p[0]; };
MDT.PROVINCES = ["Autonomous Region of Bougainville","Central","Chimbu (Simbu)","East New Britain","East Sepik","Eastern Highlands","Enga","Gulf","Hela","Jiwaka","Madang","Manus","Milne Bay","Morobe","National Capital District","New Ireland","Oro (Northern)","Sandaun (West Sepik)","Southern Highlands","Western (Fly)","Western Highlands","West New Britain"];
MDT.COUNTRIES = ["Australia","New Zealand","China","Philippines","Indonesia","Malaysia","Singapore","India","Japan","South Korea","Fiji","Solomon Islands","Vanuatu","Samoa","Tonga","United States","Canada","United Kingdom","Ireland","Germany","France","Netherlands","Italy","Spain","Switzerland","Sweden","Norway","Denmark","Finland","Russia","Thailand","Vietnam","Taiwan","Hong Kong","Sri Lanka","Pakistan","Bangladesh","Nepal","South Africa","Kenya","Nigeria","Ghana","Egypt","United Arab Emirates","Saudi Arabia","Israel","Turkey","Brazil","Argentina","Mexico","Other"];
MDT.toast = m => { let t = document.getElementById("toast"); if(!t){ t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
  t.textContent = m; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 2200); };
MDT.modal = (id, open) => { const m = document.getElementById(id); if(m) m.classList.toggle("open", !!open); };
MDT.download = (name, text, type) => { const b = new Blob([text], { type:type || "application/json" }), a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };

/* ---------- company settings and headings ---------- */
const DEF = { name:"Mera Digital Technologies Limited", short:"MDT", tagline:"Professionals", address:"", phone:"", email:"", website:"", tin:"",
  currency:"PGK", gst:10, validDays:30, bankName:"", bankAcName:"", bankAcNo:"", bankBranch:"", bankSwift:"",
  terms:"1. This quotation is valid for the period shown above.\n2. Prices are in Papua New Guinea Kina (PGK).\n3. A deposit may be required before work begins.\n4. Payment is due within 14 days of the invoice date unless agreed otherwise.", logo:"" };
MDT.settings = () => Object.assign({}, DEF, MDT.get("S-company") || {});
const TITLES = { "app:customers":"Customer Register", "app:payments":"Rental Payments", "app:summary":"Monthly Summary", "app:quotation":"Quotations", "app:contracts":"Partnership Contracts",
  "pdf:summary":"RENTAL PAYMENTS SUMMARY", "pdf:quote":"QUOTATION", "pdf:contract":"PARTNERSHIP AGREEMENT", "pdf:month":"MONTHLY RENTAL STATEMENT" };
MDT.TITLES = TITLES;
MDT.t = id => { const b = MDT.get("S-brand"); const v = b && b.map && b.map[id]; return (v && String(v).trim()) || TITLES[id] || id; };
MDT.company = () => { const s = MDT.settings(), b = MDT.get("S-brand"), sh = b && b.map && b.map.short; return sh && sh.trim() ? Object.assign({}, s, { short:sh.trim() }) : s; };

/* ---------- cloud sync (Google Sheet + Apps Script) ---------- */
MDT.syncCfg = () => { try{ const c = JSON.parse(localStorage.getItem(CFG_KEY)); if(c && c.url && c.key) return c; }catch(e){} return null; };
MDT.setSyncCfg = c => { if(c) localStorage.setItem(CFG_KEY, JSON.stringify(c)); else localStorage.removeItem(CFG_KEY); };
function setStatus(m){ try{ localStorage.setItem(ST_KEY, m); }catch(e){} document.querySelectorAll(".sync-status").forEach(e => e.textContent = m); }
MDT.syncStatus = () => localStorage.getItem(ST_KEY) || (MDT.syncCfg() ? "Connected" : "Not connected — saved on this device only");
async function post(items){ const c = MDT.syncCfg();
  const r = await fetch(c.url, { method:"POST", headers:{ "Content-Type":"text/plain;charset=utf-8" }, body:JSON.stringify({ key:c.key, items:items }) });
  const j = await r.json(); if(j.error) throw new Error(j.error); return j; }
let queue = [], timer = null;
function push(items){ if(!MDT.syncCfg() || !MDT.can("edit")) return; queue = queue.concat(items); clearTimeout(timer); timer = setTimeout(flush, 2500); }
async function flush(){ const map = {}; queue.forEach(it => { map[it.date+"|"+it.section] = it; }); queue = [];
  const items = Object.values(map); if(!items.length || !MDT.syncCfg()) return;
  try{ if(!navigator.onLine) throw new Error("offline"); await post(items); setStatus("Synced to the cloud — " + new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" })); }
  catch(e){ setStatus("Saved on this device — will sync when online"); } }
function normDate(d){ d = String(d); if(/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const m = d.match(/^\w{3} (\w{3}) (\d{1,2}) (\d{4})/);
  if(m){ const mo = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].indexOf(m[1]); if(mo >= 0) return m[3]+"-"+String(mo+1).padStart(2,"0")+"-"+String(m[2]).padStart(2,"0"); }
  return d; }
MDT.syncAll = async function(){
  const c = MDT.syncCfg(); if(!c) throw new Error("Not connected");
  if(!navigator.onLine) throw new Error("No internet");
  const r = await fetch(c.url + (c.url.indexOf("?") >= 0 ? "&" : "?") + "key=" + encodeURIComponent(c.key));
  const j = await r.json(); if(j.error) throw new Error(j.error);
  const db = load(), remote = {}; let got = 0;
  (j.items || []).forEach(it => {
    if(!it.payload) return; const key = String(it.date); remote[key] = it.payload;
    const loc = db.records[key] && db.records[key][SEC];
    if(!loc || String(it.payload.updated || "") > String(loc.updated || "")){ if(!db.records[key]) db.records[key] = {}; db.records[key][SEC] = it.payload; got++; } });
  save(db);
  let sent = 0;
  if(MDT.can("edit")){
    const up = []; Object.keys(db.records).forEach(k => { const p = db.records[k][SEC]; if(!p) return; const rm = remote[k];
      if(!rm || String(p.updated || "") > String(rm.updated || "")) up.push({ date:k, section:SEC, updated:p.updated, payload:p }); });
    for(let i = 0; i < up.length; i += 40){ await post(up.slice(i, i+40)); } sent = up.length; }
  setStatus("Synced to the cloud — " + new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }));
  if(typeof window.mdtAfterSync === "function" && got) window.mdtAfterSync();
  return { got:got, sent:sent };
};
MDT.autoSync = () => { if(MDT.syncCfg() && navigator.onLine) MDT.syncAll().catch(e => setStatus("Saved on this device — sync failed: " + e.message)); };

/* ---------- backup / restore ---------- */
MDT.backup = () => MDT.download("MDT backup " + MDT.today() + ".json", JSON.stringify(load()));
MDT.restore = (text) => { const j = JSON.parse(text); if(!j || !j.records) throw new Error("Not an MDT backup file");
  const db = load(); let n = 0;
  Object.keys(j.records).forEach(k => { const p = j.records[k] && j.records[k][SEC]; if(!p) return; const loc = db.records[k] && db.records[k][SEC];
    if(!loc || String(p.updated || "") >= String(loc.updated || "")){ if(!db.records[k]) db.records[k] = {}; db.records[k][SEC] = p; n++; } });
  save(db);
  if(MDT.syncCfg()) push(Object.keys(j.records).filter(k => j.records[k][SEC]).map(k => ({ date:k, section:SEC, updated:j.records[k][SEC].updated, payload:j.records[k][SEC] })));
  return n; };

/* ---------- page header ---------- */
MDT.NAV = [["index.html","Home"],["customers.html","app:customers"],["payments.html","app:payments"],["summary.html","app:summary"],["quotation.html","app:quotation"],["contracts.html","app:contracts"],["settings.html","Settings"]];
MDT.header = function(active){
  const co = MDT.company(), A = AUTH(), host = document.getElementById("mdt-header"); if(!host) return;
  const logo = co.logo ? '<img src="'+co.logo+'" alt="">' : MDT.esc(co.short || "MDT");
  const nav = MDT.NAV.map(n => '<a href="'+n[0]+'"'+(n[0] === active ? ' class="on"' : '')+'>'+MDT.esc(n[1].indexOf("app:") === 0 ? MDT.t(n[1]) : n[1])+'</a>').join("");
  host.innerHTML = '<div class="top"><div class="top-in"><div class="mark">'+logo+'</div><div class="brand"><b>'+MDT.esc(co.short)+' '+MDT.esc(co.tagline)+'</b><span>'+MDT.esc(co.name)+'</span></div>'
    + '<div class="who">'+MDT.esc((A.names && A.names[A.role]) || "")+' · <a id="mdt-logout">Log out</a></div></div></div>'
    + '<div class="navbar"><div class="navbar-in">'+nav+'</div></div>'
    + (A.role === "viewer" ? '<div class="ro-note">Viewer access — you can look at records and make PDFs, but not change anything.</div>' : '');
  const lo = document.getElementById("mdt-logout"); if(lo) lo.onclick = e => { e.preventDefault(); A.logout && A.logout(); };
  const t = document.querySelector("h1.pt"); if(t && t.dataset.t) t.textContent = MDT.t(t.dataset.t);
  const base = document.title.split(" — ")[0]; document.title = (t ? t.textContent : base) + " — " + co.short + " " + co.tagline;
  if(!document.querySelector(".foot")){ const f = document.createElement("div"); f.className = "foot"; f.textContent = "Created by Robert Wartovo"; document.body.appendChild(f); }
};

/* ---------- customers and payments data helpers ---------- */
MDT.customers = () => MDT.list("C-").sort((a,b) => String(a.name||"").localeCompare(String(b.name||""), undefined, { sensitivity:"base" }));
MDT.customer = id => MDT.get("C-" + id);
MDT.payKey = (ym, cid) => "P-" + ym + "-" + cid;
MDT.paid = rec => (rec && rec.payments || []).reduce((s,p) => s + MDT.num(p.amount), 0);
/* every customer's position for one month: due, paid, balance */
MDT.monthRows = ym => {
  const out = [];
  MDT.customers().forEach(c => {
    const rec = MDT.get(MDT.payKey(ym, c.id));
    const started = !c.start || String(c.start).slice(0,7) <= ym;
    const ended = c.end && String(c.end).slice(0,7) < ym;
    const billable = c.status !== "Inactive" && started && !ended && MDT.num(c.fee) > 0;
    if(!billable && !rec) return;
    const due = rec && rec.due != null && rec.due !== "" ? MDT.num(rec.due) : (billable ? MDT.num(c.fee) : 0);
    const paid = MDT.paid(rec);
    out.push({ c:c, rec:rec, due:due, paid:paid, bal:MDT.r2(due - paid), status: paid <= 0 ? (due > 0 ? "Unpaid" : "—") : (paid + 0.005 >= due ? "Paid" : "Part paid") });
  });
  return out;
};
MDT.where = c => c.cit === "Foreigner" ? (c.country || "Foreigner") : [c.town, c.province].filter(Boolean).join(", ");

/* ---------- PDF helpers (jsPDF) ---------- */
MDT.NAVY = [11,37,69]; MDT.TEAL = [19,163,180];
MDT.pdfHeader = function(doc, title, subtitle){
  const co = MDT.company(), W = doc.internal.pageSize.getWidth();
  doc.setFillColor.apply(doc, MDT.NAVY); doc.rect(0, 0, W, 30, "F");
  doc.setFillColor.apply(doc, MDT.TEAL); doc.rect(0, 30, W, 1.6, "F");
  let x = 14;
  if(co.logo){ try{ doc.addImage(co.logo, "PNG", 14, 5, 20, 20); x = 38; }catch(e){} }
  doc.setTextColor(255,255,255); doc.setFont("helvetica","bold"); doc.setFontSize(15); doc.text(co.name, x, 12);
  doc.setFont("helvetica","normal"); doc.setFontSize(8.5);
  const l1 = [co.address, co.phone && ("Tel: "+co.phone)].filter(Boolean).join("   |   "), l2 = [co.email, co.website, co.tin && ("TIN: "+co.tin)].filter(Boolean).join("   |   ");
  if(l1) doc.text(l1, x, 18); if(l2) doc.text(l2, x, 23);
  doc.setFont("helvetica","bold"); doc.setFontSize(13); doc.text(title, W - 14, 12, { align:"right" });
  if(subtitle){ doc.setFont("helvetica","normal"); doc.setFontSize(9); doc.text(subtitle, W - 14, 19, { align:"right" }); }
  doc.setTextColor(27,42,58); return 40;
};
MDT.pdfFooter = function(doc){
  const n = doc.internal.getNumberOfPages(), co = MDT.company();
  for(let i = 1; i <= n; i++){ doc.setPage(i); const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    doc.setDrawColor(219,227,238); doc.line(14, H-13, W-14, H-13); doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.setTextColor(100,116,139);
    doc.text(co.name + " — generated " + MDT.fmtDate(MDT.today()) + " " + new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}), 14, H-8);
    doc.text("Page " + i + " of " + n, W-14, H-8, { align:"right" }); }
};
/* keep a block together: if it will not fit on this page, start a new page first */
MDT.pdfEnsure = function(doc, y, h){ const H = doc.internal.pageSize.getHeight(); if(y + h > H - 18){ doc.addPage(); return 18; } return y; };
MDT.pdfPara = function(doc, text, x, y, w, size, lead){   // writes a paragraph without letting it split over two pages
  doc.setFontSize(size || 9.5); const lines = doc.splitTextToSize(String(text), w), lh = lead || (size || 9.5) * 0.45 + 1.4;
  y = MDT.pdfEnsure(doc, y, lines.length * lh + 2); doc.text(lines, x, y); return y + lines.length * lh; };
MDT.pdfOK = () => !!(window.jspdf && window.jspdf.jsPDF);
MDT.pdfSave = (doc, name) => { MDT.pdfFooter(doc); doc.save(String(name).replace(/[\\/:*?"<>|]/g, " ")); };

if("serviceWorker" in navigator && /^https?:/.test(location.protocol)){ window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); }); }
document.addEventListener("DOMContentLoaded", () => { MDT.header(document.body.dataset.page); setTimeout(MDT.autoSync, 400); });
})();
