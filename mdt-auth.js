/* MDT Professionals — sign-in with 4 levels: Viewer, Co-worker, Administrator, Developer.
   Passwords live (scrambled) in mdt-passwords.js. Make new ones with make-passwords.html.
   NOTE: a simple door lock for a website with no server. It keeps casual users out; it is not bank-level security. */
(function(){
  // ---- SHA-256 (small, works on every browser, also without https) ----
  function sha256(ascii){
    function rr(v,a){ return (v>>>a)|(v<<(32-a)); }
    var mp=Math.pow, mw=mp(2,32), i, j, res="", words=[], len=ascii.length*8, hash=[], k=[], pc=0, ic={};
    for(var c=2;pc<64;c++){ if(!ic[c]){ for(i=0;i<313;i+=c) ic[i]=c; hash[pc]=(mp(c,.5)*mw)|0; k[pc++]=(mp(c,1/3)*mw)|0; } }
    ascii+="\x80"; while(ascii.length%64-56) ascii+="\x00";
    for(i=0;i<ascii.length;i++){ j=ascii.charCodeAt(i); if(j>>8) return ""; words[i>>2]|=j<<((3-i)%4)*8; }
    words[words.length]=((len/mw)|0); words[words.length]=(len);
    for(j=0;j<words.length;){
      var w=words.slice(j,j+=16), old=hash; hash=hash.slice(0,8);
      for(i=0;i<64;i++){
        var w15=w[i-15], w2=w[i-2], a=hash[0], e=hash[4];
        var t1=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]+(w[i]=(i<16)?w[i]:(w[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
        var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
        hash=[(t1+t2)|0].concat(hash); hash[4]=(hash[4]+t1)|0;
      }
      for(i=0;i<8;i++) hash[i]=(hash[i]+old[i])|0;
    }
    for(i=0;i<8;i++) for(j=3;j+1;j--){ var b=(hash[i]>>(j*8))&255; res+=((b<16)?0:"")+b.toString(16); }
    return res;
  }
  function hashPw(pw){ return sha256("mdt-pro|" + unescape(encodeURIComponent(String(pw).trim()))); }
  var NAMES = { viewer:"Viewer", coworker:"Co-worker", admin:"Administrator", developer:"Developer" };
  var KEY = "mdt_auth", PW = window.MDT_PW || {};
  var AUTH = { role:null, hash:hashPw, names:NAMES };
  window.MDT_AUTH = AUTH;
  AUTH.can = function(what){
    var r = AUTH.role;
    if(what === "edit") return r === "coworker" || r === "admin" || r === "developer";
    if(what === "admin") return r === "admin" || r === "developer";   // backup, restore, delete, company profile
    if(what === "brand") return r === "developer";                    // headings and titles
    return true;                                                      // view, PDF, cloud connect: everyone
  };
  if(window.MDT_NOGATE) return;
  var stored = null; try{ stored = JSON.parse(localStorage.getItem(KEY)); }catch(e){}
  var MAX_AGE = 7*60*1000;   // log out after 7 minutes of no activity
  function fresh(st){ return st && typeof st.t === "number" && (Date.now() - st.t) < MAX_AGE && st.t <= Date.now() + 60000; }
  if(stored && PW[stored.role] && stored.h === PW[stored.role] && fresh(stored)) AUTH.role = stored.role;
  function logout(){ try{ localStorage.removeItem(KEY); }catch(e){} location.reload(); }
  AUTH.logout = logout;
  var cl = document.documentElement.classList;
  if(AUTH.role){
    if(!AUTH.can("edit")) cl.add("mdt-ro");
    if(!AUTH.can("admin")) cl.add("mdt-noadmin");
    if(!AUTH.can("brand")) cl.add("mdt-nodev");

  // auto log out after 7 minutes without touching the screen (every device, every page)
  var __last = 0;
  function bump(){ var n = Date.now(); if(n - __last < 5000) return; __last = n; try{ var s = JSON.parse(localStorage.getItem(KEY)); if(s && fresh(s)){ s.t = n; localStorage.setItem(KEY, JSON.stringify(s)); } }catch(e){} }
  ["pointerdown","keydown","touchstart","scroll","mousemove","input"].forEach(function(ev){ document.addEventListener(ev, bump, {passive:true, capture:true}); });
    setInterval(function(){ var st=null; try{ st = JSON.parse(localStorage.getItem(KEY)); }catch(e){} if(!fresh(st)) logout(); }, 15000);
    document.addEventListener("visibilitychange", function(){ if(!document.hidden){ var st=null; try{ st = JSON.parse(localStorage.getItem(KEY)); }catch(e){} if(!fresh(st)) logout(); } });
    return;
  }
  var st = document.createElement("style");
  st.textContent = "body>*:not(#mdt-gate){display:none!important} body{background:#0b2545!important}";
  document.documentElement.appendChild(st);
  document.addEventListener("DOMContentLoaded", function(){
    var d = document.createElement("div"); d.id = "mdt-gate";
    d.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(160deg,#0b2545,#13315c);z-index:100000;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:16px;";
    d.innerHTML = '<form id="mdt-gate-form" style="background:#fff;border-radius:14px;padding:26px 22px;max-width:350px;width:100%;text-align:center;border-top:5px solid #13a3b4;box-shadow:0 20px 50px rgba(0,0,0,.35);">'
      + '<div style="width:54px;height:54px;border-radius:12px;background:#0b2545;color:#fff;font-weight:800;font-size:17px;letter-spacing:.04em;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;border-bottom:3px solid #13a3b4;">MDT</div>'
      + '<div style="font-size:19px;font-weight:700;color:#0b2545;">MDT Professionals</div>'
      + '<div style="font-size:12.5px;color:#64748b;margin:3px 0 16px;">Mera Digital Technologies Limited</div>'
      + '<input id="mdt-gate-pw" type="password" autocomplete="current-password" placeholder="Password" style="width:100%;box-sizing:border-box;font-size:17px;padding:11px;border:1px solid #dbe3ee;border-radius:8px;text-align:center;">'
      + '<div id="mdt-gate-msg" style="color:#b3261e;font-size:13px;min-height:18px;margin:8px 0;"></div>'
      + '<button type="submit" style="width:100%;border:0;border-radius:8px;padding:12px;font-size:15px;font-weight:700;background:#0b2545;color:#fff;cursor:pointer;">Sign in</button>'
      + '<div style="margin:16px auto 0;width:56px;height:2px;background:#13a3b4;border-radius:2px;"></div>'
      + '<div style="margin-top:10px;font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:#0b2545;font-weight:600;">Created by Robert Wartovo</div></form>';
    document.body.appendChild(d);
    var inp = document.getElementById("mdt-gate-pw"); setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 50);
    document.getElementById("mdt-gate-form").addEventListener("submit", function(ev){
      ev.preventDefault();
      var h = hashPw(inp.value), role = null;
      ["developer","admin","coworker","viewer"].forEach(function(r){ if(!role && PW[r] && PW[r] === h) role = r; });
      if(!role){ document.getElementById("mdt-gate-msg").textContent = "Wrong password. Try again."; inp.value = ""; return; }
      try{ localStorage.setItem(KEY, JSON.stringify({ role:role, h:h, t:Date.now() })); }catch(e){}
      location.reload();
    });
  });
})();
