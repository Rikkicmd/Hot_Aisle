/* Hot Aisle · staff, jobs, research, incidents, themes and other optional systems · © 2026 Rikki Keene */

/* ================= themes & settings ================= */
const THEMES={
  slate:{n:'Server room',d:'Slate, cold-aisle blue, hot-aisle orange',v:{'--bg':'#0b1214','--pan':'#121c20','--pan2':'#172429','--pan3':'#0d1619','--line':'#23353b','--ink':'#e4eff1','--mut':'#91aab0','--cold':'#4fb3ff','--hot':'#ff6a3d','--ok':'#45e08a','--warn':'#ffc24b','--bad':'#ff4d5e','--deep':'#071012','--tfg':'#bff3e6','--hdr1':'#0f2a3a','--hdr2':'#2e1710'},
    f:{base:'#262f33',hi:'#2f3b40',lo:'#1a2225',cold:'#203640',dot:'#3d7896',hot:'#3a2a28',hotl:'#4d3330',wall:'#141b1e',wall2:'#1c2528'}},
  day:{n:'Daylight',d:'Bright office look for sunny rooms',v:{'--bg':'#e9eef0','--pan':'#ffffff','--pan2':'#f3f6f7','--pan3':'#e6ecee','--line':'#c9d5d9','--ink':'#14202a','--mut':'#56707a','--cold':'#0a6fd1','--hot':'#d9480f','--ok':'#1a8f4c','--warn':'#a86a00','--bad':'#c8283a','--deep':'#14232a','--tfg':'#c9f5e8','--hdr1':'#d6e9f5','--hdr2':'#fbe1d4'},
    f:{base:'#c9d2d6',hi:'#dde4e7',lo:'#aab6bb',cold:'#b4d3e6',dot:'#5a9fd0',hot:'#e6c4b8',hotl:'#d4a596',wall:'#8d9a9f',wall2:'#9fabb0'}},
  phosphor:{n:'Phosphor',d:'Green-screen terminal from 1984',v:{'--bg':'#050c06','--pan':'#0a160c','--pan2':'#0e1d10','--pan3':'#071008','--line':'#1f4a26','--ink':'#b8ffc4','--mut':'#5fae6d','--cold':'#6dff8e','--hot':'#d4ff5a','--ok':'#6dff8e','--warn':'#e8ff6a','--bad':'#ff6a5a','--deep':'#020803','--tfg':'#7dff9a','--hdr1':'#0b2a12','--hdr2':'#1a2a08'},
    f:{base:'#13251a',hi:'#1b3323',lo:'#0b170f',cold:'#16351f',dot:'#3fa356',hot:'#2b3315',hotl:'#3d4a1d',wall:'#08120b',wall2:'#0e1c11'}},
  synth:{n:'Synthwave',d:'Neon night shift',v:{'--bg':'#140a1f','--pan':'#1d1030','--pan2':'#26153d','--pan3':'#170c27','--line':'#3d2560','--ink':'#f6e9ff','--mut':'#b39ccc','--cold':'#3ee6ff','--hot':'#ff3ea5','--ok':'#5dffb0','--warn':'#ffd23f','--bad':'#ff4d6d','--deep':'#0d0617','--tfg':'#f0c8ff','--hdr1':'#2a1150','--hdr2':'#501137'},
    f:{base:'#2a1a40',hi:'#35224f',lo:'#1c1030',cold:'#1d2f55',dot:'#3ee6ff',hot:'#4a1a40',hotl:'#6b2255',wall:'#120a1d',wall2:'#1a1029'}},
  contrast:{n:'High contrast',d:'Maximum legibility',v:{'--bg':'#000000','--pan':'#0a0a0a','--pan2':'#141414','--pan3':'#000000','--line':'#6b6b6b','--ink':'#ffffff','--mut':'#d0d0d0','--cold':'#5cc8ff','--hot':'#ff8a3d','--ok':'#4dff88','--warn':'#ffe14d','--bad':'#ff5c6c','--deep':'#000000','--tfg':'#ffffff','--hdr1':'#000000','--hdr2':'#000000'},
    f:{base:'#2a2a2a',hi:'#444444',lo:'#111111',cold:'#123247',dot:'#5cc8ff',hot:'#47220f',hotl:'#7a3a14',wall:'#000000',wall2:'#1a1a1a'}}
};
let SET={theme:'slate',sound:true,scan:false,names:true,fx:true};
try{Object.assign(SET,JSON.parse(localStorage.getItem('hotaisle-settings'))||{})}catch(e){}
function saveSet(){try{localStorage.setItem('hotaisle-settings',JSON.stringify(SET))}catch(e){}}
let FL=THEMES.slate.f;
function applyTheme(){const th=THEMES[SET.theme]||THEMES.slate;Object.entries(th.v).forEach(([k,v])=>document.documentElement.style.setProperty(k,v));FL=th.f;document.documentElement.dataset.ui=SET.theme;sound=SET.sound;document.body.classList.toggle('scan',!!SET.scan)}

/* ================= movable console ================= */
(function(){
  const term=document.getElementById('term'),hd=term.querySelector('.thd');let drag=null;
  function place(p){if(!p){term.style.cssText='';term.classList.remove('free');return}
    const w=Math.min(p.w||980,innerWidth),h=Math.min(p.h||460,innerHeight-20);const x=Math.max(0,Math.min(innerWidth-120,p.x)),y=Math.max(0,Math.min(innerHeight-60,p.y));
    term.classList.add('free');term.style.left=x+'px';term.style.top=y+'px';term.style.width=w+'px';term.style.height=h+'px'}
  let pos=null;try{pos=JSON.parse(localStorage.getItem('hotaisle-term'))}catch(e){}
  place(pos);
  const store=()=>{if(!term.classList.contains('free'))return;const r=term.getBoundingClientRect();pos={x:r.left,y:r.top,w:r.width,h:r.height};try{localStorage.setItem('hotaisle-term',JSON.stringify(pos))}catch(e){}};
  hd.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=term.getBoundingClientRect();
    if(!term.classList.contains('free'))place({x:r.left,y:r.top,w:r.width,h:r.height});
    drag={dx:e.clientX-r.left,dy:e.clientY-r.top};hd.setPointerCapture(e.pointerId);term.classList.add('dragging')});
  hd.addEventListener('pointermove',e=>{if(!drag)return;term.style.left=Math.max(0,Math.min(innerWidth-120,e.clientX-drag.dx))+'px';term.style.top=Math.max(0,Math.min(innerHeight-50,e.clientY-drag.dy))+'px'});
  hd.addEventListener('pointerup',()=>{if(drag){drag=null;term.classList.remove('dragging');store()}});
  new ResizeObserver(()=>{if(!drag)store()}).observe(term);
  document.getElementById('tdock').onclick=()=>{pos=null;try{localStorage.removeItem('hotaisle-term')}catch(e){}place(null)};
  document.getElementById('tmax').onclick=()=>{if(term.classList.contains('maxed')){term.classList.remove('maxed');place(pos)}else{term.classList.add('maxed')}};
  window.dockTerm=()=>document.getElementById('tdock').click();
})();

/* ================= state additions ================= */
const OPTS={jobs:['Staff do the work','Hire technicians and engineers. Racking kit, upgrades and repairs take real time while your people walk over and do the job.'],
  research:['Research and development','Spend money and days on new tech: in-row and liquid cooling, solar, Li-ion UPS, DDoS scrubbing, 100G fibre and more.'],
  expand:['Hall expansion','Start with a smaller leased hall and buy the next sections as you grow.'],
  energy:['Energy market','Electricity prices move every day, with occasional price spikes. Solar and good PUE pay off.'],
  failures:['Equipment wear and failures','CRACs, UPS and generators wear out and can fail. Facilities engineers service them before they do.'],
  incidents:['Incidents and decisions','DDoS attacks, auditors, leaks, poaching and opportunities that make you choose.']};
const DIFF={easy:{n:'Relaxed',money:80000,ev:.6,d:'£80,000 to start and fewer surprises.'},normal:{n:'Standard',money:40000,ev:1,d:'£40,000. The way it’s meant to be played.'},hard:{n:'Hard',money:25000,ev:1.5,d:'£25,000 and a lot more goes wrong.'}};
function advBase(mode){
  Object.assign(S,{staff:[],cands:[],jobs:[],tech:{},res:null,lease:GW,ePrice:1,hist:[],ach:{},wear:{},broken:{},opt:{},diff:'normal',evm:1,nr:{},ddos:0,disc:0,dr:0,fixes:0});
  if(mode==='sandbox')RES_ORDER.forEach(k=>S.tech[k]=true);
}
function migrate(s){const keep=S;S=s;if(!S.staff){const opt={};advBase(S.mode);S.opt=opt}S.v=3;const out=S;S=keep;return out}
const jobsOn=()=>!!(S.opt&&S.opt.jobs)&&S.mode!=='academy';
const leased=x=>x<(S.lease||GW);
function working(t){let n=0;S.grid.forEach((c,i)=>{if(c&&c.t===t&&!(S.broken&&S.broken[i]))n++});return n}
const guards=()=>(S.staff||[]).filter(w=>w.role==='guard').reduce((a,w)=>a+2+(w.trait==='hawk'?1:0),0);
const facilBonus=()=>1+.05*Math.min(2,(S.staff||[]).filter(w=>w.role==='facil').length);

/* ================= staff ================= */
const NAMES=['Priya','Tom','Aisha','Callum','Mei','Jordan','Sian','Kwame','Lucy','Dev','Morgan','Ellie','Rhys','Fatima','Owen','Zara','Liam','Niamh','Arjun','Grace','Ben','Chloe','Hamza','Isla','Marek','Ade','Rosie','Tariq','Freya','Jamal'];
const ROLES={tech:{n:'Technician',sal:65,col:'#ff9f1c',d:'Racks kit, fits upgrades, swaps optics, removes rogue cables and helps with repairs.'},
  neteng:{n:'Network engineer',sal:130,col:'#4fb3ff',d:'Works trouble tickets on their own (and types the fix into the console). Can provision customers for you.'},
  facil:{n:'Facilities engineer',sal:95,col:'#45e08a',d:'Services CRACs, UPS and generators before they fail and repairs them fast. Each one tunes cooling +5% (max 2).'},
  guard:{n:'Security officer',sal:55,col:'#c58bff',d:'+2 security score each and stops intruders. Patrols the hall.'}};
const TRAITS={speedy:['Speedy','Walks 50% faster'],meticulous:['Meticulous','Works 20% faster'],learner:['Quick learner','Double XP'],cable:['Cable whisperer','Installs kit 40% faster','tech'],calm:['Calm under pressure','Fixes tickets 30% faster','neteng'],spanner:['Handy with a spanner','Repairs and services 40% faster','facil'],hawk:['Eagle-eyed','+1 extra security','guard']};
function mkStaff(role,lvl){
  const tr=Object.keys(TRAITS).filter(k=>!TRAITS[k][2]||TRAITS[k][2]===role);
  const used=new Set((S.staff||[]).map(w=>w.name));let name;let n=0;do{name=pick(NAMES)+' '+'ABCDEFGHJKLMNPRSTW'[rnd(0,17)]+'.';n++}while(used.has(name)&&n<40);
  return{id:S.nid++,name,role,lvl,xp:(lvl-1)*5,trait:pick(tr),sal:Math.round(ROLES[role].sal*(1+.15*(lvl-1))),x:1.5*T,y:9.5*T,tx:null,ty:null,job:null,st:'idle',prog:0,auto:role==='neteng'?{tix:true,prov:false}:null,done:0,hired:S.day};
}
function refreshCands(){const n=S.tech&&S.tech.hiring?4:3;S.cands=[];const roles=['tech','tech','neteng','facil','guard'];for(let i=0;i<n;i++){const lv=S.tech&&S.tech.hiring?rnd(2,3):(Math.random()<.25?2:1);S.cands.push(mkStaff(pick(roles),lv))}}
function hire(id){const c=S.cands.find(x=>x.id==id);if(!c)return;const fee=c.sal*3;if(S.money<fee&&S.mode!=='sandbox'){toast('Not enough money for the recruitment fee','bad');return}
  if(S.mode!=='sandbox')S.money-=fee;c.hired=S.day;S.staff.push(c);S.cands=S.cands.filter(x=>x!==c);toast(`${c.name} joins as ${ROLES[c.role].n}`,'ok');beep('ok');log(`Hired ${c.name} (${ROLES[c.role].n})`);ach('team')}
function fire(id){const w=S.staff.find(x=>x.id==id);if(!w)return;if(w.job){const j=S.jobs.find(x=>x.id===w.job);if(j)j.w=null}S.staff=S.staff.filter(x=>x!==w);S.money-=w.sal*2;toast(`${w.name} has left. Two days’ pay in lieu.`,'info');log(`${w.name} left`)}
const lvlOf=w=>Math.min(5,1+Math.floor(w.xp/5));

/* ================= jobs ================= */
const JOBS={install:{r:['tech'],b:2.5,p:.7,l:'Racking kit'},upg:{r:['tech'],b:3,l:'Fitting'},optic:{r:['tech'],b:2,l:'Swapping optic'},repair:{r:['facil','tech'],b:6,l:'Repairing'},maint:{r:['facil','tech'],b:4,l:'Servicing'},
  unplug:{r:['tech'],b:2,l:'Removing rogue cable'},ticket:{r:['neteng'],b:7,l:'Working ticket'},prov:{r:['neteng'],b:6,p:.4,l:'Provisioning'}};
function queueJob(o){if(S.jobs.some(j=>j.type===o.type&&j.key===o.key))return false;S.jobs.push({id:S.nid++,w:null,prog:0,...o});
  if(!S.staff.some(w=>JOBS[o.type].r.includes(w.role)))toast(`Job queued, but you have no ${JOBS[o.type].r.map(r=>ROLES[r].n.toLowerCase()).join(' or ')}. Hire one in the Staff tab.`,'warn');return true}
function jobTarget(j){if(j.rid&&S.racks[j.rid]){const r=S.racks[j.rid];return{x:r.x,y:r.y}}if(j.idx!==undefined)return{x:j.idx%GW,y:j.idx/GW|0};if(j.rid==='core')return{x:S.core.x,y:S.core.y};return null}
function jobDur(j,w){const J=JOBS[j.type];let d=J.b+(J.p||0)*(j.n||0);d*=1-.1*(lvlOf(w)-1);
  if(w.trait==='meticulous')d*=.8;if(w.trait==='cable'&&j.type==='install')d*=.6;if(w.trait==='calm'&&j.type==='ticket')d*=.7;if(w.trait==='spanner'&&(j.type==='repair'||j.type==='maint'))d*=.6;
  if(j.type==='repair'&&w.role==='facil')d*=.5;return d}
function finishJob(j,w){
  const r=j.rid&&S.racks[j.rid];let ok=true;
  switch(j.type){
    case'install':ok=install(j.cid,j.rid);break;
    case'upg':if(r){r[j.k]=true;toast(`${w.name} fitted ${UPG[j.k].n} to RACK-${r.n}`,'ok')}else ok=false;break;
    case'optic':if(r){r.optic=true;toast(`${w.name} replaced the optic in RACK-${r.n}`,'ok')}else ok=false;break;
    case'repair':delete S.broken[j.idx];S.wear[j.idx]=0;toast(`${w.name} repaired the ${B[(S.grid[j.idx]||{t:'cool'}).t].n}`,'ok');log(`${w.name} repaired equipment`);break;
    case'maint':S.wear[j.idx]=0;if(S.mode!=='sandbox')S.money-=150;break;
    case'unplug':if(r){r.loop=null;toast(`${w.name} removed a rogue patch cable from RACK-${r.n}`,'ok');log(`Rogue cable removed from RACK-${r.n}`)}break;
    case'ticket':{const t=S.tickets.find(x=>x.id===j.tid);if(t){const lines=fixLines(t);if(lines){runScript(lines.dev,lines.l);const c=S.contracts.find(k=>k.id===t.cid);log(`${w.name} fixed ${c?c.cust:'a ticket'} on ${devOf(lines.dev).sw.run.host}: ${lines.l.slice(2,-2).join(' / ')}`);toast(`${w.name} fixed it: ${lines.l.slice(2,-2).join(' / ')}`,'ok');S.fixes++;if(S.fixes>=10)ach('nightshift')}}break}
    case'prov':{const c=S.contracts.find(k=>k.id===j.cid);const sc=c&&genScript(c);if(sc){runScript(sc.r.id,sc.rack);runScript('core',sc.core);toast(`${w.name} provisioned ${c.cust}`,'ok');log(`${w.name} provisioned ${c.cust}: VLAN ${c.vlan}, gateway ${gwOf(c)}/${c.net.len}`)}break}
  }
  if(ok){w.xp+=w.trait==='learner'?2:1;w.done++;const L=lvlOf(w);if(L>w.lvl){w.lvl=L;toast(`${w.name} is now level ${L}`,'ok');beep('live')}}
  if(j.cb)j.cb();resolveTickets();
}
function fixLines(t){const c=S.contracts.find(k=>k.id===t.cid);if(!c)return null;const r=S.racks[c.rack];const fx=t.fx||{};const P=['en','conf t'],E=['end','write memory'];
  switch(t.type){case'shut':return{dev:r.id,l:[...P,`interface port1.0.${fx.p}`,'no shutdown',...E]};
    case'vlan':return{dev:r.id,l:[...P,`interface port1.0.${fx.p}`,`switchport access vlan ${c.vlan}`,...E]};
    case'trunk':return{dev:r.id,l:[...P,`interface ${uplinkName(r)}`,`switchport trunk allowed vlan add ${c.vlan}`,...E]};
    case'svi':return{dev:'core',l:[...P,`interface vlan${c.vlan}`,'no shutdown',...E]};
    case'loop':return r.loop?{dev:r.id,l:[...P,`interface port1.0.${r.loop.b}`,'shutdown',...E]}:null}
  return null}
function staffTick(dt){
  if(!S.staff||!S.staff.length)return;
  const ws=S.staff;
  if(jobsOn()){
    ws.forEach(w=>{if(w.role!=='neteng'||!w.auto)return;
      if(w.auto.tix)S.tickets.forEach(t=>{if(t.type!=='optic'&&!S.jobs.some(j=>j.tid===t.id)){const c=S.contracts.find(k=>k.id===t.cid);if(c&&c.rack)queueJob({type:'ticket',key:'t'+t.id,tid:t.id,rid:c.rack,label:`Ticket: ${c.cust}`})}});
      if(w.auto.prov)S.contracts.forEach(c=>{if(c.st==='pending'&&c.rack&&issues(c).length&&!S.jobs.some(j=>j.cid===c.id&&j.type==='prov'))queueJob({type:'prov',key:'p'+c.id,cid:c.id,rid:c.rack,n:c.d.length,label:`Provision ${c.cust}`})})});
    if(ws.some(w=>w.role==='facil')&&S.opt.failures){S.grid.forEach((c,i)=>{if(!c||!['cool','inrow','ups','gen'].includes(c.t))return;
      if(S.broken[i])queueJob({type:'repair',key:'r'+i,idx:i,label:`Repair ${B[c.t].n}`});else if((S.wear[i]||0)>35)queueJob({type:'maint',key:'m'+i,idx:i,label:`Service ${B[c.t].n}`})})}
    for(const j of S.jobs){if(j.w)continue;const tg=jobTarget(j);if(!tg)continue;
      const cand=ws.filter(w=>!w.job&&JOBS[j.type].r.includes(w.role)).sort((a,b)=>JOBS[j.type].r.indexOf(a.role)-JOBS[j.type].r.indexOf(b.role)||Math.hypot(a.x-tg.x*T,a.y-tg.y*T)-Math.hypot(b.x-tg.x*T,b.y-tg.y*T));
      if(cand.length){const w=cand[0];j.w=w.id;w.job=j.id;w.st='walk';w.tx=tg.x*T+12+rnd(-4,4);w.ty=tg.y*T+T+8;w.prog=0}}
  }
  for(const w of ws){
    const sp=(w.trait==='speedy'?210:140)*dt;
    if(w.tx!==null){const dx=w.tx-w.x,dy=w.ty-w.y,d=Math.hypot(dx,dy);if(d<=sp){w.x=w.tx;w.y=w.ty;w.tx=null;if(w.st==='walk')w.st='work'}else{w.x+=dx/d*sp;w.y+=dy/d*sp;w.face=dx<0?-1:1}}
    if(w.st==='work'){const j=S.jobs.find(x=>x.id===w.job);if(!j){w.st='idle';w.job=null;continue}
      w.prog+=dt/jobDur(j,w);j.prog=w.prog;if(w.prog>=1){S.jobs=S.jobs.filter(x=>x!==j);w.job=null;w.st='idle';finishJob(j,w);render()}}
    else if(w.st==='idle'&&w.tx===null){const chance=w.role==='guard'?.6:.08;if(Math.random()<chance*dt){let x,y,k=0;do{x=rnd(1,(S.lease||GW)-1);y=rnd(1,GH-2);k++}while(cell(x,y)&&k<20);w.tx=x*T+12;w.ty=y*T+12}}
  }
}
function staffSpr(g,w){const x=w.x|0,y=w.y|0;const r=(a,b,ww,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,ww,h)};const mv=w.tx!==null&&(frame>>3)%2;const col=ROLES[w.role].col;
  r(-4,6,9,1,'#0006');r(-3,1,3,5-(mv?1:0),'#2d3a4a');r(1,1,3,5-(mv?0:1),'#2d3a4a');r(-3,-5,7,6,col);
  if(w.role==='tech')r(-3,-3,7,1,'#f2f2f2');if(w.role==='guard')r(-3,-5,7,1,'#111');if(w.role==='neteng')r(w.face<0?-6:4,-3,3,2,'#ccd6dd');
  r(-2,-9,5,4,'#e8b48a');r(-3,-11,7,2,w.role==='tech'?'#ffd23f':w.role==='facil'?'#f2f2f2':w.role==='guard'?'#111':'#3a2a1a');
  if(w.st==='work'){r(-6,-16,13,3,'#000');r(-5,-15,Math.max(1,Math.round(11*Math.min(1,w.prog))),1,'#45e08a');if((frame>>3)%2)r(5,-12,2,2,'#fff1c4')}}
function drawStaff(g){
  (S.staff||[]).forEach(w=>staffSpr(g,w));
  if(SET.names&&S.staff&&S.staff.length&&hover){S.staff.forEach(w=>{if(Math.abs(w.x-(hover.x*T+12))<22&&Math.abs(w.y-(hover.y*T+12))<22){g.font='9px monospace';g.fillStyle='#000a';const tw=g.measureText(w.name).width+6;g.fillRect(w.x-tw/2,w.y-26,tw,11);g.fillStyle='#fff';g.fillText(w.name,w.x-tw/2+3,w.y-17)}})}
  S.jobs&&S.jobs.forEach(j=>{if(j.w)return;const t=jobTarget(j);if(!t)return;g.fillStyle=(frame>>4)%2?'#ffc24b':'#7a5a12';g.fillRect(t.x*T+18,t.y*T+1,5,5);g.fillStyle='#000';g.fillRect(t.x*T+20,t.y*T+2,1,2);g.fillRect(t.x*T+20,t.y*T+5,1,1)});
}
function drawAdv(g){
  if(S.lease<GW){for(let x=S.lease;x<GW;x++)for(let y=0;y<GH;y++){g.fillStyle=FL.wall;g.fillRect(x*T,y*T,T,T);g.fillStyle=FL.wall2;for(let k=-T;k<T;k+=6)g.fillRect(x*T+Math.max(0,k),y*T+Math.max(0,-k),2,2)}
    g.fillStyle='#ffc24b';g.fillRect(S.lease*T,0,2,GH*T);const sec=nextLease();if(sec){const cx=(S.lease+(sec.to-S.lease)/2)*T;g.font='bold 11px monospace';g.textAlign='center';g.fillStyle='#000c';g.fillRect(cx-40,GH*T/2-14,80,28);g.fillStyle='#ffc24b';g.fillText('TO LET',cx,GH*T/2-2);g.fillStyle='#ccc';g.font='9px monospace';g.fillText(fm(sec.c),cx,GH*T/2+9);g.textAlign='left'}}
  Object.keys(S.broken||{}).forEach(i=>{const x=i%GW,y=i/GW|0;if((frame>>4)%2){g.strokeStyle='#ff4d5e';g.lineWidth=2;g.strokeRect(x*T+1,y*T+1,T-2,T-2);g.lineWidth=1}if(SET.fx&&frame%5===0)parts.push({x:x*T+8+Math.random()*8,y:y*T+4,l:40,c:'#666',vy:-.3})});
  racks().forEach(r=>{if(r.loop&&loopOn(r)&&(frame>>2)%2){g.fillStyle='#ff3ea5';g.fillRect(r.x*T+3,r.y*T+3,3,3);g.fillRect(r.x*T+18,r.y*T+3,3,3)}});
}

/* ================= staff panel ================= */
function staffView(){
  const pay=S.staff.reduce((a,w)=>a+w.sal,0);
  let h=`<h2>Staff</h2><p class="sub">${jobsOn()?'Your people walk to each job and do it in real time. Pause stops them too.':'“Staff do the work” is off, so jobs happen instantly. Staff still give their passive bonuses.'} Payroll ${fm(pay)}/day.</p>`;
  h+=S.staff.length?S.staff.map(w=>{const j=S.jobs.find(x=>x.id===w.job);const L=lvlOf(w),xpn=w.xp%5;
    return`<div class="card"><div class="hd"><span class="nm"><i class="dot" style="background:${ROLES[w.role].col}"></i>${esc(w.name)}</span><span class="tag off">Lv ${L}</span></div>
    <div class="sub">${ROLES[w.role].n} · ${TRAITS[w.trait][0]} (${TRAITS[w.trait][1]}) · ${fm(w.sal)}/day · ${w.done} jobs</div>
    <div class="bar" title="XP to next level"><i style="width:${L>=5?100:xpn*20}%;background:var(--cold)"></i></div>
    <div class="sub">${j?`${JOBS[j.type].l}: ${esc(j.label)} ${w.st==='walk'?'(walking over)':Math.round((j.prog||0)*100)+'%'}`:w.role==='guard'?'On patrol':'Idle'}</div>
    <div class="row">${w.role==='neteng'?`<button class="btn sm${w.auto.tix?' on':''}" data-act="wauto" data-k="tix" data-id="${w.id}">Auto-fix tickets</button><button class="btn sm${w.auto.prov?' on':''}" data-act="wauto" data-k="prov" data-id="${w.id}">Auto-provision</button>`:''}<button class="btn sm dng" data-act="fire" data-id="${w.id}">Let go</button></div></div>`}).join(''):'<div class="empty">Nobody on the payroll yet.</div>';
  if(S.jobs.length)h+=`<h3>Job queue</h3>`+S.jobs.map(j=>{const w=S.staff.find(x=>x.id===j.w);return`<div class="nc"><i class="dot" style="background:${w?ROLES[w.role].col:'var(--warn)'}"></i><span>${esc(j.label)}</span><em class="${w?'g':'w'}">${w?esc(w.name.split(' ')[0])+' '+Math.round((j.prog||0)*100)+'%':'waiting'}</em><button class="btn xs" data-act="jcancel" data-id="${j.id}">✕</button></div>`}).join('');
  h+=`<h3>Candidates</h3><p class="sub">Recruitment fee is 3 days’ pay. New candidates every 5 days.</p>`+S.cands.map(c=>`<div class="card"><div class="hd"><span class="nm"><i class="dot" style="background:${ROLES[c.role].col}"></i>${esc(c.name)}</span><span class="money">${fm(c.sal)}/day</span></div>
    <div class="sub"><b>${ROLES[c.role].n}</b> · level ${c.lvl} · ${TRAITS[c.trait][0]}: ${TRAITS[c.trait][1]}</div><div class="sub">${ROLES[c.role].d}</div>
    <div class="row"><button class="btn sm pri" data-act="hire" data-id="${c.id}" ${S.mode!=='sandbox'&&S.money<c.sal*3?'disabled':''}>Hire (${S.mode==='sandbox'?'free':fm(c.sal*3)})</button></div></div>`).join('');
  return h;
}

/* ================= research ================= */
const RES={
  inrow:{n:'In-row cooling',c:8000,days:4,pre:[],d:'Unlocks the In-row cooler: 10 kW for racks within 1 tile, cheaper to run.',w:'inrow'},
  contain:{n:'Aisle containment doors',c:10000,days:5,pre:[],d:'Contained cold aisles get a 30% cooling bonus instead of 15%.',w:'contain'},
  liion:{n:'Lithium-ion UPS',c:12000,days:4,pre:[],d:'UPS units hold 50% more load and lose half as much energy.',w:'liion'},
  dcim:{n:'DCIM software',c:9000,days:3,pre:[],d:'Faults happen 30% less often, ticket hints are shown straight away, and wear is visible on the map.',w:'dcim'},
  hiring:{n:'Graduate scheme',c:8000,days:3,pre:[],d:'Candidates arrive at level 2–3 and there are four to choose from.'},
  solar:{n:'Rooftop solar',c:15000,days:5,pre:[],d:'Unlocks the Solar inverter, which offsets about 4 kW of grid energy each.',w:'freecool'},
  ddos:{n:'DDoS scrubbing',c:18000,days:5,pre:['dcim'],d:'DDoS attacks are scrubbed automatically. No decision, no outage.',w:'ddos'},
  liquid:{n:'Direct liquid cooling',c:30000,days:8,pre:['inrow'],d:'GPU nodes put 70% less heat into the air.',w:'liquid'},
  free:{n:'Free-air economiser',c:25000,days:7,pre:['contain'],d:'Cooling uses 30% less power. Big PUE gains.',w:'freecool'},
  predict:{n:'Predictive maintenance',c:14000,days:4,pre:['dcim'],d:'Equipment wears out half as fast.',w:'ppm'},
  ansible:{n:'Network automation',c:12000,days:4,pre:['dcim'],d:'Auto-provision unlocks straight away and costs nothing to run.',w:'iac'},
  fibre100:{n:'100G optics',c:40000,days:6,pre:['ansible'],d:'Unlocks the 100 Gbps diverse fibre plan.',w:'optic'}
};
const RES_ORDER=Object.keys(RES);
function researchModal(){
  const cur=S.res;
  modal(`<h2>Research & development</h2><p class="sub">One project at a time. Cost is paid up front; the work takes in-game days.${cur?` Now: <b>${RES[cur.id].n}</b>, ${cur.left} day${cur.left===1?'':'s'} left.`:''}</p>
  <div class="rgrid">${RES_ORDER.map(k=>{const R=RES[k],done=S.tech[k],lock=R.pre.some(p=>!S.tech[p]),busy=cur&&cur.id===k;
    return`<div class="rc${done?' done':busy?' busy':lock?' lock':''}"><b>${R.n}</b><span>${R.d}</span>${R.w?`<span>${wk(R.w,'Learn more')}</span>`:''}
    <div class="row">${done?'<em class="g">✓ Researched</em>':busy?`<em class="w">In progress · ${cur.left}d</em>`:lock?`<em>Needs ${R.pre.map(p=>RES[p].n).join(', ')}</em>`:`<button class="btn sm pri" data-res="${k}" ${cur||S.money<R.c?'disabled':''}>${fm(R.c)} · ${R.days} days</button>`}</div></div>`}).join('')}</div>
  <div class="row"><button class="btn" data-close>Close</button></div>`,'wide');
}
function startRes(k){const R=RES[k];if(S.res||S.money<R.c)return;S.money-=R.c;S.res={id:k,left:R.days};toast(`Research started: ${R.n}`,'info');log(`Research started: ${R.n}`);researchModal();render()}

/* ================= expansion ================= */
const LEASES=[{to:16,c:20000},{to:20,c:35000},{to:24,c:55000}];
const nextLease=()=>LEASES.find(l=>l.to>S.lease);
function buyLease(){const L=nextLease();if(!L||S.money<L.c)return;S.money-=L.c;S.lease=L.to;toast(`New floor space leased: the hall now runs to column ${L.to}`,'ok');log('Leased more floor space');beep('live');if(S.lease>=GW)ach('expand');render()}

/* ================= energy ================= */
function eCost(f){const solar=working('solar')*B.solar.kw*(.45+Math.random()*.55);const grid=Math.max(0,f.total-solar);return grid*3*(S.opt.energy?S.ePrice:1)}

/* ================= incidents ================= */
const INCIDENTS=[
 {id:'ddos',w:3,ok:()=>liveN()>=1,run(){const c=pick(S.contracts.filter(k=>k.st==='live'));
   if(S.tech.ddos){toast(`DDoS on ${c.cust} scrubbed automatically. Nobody noticed.`,'ok');log(`DDoS on ${c.cust} scrubbed`);ach('ddos');return}
   const spare=ISP[S.isp].mbps-bwUsed();
   incident('DDoS attack!',`<p><b>${esc(c.cust)}</b> is being flooded with about 7 Gbps of junk traffic from a botnet. Your spare upstream capacity is ${(spare/1000).toFixed(1)} Gbps.</p><p class="sub">${wk('ddos','What is a DDoS?')}</p>`,[
    ['Null-route their IPs','Drop all traffic to them at your edge. They go dark today; everyone else is safe.',()=>{S.nr[c.id]=S.day+1;S.rep-=.5;return`${c.cust} is null-routed for today.`}],
    ['Try to absorb it',spare>=7000?'You have the headroom. Probably fine.':'You don’t have the headroom. The whole hall’s upstream will saturate.',()=>{if(spare>=7000){ach('ddos');return'Your fibre swallowed it. Nice.'}S.ddos=S.day+1;S.rep-=2;return'Upstream saturated. Expect breaches today.'}],
    ['Buy emergency scrubbing (£3,000)','A specialist filters the attack upstream.',()=>{S.money-=3000;ach('ddos');return'Scrubbed. Expensive, but nobody noticed.'}]])}},
 {id:'audit',w:2,ok:()=>liveN()>=2,run(){const pass=secScore()>=4&&count('fire')>0&&!S.tickets.length&&!racks().some(r=>dirty(r.sw))&&!dirty(S.core.sw);
   incident('Auditor on site',`<p>An ${wk('iso','ISO 27001')} auditor arrives unannounced on behalf of a customer. They check security (score ${secScore()}), fire protection, open tickets and whether your switch configs are saved.</p>`,[
    ['Hire a consultant to prep (£1,500)','Guaranteed pass.',()=>{S.money-=1500;S.rep+=3;return'Audit passed with a consultant holding your hand. +3 reputation.'}],
    ['Wing it','Needs security 4+, fire suppression, no open tickets and every config saved.',()=>{if(pass){S.rep+=6;S.money+=2000;ach('audit');return'Clean audit! +6 reputation and a £2,000 bonus from the customer.'}S.rep-=5;return'Audit failed. -5 reputation.'}]])}},
 {id:'leak',w:2,ok:()=>racks().some(r=>r.devs.length),run(){const r=pick(racks().filter(x=>x.devs.length));
   incident('Water leak!',`<p>A chilled-water pipe is dripping above <b>RACK-${r.n}</b>.</p>`,[
    ['Emergency power-down','Power the rack off and move it out of harm’s way. Its customers are down today.',()=>{r.offUntil=S.day+1;return`RACK-${r.n} powered down for today.`}],
    ['Call the emergency plumber (£2,500)','Fixed within the hour.',()=>{S.money-=2500;return'Leak fixed. Nobody noticed.'}],
    ['Bucket and hope','Free… if it works.',()=>{if(Math.random()<.6)return'The bucket held. Phew.';r.offUntil=S.day+2;S.rep-=4;return`Water got in. RACK-${r.n} is out for two days.`}]])}},
 {id:'hype',w:1,ok:()=>S.rep>=30,run(){
   incident('Hyped AI startup',`<p><b>Nimbus Labs</b> just raised a fortune. They want four GPU nodes live within 6 days and will pay triple rent for 30 days.</p>`,[
    ['Take the deal','High reward, tight deadline, lots of heat.',()=>{const c=mkContract(11,{ded:false,dl:6,term:30});c.cust='Nimbus Labs';c.tag='NMBS';c.rent*=3;c.st='pending';S.contracts.push(c);return'Signed Nimbus Labs. Clear some space and cooling!'}],
    ['Decline','Not worth the risk.',()=>'You passed on Nimbus Labs.']])}},
 {id:'intruder',w:2,ok:()=>S.day>10,run(){
   let msg;if(guards()){S.rep+=2;msg='A tailgater followed a visitor in. Your security officer caught them at the cage door. +2 reputation.';ach('caught')}else if(secScore()>=4)msg='Someone tried to tailgate in, but the access control stopped them.';else{S.rep-=5;msg='Someone tailgated into the hall and a customer saw it. -5 reputation. Security officers or access doors would help.'}
   incident('Security incident',`<p>${msg}</p><p class="sub">${wk('sec','Physical security')}</p>`,[['OK','',()=>'']])}},
 {id:'disc',w:1,ok:()=>true,run(){incident('Supplier deal',`<p>Your hardware supplier has overstock: dedicated-server hardware is <b>30% off</b> for the next 10 days.</p>`,[['Nice','',()=>{S.disc=S.day+10;return'Discount active for 10 days.'}]])}},
 {id:'dr',w:1,ok:()=>S.opt.energy,run(){incident('Grid demand response',`<p>The grid is under strain. The operator will pay <b>£2,500</b> if you run 15% lighter on cooling tomorrow. ${wk('dr','What is demand response?')}</p>`,[
   ['Accept','Racks will run warmer for a day.',()=>{S.dr=S.day+1;S.money+=2500;return'£2,500 received. Watch your temperatures.'}],['Decline','',()=>'Declined.']])}},
 {id:'poach',w:1,ok:()=>(S.staff||[]).some(w=>w.lvl>=2),run(){const w=pick(S.staff.filter(x=>x.lvl>=2));
   incident('Poaching attempt',`<p>A hyperscaler wants to hire <b>${esc(w.name)}</b> (${ROLES[w.role].n}, level ${lvlOf(w)}). ${esc(w.name.split(' ')[0])} asks for a 25% raise to stay.</p>`,[
    ['Give the raise',`${fm(Math.round(w.sal*1.25))}/day from now on.`,()=>{w.sal=Math.round(w.sal*1.25);return`${w.name} stays.`}],
    ['Pay for a certification course (£2,000)','They stay on the same pay and gain experience.',()=>{S.money-=2000;w.xp+=5;w.lvl=lvlOf(w);return`${w.name} stays and levels up.`}],
    ['Let them go','',()=>{fire(w.id);return`${w.name} has gone.`}]])}},
 {id:'spike',w:1,ok:()=>S.opt.energy,run(){S.ePrice=Math.min(2.8,S.ePrice*1.6);incident('Energy price spike',`<p>Wholesale gas prices jumped overnight. Your electricity now costs <b>×${S.ePrice.toFixed(2)}</b> the normal rate. It will drift back down over the coming days.</p><p class="sub">Efficiency (${wk('pue','PUE')}) and solar matter most right now.</p>`,[['Ouch','',()=>'']])}}
];
let incQ=null;
function incident(title,body,ch){incQ=ch;modal(`<span class="sub">Incident · Day ${S.day}</span><h2>${title}</h2>${body}<div class="chs">${ch.map((c,i)=>`<button class="ch" data-inc="${i}"><b>${c[0]}</b>${c[1]?`<span>${c[1]}</span>`:''}</button>`).join('')}</div>`);beep('bad')}
function incPick(i){const c=incQ&&incQ[i];incQ=null;closeModal();if(!c)return;const m=c[2]();if(m){toast(m,'info');log(m)}render()}
function maybeIncident(){if(!S.opt.incidents||S.mode==='academy'||S.day<8||modalOpen())return;if(Math.random()>.07*S.evm)return;
  const ok=INCIDENTS.filter(x=>x.ok());if(!ok.length)return;const tot=ok.reduce((a,x)=>a+x.w,0);let r=Math.random()*tot;for(const x of ok){r-=x.w;if(r<=0){x.run();return}}}

/* ================= loop fault ================= */
function loopOn(r){if(!r.loop)return false;const p=r.sw.run.ports,a=p[r.loop.a],b=p[r.loop.b];return!a.s&&!b.s&&!a.g&&!b.g&&a.m==='access'&&b.m==='access'&&a.v===b.v}
function loopFault(c){const r=S.racks[c.rack];if(!r||r.loop)return false;const used=new Set(r.devs.map(d=>d.p));const free=[];for(let p=22;p>=1;p--)if(!used.has(p))free.push(p);if(free.length<2)return false;
  const [b,a]=[free[0],free[1]];[r.sw.run,r.sw.start].forEach(cf=>{cf.ports[a].v=c.vlan;cf.ports[b].v=c.vlan;cf.ports[a].d='spare';cf.ports[b].d='spare'});r.loop={a,b,v:c.vlan};
  S.tickets.push({id:S.nid++,cid:c.id,type:'loop',text:'Our servers keep dropping off and your switch LEDs are flashing like a disco.',hint:'Constant flooding means a loop. show lldp neighbors: is the switch seeing itself? Shut one of the looped ports, or send a technician to pull the cable.',age:0,showHint:!!S.tech.dcim});return true}

/* ================= achievements ================= */
const ACH={first:['First light','First customer live'],ten:['Ten tenants','10 customers live at once'],gpu:['Space heater','A GPU customer live'],lag:['Belt, braces and LAG','A LAG customer live'],
  pue:['Polar bear','PUE 1.40 or better with 10 kW+ of IT'],team:['Team player','Hire your first member of staff'],crew:['Full crew','6 staff on the payroll'],nightshift:['Night shift','Your engineers fix 10 tickets'],
  scientist:['Mad scientist','Finish 5 research projects'],expand:['Land grab','Lease the whole hall'],ddos:['Unbothered','Survive a DDoS without an outage'],audit:['Paperwork perfect','Pass an audit without help'],
  caught:['Gotcha','Catch an intruder'],fire:['Close call','Fire suppression saves a rack'],grid:['Lights stay on','Ride a grid outage on generator'],tier4:['Tier IV','Reach 75 reputation'],
  rich:['Data baron','Have £1,000,000'],streak60:['Five nines','60 days without an SLA breach']};
function ach(k){if(!S.ach||S.ach[k]||S.mode==='academy')return;S.ach[k]=S.day;toast(`🏆 Achievement: ${ACH[k][0]}`,'ok');beep('live');log(`Achievement: ${ACH[k][0]}`)}
function checkAch(){const live=S.contracts.filter(c=>c.st==='live');if(live.length)ach('first');if(live.length>=10)ach('ten');if(live.some(c=>c.d.includes('gpu')))ach('gpu');if(live.some(c=>c.lag))ach('lag');
  const f=fac();if(f.it>=10&&f.pue<=1.4)ach('pue');if((S.staff||[]).length>=6)ach('crew');if(Object.keys(S.tech).length>=5&&S.mode!=='sandbox')ach('scientist');if(S.rep>=75)ach('tier4');if(S.money>=1e6&&S.mode!=='sandbox')ach('rich');if(S.stats.best>=60)ach('streak60');if(S.stats.genRide)ach('grid')}

/* ================= daily ================= */
function advDay(){
  let pay=0;
  if(S.mode==='academy')return 0;
  pay+=S.staff.reduce((a,w)=>a+w.sal,0);
  if(S.res){S.res.left--;if(S.res.left<=0){const R=RES[S.res.id];S.tech[S.res.id]=true;toast(`Research complete: ${R.n}`,'ok');beep('live');log(`Research complete: ${R.n}`);S.res=null}}
  if(S.day%5===0||!S.cands.length)refreshCands();
  if(S.opt.energy){S.ePrice+=(1-S.ePrice)*.12+(Math.random()-.5)*.1;S.ePrice=Math.max(.6,Math.min(2.8,S.ePrice))}
  if(S.opt.failures){S.grid.forEach((c,i)=>{if(!c||!['cool','inrow','ups','gen'].includes(c.t)||S.broken[i])return;S.wear[i]=Math.min(100,(S.wear[i]||0)+(S.tech.predict?.8:1.6)*(.5+Math.random()));
    if(Math.random()<(.002+S.wear[i]/100*.03)*S.evm){S.broken[i]=true;toast(`${B[c.t].n} failed! ${S.staff.some(w=>w.role==='facil'||w.role==='tech')?'Repair job queued.':'Hire a technician or facilities engineer to fix it.'}`,'bad');beep('bad');log(`${B[c.t].n} failed`);
      if(jobsOn())queueJob({type:'repair',key:'r'+i,idx:i,label:`Repair ${B[c.t].n}`});else{S.money-=600;setTimeout(()=>{delete S.broken[i];S.wear[i]=0;render()},50);toast('Emergency contractor called out: £600','info')}}})}
  const f=fac(),temps=racks().map(r=>r.temp);
  S.hist.push({d:S.day,m:Math.round(S.money),dl:Math.round(S.delta),p:+f.pue.toFixed(3),t:temps.length?+(temps.reduce((a,b)=>a+b,0)/temps.length).toFixed(1):0,mx:temps.length?+Math.max(...temps).toFixed(1):0,l:liveN(),e:+S.ePrice.toFixed(2),r:Math.round(S.rep),it:+f.it.toFixed(1)});if(S.hist.length>365)S.hist.shift();
  checkAch();setTimeout(maybeIncident,600);
  return pay;
}

/* ================= stats dashboard ================= */
function statsModal(){
  const H=S.hist||[];
  modal(`<h2>Operations dashboard</h2><p class="sub">${H.length?`Last ${H.length} days.`:'Data appears after your first day.'} Everything a data centre manager watches every morning.</p>
  <div class="kpis">${[['Money',fm(S.money)],['Daily profit',fm(S.delta)],['Customers live',liveN()],['PUE',fac().pue?fac().pue.toFixed(2):'–'],['Hottest inlet',racks().length?Math.max(...racks().map(r=>r.temp)).toFixed(1)+'°C':'–'],['Energy price','×'+(S.ePrice||1).toFixed(2)],['Staff',(S.staff||[]).length],['Achievements',Object.keys(S.ach||{}).length+'/'+Object.keys(ACH).length]].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
  <div class="charts">${[['m','Money (£)','--ok'],['p','PUE','--warn'],['t','Average inlet °C','--hot'],['l','Customers live','--cold'],['e','Energy price ×','--bad'],['r','Reputation','--cold']].map(([k,t,c])=>`<figure><figcaption>${t}</figcaption><canvas data-k="${k}" data-c="${c}"></canvas></figure>`).join('')}</div>
  <h3>Achievements</h3><div class="achs">${Object.entries(ACH).map(([k,[n,d]])=>`<div class="ac${S.ach&&S.ach[k]?' got':''}"><b>${S.ach&&S.ach[k]?'🏆':'🔒'} ${n}</b><span>${d}</span></div>`).join('')}</div>
  <div class="row"><button class="btn" data-close>Close</button></div>`,'wide');
  const cs=getComputedStyle(document.documentElement);
  document.querySelectorAll('.charts canvas').forEach(cv2=>{const W=cv2.clientWidth,Hh=cv2.clientHeight;cv2.width=W*2;cv2.height=Hh*2;const g=cv2.getContext('2d');g.scale(2,2);
    const k=cv2.dataset.k,v=H.map(x=>x[k]).filter(x=>x!==undefined);g.strokeStyle=cs.getPropertyValue('--line');g.lineWidth=1;g.beginPath();g.moveTo(0,Hh-14.5);g.lineTo(W,Hh-14.5);g.stroke();
    g.fillStyle=cs.getPropertyValue('--mut');g.font='11px sans-serif';
    if(v.length<2){g.fillText('Not enough data yet',8,Hh/2);return}
    let lo=Math.min(...v),hi=Math.max(...v);if(hi===lo){hi+=1;lo-=1}const X=i=>4+i*(W-8)/(v.length-1),Y=x=>6+(Hh-24)*(1-(x-lo)/(hi-lo));
    g.strokeStyle=cs.getPropertyValue(cv2.dataset.c).trim();g.lineWidth=2;g.beginPath();v.forEach((x,i)=>i?g.lineTo(X(i),Y(x)):g.moveTo(X(i),Y(x)));g.stroke();
    const f=x=>k==='m'?fm(x):k==='p'||k==='e'?x.toFixed(2):Math.round(x*10)/10;g.fillText('max '+f(hi),4,Hh-2);const s='now '+f(v[v.length-1]);g.fillText(s,W-g.measureText(s).width-4,Hh-2)});
}

/* ================= settings, setup, blueprints ================= */
function settingsModal(){
  const inGame=S.mode!=='academy';
  modal(`<h2>Settings</h2><h3>Theme</h3><div class="themes">${Object.entries(THEMES).map(([k,t])=>`<button class="thm${SET.theme===k?' on':''}" data-theme="${k}"><i style="background:linear-gradient(135deg,${t.v['--bg']} 0 40%,${t.v['--cold']} 40% 60%,${t.v['--hot']} 60% 80%,${t.v['--pan2']} 80%)"></i><b>${t.n}</b><span>${t.d}</span></button>`).join('')}</div>
  <h3>Display and sound</h3><div class="row">${[['sound','Sound'],['scan','CRT scanlines'],['names','Staff name tags'],['fx','Particles and smoke']].map(([k,n])=>`<button class="btn${SET[k]?' on':''}" data-set="${k}">${n}: ${SET[k]?'on':'off'}</button>`).join('')}<button class="btn" data-set="dock">Reset console position</button></div>
  ${inGame?`<h3>Game systems (this ${S.mode})</h3><div class="opts">${Object.entries(OPTS).map(([k,[n,d]])=>`<button class="opt${S.opt[k]?' on':''}" data-opt="${k}"><b>${S.opt[k]?'✓':'○'} ${n}</b><span>${d}</span></button>`).join('')}</div>`:''}
  ${inGame?`<h3>Blueprints</h3><p class="sub">Copy your hall layout as text to share, or paste one in${S.mode==='sandbox'?'':' (sandbox only)'}. Customers and configs aren’t included.</p>
  <div class="row"><button class="btn" data-set="export">Copy layout</button>${S.mode==='sandbox'?'<button class="btn" data-set="import">Import layout</button>':''}</div><textarea id="bp" rows="3" aria-label="Layout code" placeholder="Paste a layout code here"></textarea>`:''}
  <div class="row"><button class="btn pri" data-close>Done</button></div>`);
}
function exportBP(){const items=[];S.grid.forEach((c,i)=>{if(c&&c.t!=='fibre'&&c.t!=='core'){items.push([i%GW,i/GW|0,c.t,c.t==='rack'?S.racks[c.id].dir:0])}});return'HA1:'+btoa(JSON.stringify(items))}
function importBP(code){try{if(!code.startsWith('HA1:'))throw 0;const items=JSON.parse(atob(code.slice(4)));let n=0;items.forEach(([x,y,t,d])=>{if(B[t]&&!cell(x,y)&&leased(x)){if(put(x,y,t,d))n++}});toast(`Placed ${n} items from the blueprint`,'ok');render()}catch(e){toast('That doesn’t look like a Hot Aisle layout code','bad')}}
function careerSetup(mode){
  let diff='normal';const opt={jobs:true,research:true,expand:mode==='career',energy:true,failures:true,incidents:true};
  const draw=()=>{modal(`<h2>${mode==='career'?'New career':'New sandbox'}</h2>${mode==='career'?`<h3>Difficulty</h3><div class="opts three">${Object.entries(DIFF).map(([k,d])=>`<button class="opt${diff===k?' on':''}" data-diff="${k}"><b>${d.n}</b><span>${d.d}</span></button>`).join('')}</div>`:''}
    <h3>Optional systems</h3><p class="sub">Everything is optional. Turn things off for a calmer game; you can change most of them later in Settings.</p>
    <div class="opts">${Object.entries(OPTS).map(([k,[n,d]])=>`<button class="opt${opt[k]?' on':''}" data-sopt="${k}"><b>${opt[k]?'✓':'○'} ${n}</b><span>${d}</span></button>`).join('')}</div>
    <div class="row"><button class="btn pri" data-start="1">Start ${mode}</button><button class="btn" data-m="title">Back</button></div>`);
    $('#mbox').querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{diff=b.dataset.diff;draw()});
    $('#mbox').querySelectorAll('[data-sopt]').forEach(b=>b.onclick=()=>{opt[b.dataset.sopt]=!opt[b.dataset.sopt];draw()});
    $('#mbox').querySelector('[data-start]').onclick=()=>{fresh(mode);S.opt=opt;S.diff=diff;S.evm=DIFF[diff].ev;if(mode==='career'){S.money=DIFF[diff].money;S.lease=opt.expand?12:GW}
      if(opt.jobs||mode==='career'){const t=mkStaff('tech',1);t.trait='meticulous';t.sal=mode==='sandbox'?0:65;S.staff.push(t)}refreshCands();
      closeModal();speed=1;setSpeedUI();save();render();if(mode==='career')setTimeout(manual,300)};
  };draw();
}
document.getElementById('modal').addEventListener('click',e=>{
  const rs=e.target.closest('[data-res]');if(rs){startRes(rs.dataset.res);return}
  const ic=e.target.closest('[data-inc]');if(ic){incPick(+ic.dataset.inc);return}
  const th=e.target.closest('[data-theme]');if(th){SET.theme=th.dataset.theme;saveSet();applyTheme();settingsModal();return}
  const st=e.target.closest('[data-set]');if(st){const k=st.dataset.set;
    if(k==='dock')dockTerm();else if(k==='export'){const code=exportBP();$('#bp').value=code;navigator.clipboard.writeText(code).then(()=>toast('Layout code copied','ok'),()=>toast('Copy blocked: select the code in the box instead','warn'));return}
    else if(k==='import'){importBP($('#bp').value.trim());return}else{SET[k]=!SET[k];saveSet();applyTheme()}settingsModal();return}
  const op=e.target.closest('[data-opt]');if(op){const k=op.dataset.opt;S.opt[k]=!S.opt[k];if(k==='expand'&&!S.opt.expand)S.lease=GW;if(k==='jobs'&&!S.opt.jobs){S.jobs.forEach(j=>{const w=S.staff.find(x=>x.id===j.w);if(w){w.job=null;w.st='idle'}});S.jobs=[]}save();settingsModal();render();return}
},true);
applyTheme();
fresh('career');render();requestAnimationFrame(loop);titleScreen();
