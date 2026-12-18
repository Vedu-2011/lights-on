import { chromium } from "/Users/mellamputi_vedhanth/Hackathons/_worktrees/hackstead--codex-c/node_modules/@playwright/test/index.mjs";
const base = "http://localhost:3025";
const lum = (c) => { const [r,g,b] = c.map((v)=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4}); return 0.2126*r+0.7152*g+0.0722*b; };
const ratio = (a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const b = await chromium.launch(); const ctx = await b.newContext({ viewport:{width:375,height:800} }); const page = await ctx.newPage();
const res = {};
// skip link
await page.goto(base+"/county/53033"); await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
res.skip = await page.evaluate(()=>({ hash: location.hash, active: document.activeElement?.tagName+"#"+document.activeElement?.id, scrollY }));
// ring contrast against the surface behind every focusable thing, home + county + for-responders
for (const p of ["/","/county/53033","/home/505182","/for-responders","/method","/storm/uri-2021","/search"]) {
  await page.goto(base+p);
  const rows = await page.evaluate(()=>{
    const out=[]; const els=[...document.querySelectorAll("a[href],button,input,select,summary")];
    for(const e of els){ let n=e.parentElement, bg=null; while(n){const c=getComputedStyle(n).backgroundColor; const m=c.match(/[\d.]+/g).map(Number); if(m.length<4||m[3]>0.5){bg=m.slice(0,3);break;} n=n.parentElement;} out.push({name:(e.getAttribute("aria-label")||e.textContent||"").trim().slice(0,30),bg}); }
    return out;});
  const bad = rows.filter(r=>r.bg && ratio([245,181,68], r.bg) < 3);
  res["ring "+p] = { checked: rows.length, below3: bad.length, sample: bad.slice(0,3) };
}
// sticky header covering focus (2.4.11)
await page.goto(base+"/for-responders");
const cover=[]; for(let i=0;i<70;i++){ await page.keyboard.press("Tab"); const r=await page.evaluate(()=>{const e=document.activeElement; if(!e||e===document.body) return null; const r=e.getBoundingClientRect(); const t=document.elementFromPoint(r.left+r.width/2, Math.min(Math.max(r.top+r.height/2,1),innerHeight-1)); return {ok: t===e||e.contains(t), top:Math.round(r.top), name:(e.textContent||"").trim().slice(0,20)}}); if(r&&!r.ok) cover.push(r); }
res.focusCovered = cover.slice(0,5);
// text-only zoom 200% (browser default font 32px)
const c2 = await b.newContext({ viewport:{width:1280,height:800}}); const p2 = await c2.newPage();
await p2.goto(base+"/"); await p2.addStyleTag({content:"html{font-size:200% !important}"});
res.textZoom = await p2.evaluate(()=>({ over: document.documentElement.scrollWidth-innerWidth, clipped:[...document.querySelectorAll("*")].filter(e=>{const s=getComputedStyle(e); return s.overflow==="hidden" && e.scrollWidth>e.clientWidth+2 && e.clientWidth>0}).slice(0,5).map(e=>e.className||e.tagName)}));
// replay live region chatter
const c3 = await b.newContext({ viewport:{width:375,height:900}}); const p3=await c3.newPage();
await p3.goto(base+"/storm/uri-2021");
await p3.evaluate(()=>{window.__n=0; const el=document.querySelector("[aria-live=polite]"); new MutationObserver(()=>window.__n++).observe(el,{childList:true,subtree:true,characterData:true});});
await p3.getByRole("button",{name:/Play/}).click(); await p3.waitForTimeout(5000);
res.replayLive = await p3.evaluate(()=>({ announcementsIn5s: window.__n, text: document.querySelector("[aria-live=polite]").textContent }));
// keyboard on the slider and radios
await p3.keyboard.press("Tab"); 
await page.goto(base+"/");
res.radios = await page.evaluate(()=>[...document.querySelectorAll(".viewpick input")].map(i=>({id:i.id,type:i.type,name:i.name,checked:i.checked})));
console.log(JSON.stringify(res,null,1)); await b.close();
