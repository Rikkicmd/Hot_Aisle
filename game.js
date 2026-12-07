/* Hot Aisle · simulation, rendering and UI · © 2026 Rikki Keene */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fm=n=>(n<0?'-£':'£')+Math.abs(Math.round(n)).toLocaleString('en-GB');
const clone=o=>JSON.parse(JSON.stringify(o));
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const wk=(k,txt)=>`<button class="wk" data-wiki="${k}">${txt||WIKI[k][1]}</button>`;

let S,tool=null,rot=0,sel=null,hover=null,speed=1,acc=0,frame=0,heat=false,tab='cust',parts=[],elSel=null,sound=true,ac=null,lastAcad=0;
const tech={x:2.5*T,y:7.5*T,tx:null,ty:null,face:1};

/* ================= state ================= */
function cell(x,y){return x<0||y<0||x>=GW||y>=GH?{t:'wall'}:S.grid[y*GW+x]}
function baseState(mode){
  S={v:2,mode,lesson:null,money:mode==='sandbox'?1e7:40000,rep:mode==='sandbox'?100:20,day:1,grid:Array(GW*GH).fill(null),racks:{},core:{x:1,y:6,sw:null},contracts:[],offers:[],tickets:[],
     isp:0,outage:0,wave:0,genRun:0,nid:1,stats:{lived:0,rev:0,rode:0,genRide:0,gpu:false,streak:0,best:0,tix:0,green:false},log:[],won:false,over:false,delta:0,events:true,flags:{}};
  advBase(mode);S.v=3;const c=defCfg('core-sw-01',true);S.core.sw={run:c,start:clone(c)};
  S.grid[6*GW+0]={t:'fibre'};S.grid[6*GW+1]={t:'core'};
  sessions={};activeSess=null;sel=null;tool=null;elSel=null;
}
function rackNum(){const used=new Set(racks().map(r=>r.n));for(let i=1;i<=23;i++)if(!used.has(i))return i;return 0}
function put(x,y,t,dir=0){
  const c={t};
  if(t==='rack'){const n=rackNum();if(!n)return null;const id='r'+(S.nid++);c.id=id;const cfg=defCfg('rack-'+n);
    S.racks[id]={id,x,y,n,dir,temp:22,hot:0,devs:[],blank:false,dual:false,optic:true,pwrOff:false,sw:{run:cfg,start:clone(cfg)}}}
  S.grid[y*GW+x]=c;return t==='rack'?S.racks[c.id]:c;
}
function fresh(mode){
  baseState(mode);put(0,1,'power');
  if(mode==='career')S.offers.push(mkContract(0,{vlan:10,net:{base:'10.0.10.0',len:24,rule:'given'},ded:false,dl:25,exp:99,rent:160,term:60,tut:true}));
  else{for(let i=0;i<4;i++)makeOffer(true)}
}
function mkNet(n,rule,len){
  const used=new Set([...S.contracts,...S.offers].map(c=>c.net.base.split('.').slice(0,3).join('.')));let base;
  do{const blk=2**(32-len);base=`10.${rnd(1,250)}.${rnd(0,255)}.${len>24?rnd(0,256/blk-1)*blk:0}`}while(used.has(base.split('.').slice(0,3).join('.')));
  return{base,len,rule};
}
function mkContract(i,o={}){
  const t=TPL[i];const used=new Set([...S.contracts,...S.offers].map(c=>c.vlan));
  let vlan=o.vlan;while(!vlan||used.has(vlan))vlan=rnd(2,99)*10+(Math.random()<.3?rnd(1,9):0);
  const ded=o.ded??Math.random()<.35;
  let net=o.net;
  if(!net){const maxLen=32-Math.ceil(Math.log2(t.d.length+3));
    if(S.rep<15)net=mkNet(t.d.length,'given',24);else{const len=rnd(24,Math.min(29,maxLen));net=mkNet(t.d.length,S.rep<35?'first':pick(['first','last']),len)}}
  const base=t.d.reduce((a,k)=>a+DEV[k].rent,0)+t.mbps*.04+(t.sec||0)*30+(t.ups?60:0)+(t.dual?80:0)+(t.lag?80:0);
  const rent=o.rent??Math.round(base*(.9+Math.random()*.3)*(ded?1.7:1)/5)*5;
  return{id:S.nid++,ti:i,cust:t.c,tag:t.t,d:t.d.slice(),mbps:t.mbps,sec:t.sec||0,ups:!!t.ups,dual:!!t.dual,lag:!!t.lag,vlan,net,ded,
    setup:ded?t.d.reduce((a,k)=>a+DEV[k].cost,0):0,rent,term:o.term??rnd(45,90),dl:o.dl??rnd(8,14),exp:o.exp??7,st:'offer',rack:null,ports:[],ips:[],down:0,left:0,tut:!!o.tut,auto:false};
}
function makeOffer(quiet){
  const busy=new Set([...S.contracts,...S.offers].map(c=>c.ti));
  const ok=TPL.map((t,i)=>i).filter(i=>TPL[i].rep<=S.rep&&!busy.has(i));if(!ok.length)return;
  const i=pick(ok);S.offers.push(mkContract(i));if(!quiet){toast(`New enquiry: ${TPL[i].c}`,'info');beep('info')}
}
function signCustom(o){
  const c={id:S.nid++,ti:o.ti??(S.contracts.length*3+1)%COL.length,cust:o.cust,tag:o.tag,d:o.d,mbps:o.mbps||100,sec:o.sec||0,ups:!!o.ups,dual:!!o.dual,lag:!!o.lag,vlan:o.vlan,net:o.net,
    ded:false,setup:0,rent:o.rent||100,term:60,dl:999,exp:99,st:'pending',rack:null,ports:[],ips:[],down:0,left:60,tut:false,auto:false};
  S.contracts.push(c);return c;
}

/* ================= queries ================= */
const racks=()=>Object.values(S.racks).sort((a,b)=>a.n-b.n);
const rackByNum=n=>racks().find(r=>r.n===n);
const liveN=()=>S.contracts.filter(c=>c.st==='live').length;
const count=t=>S.grid.filter(c=>c&&c.t===t).length;
const secScore=()=>count('cctv')*B.cctv.sec+count('access')*B.access.sec+(S.staff?guards():0);
const rackHeat=r=>.1+r.devs.reduce((a,d)=>a+DEV[d.k].kw,0);
const coolHeat=r=>{let h=rackHeat(r);if(S.tech&&S.tech.liquid)h-=r.devs.filter(d=>d.k==='gpu').length*DEV.gpu.kw*.7;return h};
const usedU=r=>r.devs.reduce((a,d)=>a+DEV[d.k].u,0);
const dirty=sw=>JSON.stringify(sw.run)!==JSON.stringify(sw.start);
const gwOf=c=>{const sn=subnet(c.net.base,c.net.len);return n2ip(c.net.rule==='last'?sn.last:sn.first)};
function netTxt(c){const g=gwOf(c);return c.net.rule==='given'?`Gateway ${g}/${c.net.len}`:`Subnet ${c.net.base}/${c.net.len} · gateway = ${c.net.rule} usable`}
function air(r){
  const ix=r.x+DX[r.dir],iy=r.y+DY[r.dir];const res={recirc:false,blocked:false,contained:false,f:1};
  const ic=cell(ix,iy);
  if(ic&&ic.t!=='rack')res.blocked=true;
  for(const q of racks()){if(q===r)continue;
    const ex=q.x-DX[q.dir],ey=q.y-DY[q.dir];
    if(ex===ix&&ey===iy)res.recirc=true;
    if(q.x===ix&&q.y===iy&&ex===r.x&&ey===r.y)res.recirc=true;
    if(q.x+DX[q.dir]===ix&&q.y+DY[q.dir]===iy&&q.dir===(r.dir+2)%4)res.contained=true}
  if(ic&&ic.t==='rack'&&!res.recirc)res.blocked=true;
  res.f=(res.recirc||res.blocked)?.6:res.contained?(S.tech&&S.tech.contain?1.3:1.15):1;
  if(!r.blank&&r.devs.length&&usedU(r)<41)res.f*=.9;
  return res;
}
function airTxt(r){const a=air(r);return a.recirc?'BREATHING EXHAUST (recirculation)':a.blocked?'INTAKE BLOCKED':a.contained?'cold aisle, contained':'OK'}
function coolAlloc(){
  const cool={};racks().forEach(r=>cool[r.id]=0);const f=(S.wave>0?.7:1)*(S.dr===S.day?.85:1)*(S.staff?facilBonus():1);
  S.grid.forEach((c,i)=>{if(!c||(c.t!=='cool'&&c.t!=='inrow')||(S.broken&&S.broken[i]))return;const x=i%GW,y=i/GW|0,b=B[c.t];
    const near=racks().filter(r=>Math.max(Math.abs(x-r.x),Math.abs(y-r.y))<=b.r);const tot=near.reduce((a,r)=>a+coolHeat(r),0);
    near.forEach(r=>cool[r.id]+=b.cap*f*(tot?coolHeat(r)/tot:1/near.length))});
  return cool;
}
const coolers=r=>S.grid.filter((c,i)=>c&&(c.t==='cool'||c.t==='inrow')&&Math.max(Math.abs(i%GW-r.x),Math.abs((i/GW|0)-r.y))<=B[c.t].r).length;
function fac(){
  const T_=S.tech||{};let it=0,cl=working('cool')*.5+working('inrow')*.3;for(const r of racks()){it+=rackHeat(r);cl+=coolHeat(r)*.45/air(r).f}
  if(T_.free)cl*=.7;const loss=working('ups')?it*.05*(T_.liion?.5:1):0,over=.3+it*.04,total=it+cl+loss+over+.4;
  return{it,cool:cl,total,cap:count('power')*B.power.kw,ups:working('ups')*B.ups.kw*(T_.liion?1.5:1),gen:working('gen')*B.gen.kw,pue:it>.2?total/it:0};
}
const bwUsed=ex=>S.contracts.filter(c=>(c.st==='live'||c.st==='down')&&c!==ex).reduce((a,c)=>a+c.mbps,0);
const fireCovers=r=>S.grid.some((c,i)=>c&&c.t==='fire'&&Math.max(Math.abs(i%GW-r.x),Math.abs((i/GW|0)-r.y))<=B.fire.r);
function fmtPorts(l){l=[...l].sort((a,b)=>a-b);const out=[];for(let i=0;i<l.length;i++){let j=i;while(j+1<l.length&&l[j+1]===l[j]+1)j++;out.push(j>i?`port1.0.${l[i]}-1.0.${l[j]}`:`port1.0.${l[i]}`);i=j}return out.join(', ')}
function uplinkObj(r){const cf=r.sw.run,p=cf.ports[24];return p.g?(cf.sa[p.g]||p):p}
function uplinkName(r){const p=r.sw.run.ports[24];return p.g?'sa'+p.g:'port1.0.24'}
function lagActive(r){const p=r.sw.run.ports;return p[23].g>0&&p[23].g===p[24].g&&!!r.sw.run.sa[p[24].g]}
function uplinkUp(r){const p=r.sw.run.ports;if(lagActive(r))return(!p[23].s)||(!p[24].s&&r.optic!==false);return!p[24].s&&r.optic!==false}

function path(c){
  const r=S.racks[c.rack];const v=c.vlan,gw=gwOf(c),sn=subnet(c.net.base,c.net.len),core=S.core.sw.run,dst=c.ips[0]||n2ip(sn.first+1);
  if(!r)return[{id:'kit',name:'Install',ok:false,why:'Kit not installed in a rack yet',say:''}];
  const H=[];const hop=(id,name,ok,why,say)=>H.push({id,name,ok,why,say});
  hop('isp','Internet',!S.outage,'Power outage: the whole hall is dark',`A packet for ${dst} arrives over your ${ISP[S.isp].n} at ${core.host} port1.0.24.`);
  const s=core.svi[v];let why='';
  if(!core.vlans[v])why=`VLAN ${v} doesn't exist on ${core.host}`;else if(!s||!s.ip)why=`${core.host} has no interface vlan${v} gateway, so no route to ${n2ip(sn.net)}/${c.net.len}`;
  else if(s.s)why=`interface vlan${v} on ${core.host} is shut down`;else if(s.ip!==gw||s.len!==c.net.len)why=`interface vlan${v} is ${s.ip}/${s.len}, but this customer's gateway should be ${gw}/${c.net.len}`;
  hop('svi','Core routing',!why,why,`${core.host} matches ${dst} to connected network ${n2ip(sn.net)}/${c.net.len} on vlan${v}, where it is the gateway (${gw}).`);
  const cp=r.n<=23?core.ports[r.n]:null;
  hop('down','Core downlink',carries(cp,v),`${core.host} port1.0.${r.n} (down to RACK-${r.n}) isn't trunking VLAN ${v}`,`The frame leaves ${core.host} port1.0.${r.n} with an 802.1Q tag for VLAN ${v}, heading to RACK-${r.n}.`);
  const cf=r.sw.run,u=uplinkObj(r);why='';
  if(!uplinkUp(r))why=r.optic===false?`port1.0.24's optic on ${cf.host} has failed and there's no working LAG to fail over to`:`Uplink ${uplinkName(r)} on ${cf.host} is shut down`;
  else if(!cf.vlans[v])why=`VLAN ${v} not created on ${cf.host}`;else if(!carries(u,v))why=`Uplink ${uplinkName(r)} on ${cf.host} isn't trunking VLAN ${v}`;
  hop('up','Rack uplink',!why,why,`${cf.host} receives it on ${uplinkName(r)}${lagActive(r)?' (a 2-port LAG)':''}, reads the VLAN ${v} tag and looks up the server's MAC address.`);
  const bad=c.ports.filter(p=>{const q=cf.ports[p];return q.g||q.m!=='access'||q.v!==v}),sh=c.ports.filter(p=>cf.ports[p].s);
  why=sh.length?`${fmtPorts(sh)} on ${cf.host} is shut down (admin-down)`:bad.length?`${fmtPorts(bad)} not untagged in VLAN ${v}`:(r.loop&&r.loop.v===v&&loopOn(r))?`Broadcast storm in VLAN ${v} on ${cf.host}: frames are looping between two ports`:'';
  hop('acc','Access port',!why,why,`The tag is stripped and the frame goes out of ${fmtPorts(c.ports)} untagged.`);
  why=S.outage?'No power':r.pwrOff?`RACK-${r.n} lost power: no A+B PDUs during feed maintenance`:r.temp>45?`Rack too hot (${r.temp|0}°C), so the servers have shut down`:'';
  const dv=r.devs.find(d=>d.c===c.id);
  hop('srv','Server',!why,why,`${dv?dv.n:'The server'} (${dst}) receives the packet and replies. The reply retraces the same path.`);
  return H;
}
function issues(c){
  const out=path(c).filter(h=>!h.ok).map(h=>h.why);const f=fac(),r=S.racks[c.rack];
  if(S.nr&&S.nr[c.id]===S.day)out.push('Null-routed during a DDoS attack');if(S.ddos===S.day&&c.st!=='pending')out.push('Upstream link saturated by a DDoS attack');
  if(c.sec&&secScore()<c.sec)out.push(`Security score ${secScore()}, needs ${c.sec}`);
  if(c.ups&&f.ups<f.total)out.push(`Needs UPS covering the full ${f.total.toFixed(1)} kW hall load`);
  if(c.dual&&r&&!r.dual)out.push(`Needs A+B PDUs on RACK-${r.n}`);
  if(c.lag&&r&&!(lagActive(r)&&carries(uplinkObj(r),c.vlan)))out.push(`Needs a 2-port LAG uplink (ports 23-24) carrying VLAN ${c.vlan}`);
  if(c.st==='pending'&&S.mode!=='academy'&&bwUsed(c)+c.mbps>ISP[S.isp].mbps)out.push('Not enough bandwidth: upgrade the fibre');
  return out;
}

/* ================= kit ================= */
function plan(c,r){
  const occ=Array(42).fill(false);r.devs.forEach(d=>{for(let i=0;i<DEV[d.k].u;i++)occ[d.u+i]=true});
  const usedP=new Set(r.devs.map(d=>d.p));const free=[];for(let p=1;p<=22;p++)if(!usedP.has(p))free.push(p);
  if(free.length<c.d.length)return null;
  const order=c.d.map((k,i)=>({k,i})).sort((a,b)=>DEV[b.k].u-DEV[a.k].u);const place=[];
  for(const o of order){const u=DEV[o.k].u;let s=-1;
    for(let a=1;a+u-1<=41;a++){let ok=true;for(let j=0;j<u;j++)if(occ[a+j]){ok=false;break}if(ok){s=a;break}}
    if(s<0)return null;for(let j=0;j<u;j++)occ[s+j]=true;place.push({k:o.k,i:o.i,u:s})}
  place.sort((a,b)=>a.i-b.i);place.forEach((p,n)=>p.p=free[n]);return place;
}
function install(cid,rid,quiet){
  const c=S.contracts.find(x=>x.id===cid),r=S.racks[rid];if(!c||!r)return false;
  const pl=plan(c,r);if(!pl){if(!quiet)toast('Not enough free U or switch ports in that rack','bad');return false}
  const cnt={},sn=subnet(c.net.base,c.net.len),start=c.net.rule==='last'?sn.first:sn.first+1;c.ips=[];
  pl.forEach((p,i)=>{const pre=DEV[p.k].p;cnt[pre]=(cnt[pre]||0)+1;const ip=n2ip(start+i);c.ips.push(ip);
    r.devs.push({k:p.k,u:p.u,p:p.p,c:c.id,ip,n:`${c.tag}-${pre}-${String(cnt[pre]).padStart(2,'0')}`})});
  c.rack=rid;c.ports=pl.map(p=>p.p);
  if(!quiet){toast(`${c.cust} racked in RACK-${r.n} on ${fmtPorts(c.ports)}`,'ok');beep('ok');walkTo(r.x,r.y)}
  return true;
}
function unrack(c){const r=S.racks[c.rack];if(r)r.devs=r.devs.filter(d=>d.c!==c.id);c.rack=null;c.ports=[]}

/* ================= simulation ================= */
function rebootDev(id,why){const d=devOf(id);if(!d)return;d.sw.run=clone(d.sw.start);
  const s=sessions[id];if(s){s.ss=newSess();s.out.push('',`%% ${why||'System reboot'}`,'Loading startup-config...',`${d.sw.run.host} ready.`,'');if(activeSess===id)renderTerm()}}
function rebootAll(why){rebootDev('core',why);racks().forEach(r=>rebootDev(r.id,why))}
function cut(){S.outage=1;rebootAll('Power lost. Rebooting');toast('Power cut! Every switch rebooted from its startup-config.','bad');beep('bad');setTimeout(()=>{S.outage=0;render()},1200)}
function gridOutage(){const f=fac();
  if(f.ups>=f.total&&f.gen>=f.total){S.genRun=3;S.stats.genRide++;toast('Grid outage! UPS bridged 12 seconds while the generator started. Lights stay on.','ok');log('Survived a grid outage on generator');beep('ok');return true}
  S.outage=1;rebootAll('Power lost. Rebooting');
  toast(f.ups>=f.total?'Grid outage: the UPS carried the hall for 11 minutes, then the batteries ran flat. No generator.':'Grid outage and the UPS couldn’t carry the load. Everything went dark.','bad');beep('bad');log('Grid outage took the hall down');
  if(S.mode==='academy')setTimeout(()=>{S.outage=0;render()},1200);return false}
function feedMaint(){
  if(count('power')<2){toast('Feed maintenance needs a second power feed to switch to. With one feed, this is an outage.','bad');racks().forEach(r=>{r.pwrOff=true;rebootDev(r.id,'PDU lost power')});if(S.mode==='academy')setTimeout(()=>{racks().forEach(r=>r.pwrOff=false);render()},1200);return false}
  let lost=0;racks().forEach(r=>{if(!r.dual&&r.devs.length){r.pwrOff=true;lost++;rebootDev(r.id,'PDU A lost power')}});
  toast(lost?`Feed A maintenance: ${lost} rack(s) without A+B PDUs lost power.`:'Feed A maintenance: every rack stayed up on its B feed.',lost?'bad':'ok');beep(lost?'bad':'ok');log(lost?`Feed maintenance dropped ${lost} racks`:'Feed maintenance with no impact');
  if(S.mode==='academy')setTimeout(()=>{racks().forEach(r=>r.pwrOff=false);render()},1500);return!lost}
function trip(msg){S.outage=1;rebootAll('Power lost. Rebooting');toast(msg+'. Every switch rebooted, so any config you hadn’t saved is gone.','bad');beep('bad');log(msg)}
function thermalStep(rate){
  const cool=coolAlloc();
  for(const r of racks()){const h=coolHeat(r),a=air(r),eff=cool[r.id]*a.f;
    let target=eff>0?18+12*(h/eff):30+h*15;if(a.recirc)target+=3;
    r.temp+=(target-r.temp)*rate;
    if(S.mode==='academy')continue;
    if(r.temp>52)r.hot++;else r.hot=0;
    if(r.hot>=3){
      if(fireCovers(r)){S.money-=1500;r.temp=30;r.hot=0;S.rep-=2;ach('fire');toast(`FIRE in RACK-${r.n}! Suppression discharged. Gas refill £1,500`,'bad');log(`Fire suppressed in RACK-${r.n}`)}
      else{toast(`RACK-${r.n} caught fire and burned out. No suppression in range.`,'bad');log(`RACK-${r.n} destroyed by fire`);beep('bad');
        S.contracts.filter(c=>c.rack===r.id).forEach(c=>{c.st='ended';S.rep-=10});S.contracts=S.contracts.filter(c=>c.st!=='ended');
        S.grid[r.y*GW+r.x]=null;delete S.racks[r.id];delete sessions[r.id];if(activeSess===r.id)activeSess=null;if(sel&&sel.x===r.x&&sel.y===r.y)sel=null}}
  }
}
const FAULTS={
  shut:{f:(cf,c,dv)=>{cf.ports[dv.p].s=true},t:(c,dv)=>`${dv.n} has no link light. The rest of our servers are fine.`,h:'Look for a port that is admin-down in show interface brief.'},
  vlan:{f:(cf,c,dv)=>{cf.ports[dv.p].v=1},t:(c,dv)=>`${dv.n} has a link light but can’t reach its gateway.`,h:'show vlan brief or show mac address-table: is that server in the right VLAN?'},
  trunk:{f:(cf,c)=>{const u=cf.ports[24].g?cf.sa[cf.ports[24].g]:cf.ports[24];const base=u.a==='all'?Object.keys(cf.vlans).map(Number):u.a;u.a=base.filter(v=>v!==c.vlan)},t:()=>`None of our servers are reachable. Nothing changed at our end!`,h:'Every server down at once points at the shared path. Does the rack uplink still carry the VLAN?'},
  svi:{core:1,f:(cf,c)=>{if(cf.svi[c.vlan])cf.svi[c.vlan].s=true},t:()=>`Our servers can see each other but can’t get to the internet.`,h:'Layer 2 works, so check Layer 3: show ip interface brief on the core.'}
};
function fault(c,type){
  const r=S.racks[c.rack];if(!r)return;const dv=pick(r.devs.filter(d=>d.c===c.id));const F=FAULTS[type];
  if(type==='loop'){if(!loopFault(c))fault(c,'shut');return}
  const sw=F.core?S.core.sw:r.sw;F.f(sw.run,c,dv);F.f(sw.start,c,dv);
  S.tickets.push({id:S.nid++,cid:c.id,type,text:F.t(c,dv),hint:F.h,age:0,showHint:!!(S.tech&&S.tech.dcim),fx:{p:dv.p}});
}
function opticFail(r){
  r.optic=false;
  if(lagActive(r)&&!r.sw.run.ports[23].s){toast(`Optic failed on RACK-${r.n} port1.0.24. The LAG kept everyone up. Replace it when you can.`,'warn');log(`Optic failed on RACK-${r.n} (LAG held)`);return}
  if(jobsOn()&&S.staff.some(w=>w.role==='tech')){S.money-=UPG.optic.c;queueJob({type:'optic',key:'o'+r.id,rid:r.id,label:`Replace optic in RACK-${r.n}`})}
  const c=S.contracts.find(k=>k.rack===r.id&&k.st==='live');
  if(c)S.tickets.push({id:S.nid++,cid:c.id,type:'optic',text:`Everything we have in RACK-${r.n} dropped at the same time.`,hint:'show interface brief on the rack: is port1.0.24 down? Replace the optic from the Inspect panel, or build a LAG so one optic can’t take you down.',age:0,showHint:false});
  toast(`Something just dropped in RACK-${r.n}…`,'bad');beep('bad');
}
function resolveTickets(){
  S.tickets=S.tickets.filter(t=>{const c=S.contracts.find(k=>k.id===t.cid);if(!c)return false;
    if(!issues(c).length){if(S.mode!=='academy'){const fast=t.age<=2;if(fast){S.money+=c.rent*2;S.rep=Math.min(100,S.rep+2)}else S.rep+=.5;toast(`Ticket closed for ${c.cust}${fast?`. Quick fix bonus ${fm(c.rent*2)}`:''}`,'ok')}else toast(`Fixed: ${c.cust}`,'ok');
      S.stats.tix++;log(`Resolved ticket for ${c.cust}`);beep('ok');return false}return true});
}
function day(){
  S.day++;S.outage=0;racks().forEach(r=>{r.pwrOff=(r.offUntil||0)>=S.day;if(r.pwrOff)rebootDev(r.id,'Rack powered down')});if(S.genRun>0)S.genRun--;
  const pay=advDay();
  const f=fac(),ev=S.events;
  if(f.total>f.cap)trip(`Breaker tripped: ${f.total.toFixed(1)} kW load on ${f.cap} kW supply`);
  else if(ev){
    const R=Math.random();
    if(R<.04){if(f.ups>=f.total&&f.ups>0){S.stats.rode++;toast('Grid blip. The UPS carried the hall through.','ok');log('Rode out a grid blip on UPS')}else trip('Grid power blip'+(f.ups?' and the UPS is too small':', with no UPS fitted'))}
    else if(R<.055&&S.day>15){if(gridOutage())S.money-=300}
    else if(R<.085&&count('power')>=2)feedMaint();
  }
  if(S.wave>0)S.wave--;else if(ev&&Math.random()<.03){S.wave=4;toast('Heatwave! Cooling capacity down 30% for 4 days','warn');log('Heatwave began')}
  thermalStep(.6);
  if(ev&&Math.random()<.025*S.evm){const c=racks().filter(r=>r.devs.length&&r.optic!==false);if(c.length)opticFail(pick(c))}
  if(ev&&Math.random()<.055*S.evm*(S.tech.dcim?.7:1)&&liveN()>=2&&S.rep>=8&&S.tickets.length<3){const c=pick(S.contracts.filter(k=>k.st==='live'));fault(c,pick(['shut','vlan','trunk','svi','loop']));toast(`New trouble ticket from ${c.cust}`,'warn');beep('bad')}
  S.offers.forEach(o=>o.exp--);S.offers=S.offers.filter(o=>o.exp>0);
  if(S.offers.length<(S.mode==='sandbox'?5:3)&&Math.random()<(S.mode==='sandbox'?.8:.4))makeOffer();
  let inc=0,breach=false;
  for(const c of S.contracts){
    if(c.st==='pending'){c.dl--;const is=issues(c);
      if(!is.length){c.st='live';c.left=c.term;S.stats.lived++;if(c.d.includes('gpu'))S.stats.gpu=true;toast(`${c.cust} is LIVE! ${fm(c.rent)}/day`,'ok');beep('live');log(`${c.cust} went live`)}
      else if(c.dl<0){toast(`${c.cust} walked away: missed the go-live date`,'bad');log(`${c.cust} cancelled`);S.rep-=5;unrack(c);c.st='ended'}}
    else if(c.st==='live'||c.st==='down'){const is=issues(c);
      if(is.length){if(c.st==='live'){toast(`SLA breach: ${c.cust}. ${is[0]}`,'bad');beep('bad')}
        c.st='down';c.down++;breach=true;S.rep-=1.5;
        if(c.down>=4){const pen=c.rent*4;S.money-=pen;S.rep-=8;toast(`${c.cust} terminated. Penalty ${fm(pen)}`,'bad');log(`${c.cust} terminated after outages`);unrack(c);c.st='ended'}}
      else{if(c.st==='down')toast(`${c.cust} service restored`,'ok');c.st='live';c.down=0;inc+=c.rent;S.rep=Math.min(100,S.rep+.25);c.left--;
        if(c.left<=0){if(Math.random()<.5+S.rep/200){c.left=c.term;c.rent=Math.round(c.rent*1.05);toast(`${c.cust} renewed at ${fm(c.rent)}/day`,'ok');log(`${c.cust} renewed`)}
          else{toast(`${c.cust} contract ended amicably`,'info');log(`${c.cust} contract ended`);unrack(c);c.st='ended'}}}}
  }
  S.contracts=S.contracts.filter(c=>c.st!=='ended');S.tickets.forEach(t=>t.age++);resolveTickets();
  S.rep=Math.max(0,S.rep);
  const cost=eCost(f)+(S.opt.jobs?20:50)+racks().length*8+ISP[S.isp].day+pay;S.delta=inc-cost;S.money+=S.delta;S.stats.rev+=inc;
  if(S.mode==='sandbox')S.money=1e7;
  if(breach)S.stats.streak=0;else if(liveN()>=3)S.stats.streak++;S.stats.best=Math.max(S.stats.best,S.stats.streak);
  if(liveN()>=5&&fac().pue<=1.6)S.stats.green=true;
  if(S.mode==='career'&&!S.won&&GOALS.every(g=>g[2]())){S.won=true;showWin()}
  if(S.mode==='career'&&S.money<-15000&&!S.over){S.over=true;showOver()}
  save();render();
}
const GOALS=[
 ['First light','Get your first customer live',()=>S.stats.lived>=1],
 ['Cool customer','4+ racks and none breathing exhaust or blocked',()=>racks().length>=4&&racks().every(r=>{const a=air(r);return!a.recirc&&!a.blocked})],
 ['Growing pains','4 customers live at once',()=>liveN()>=4],
 ['Belt and braces','Ride out a grid blip on UPS',()=>S.stats.rode>=1],
 ['Lights stay on','Survive a long grid outage on generator',()=>S.stats.genRide>=1],
 ['Help desk hero','Resolve 3 trouble tickets',()=>S.stats.tix>=3],
 ['Six figures','Earn £100,000 in rent',()=>S.stats.rev>=100000],
 ['Green hall','PUE 1.6 or better with 5+ customers live',()=>S.stats.green],
 ['Feeding the GPUs','Get a GPU customer live',()=>S.stats.gpu],
 ['Five nines-ish','30 days in a row without an SLA breach (3+ live)',()=>S.stats.best>=30],
 ['Tier IV','Reach 75 reputation',()=>S.rep>=75]];

/* ================= automation ================= */
function genScript(c){
  const r=S.racks[c.rack];if(!r)return null;const cf=r.sw.run,core=S.core.sw.run,v=c.vlan,R=['enable','configure terminal','vlan database',`vlan ${v} name ${c.tag}`,'exit',`interface ${fmtPorts(c.ports).replace(/, port/g,',port')}`,'switchport mode access',`switchport access vlan ${v}`,`description ${c.tag} servers`,'exit'];
  if(c.lag&&!lagActive(r))R.push('interface port1.0.23-1.0.24','static-channel-group 1','exit');
  const upn=(c.lag||lagActive(r))?'sa'+(cf.ports[24].g||1):'port1.0.24';
  R.push(`interface ${upn}`,'switchport mode trunk',`switchport trunk allowed vlan add ${v}`,'end','write memory');
  const C=['enable','configure terminal','vlan database',`vlan ${v} name ${c.tag}`,'exit'];
  const cp=core.ports[r.n];if(!(cp.m==='trunk'&&cp.a==='all'))C.push(`interface port1.0.${r.n}`,'switchport mode trunk',`switchport trunk allowed vlan add ${v}`,'exit');
  C.push(`interface vlan${v}`,`ip address ${gwOf(c)}/${c.net.len}`,'end','write memory');
  return{rack:R,core:C,r};
}
function runScript(id,lines){const d=devOf(id),ss=newSess();const out=[];lines.forEach(l=>{out.push(promptOf(d,ss)+l);out.push(...cli(d,ss,l))});return out}

/* ================= sprites ================= */
const DIG={0:'111101101101111',1:'010110010010111',2:'111001111100111',3:'111001111001111',4:'101101111001001',5:'111100111001111',6:'111100111101111',7:'111001001001001',8:'111101111101111',9:'111101111001111'};
function num(g,n,x,y,c){const s=String(n);g.fillStyle='#0b1214';g.fillRect(x-1,y-1,s.length*4+1,7);g.fillStyle=c;[...s].forEach((ch,i)=>{const p=DIG[ch];for(let j=0;j<15;j++)if(p[j]==='1')g.fillRect(x+i*4+j%3,y+(j/3|0),1,1)})}
function spr(g,t,x,y,f,o={}){
  const r=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};
  const bl=((f>>4)+(o.seed||0))%2;
  switch(t){
  case'rack':{g.save();g.translate(x+12,y+12);g.rotate((o.dir||0)*Math.PI/2);const q=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(a,b,w,h)};
    q(-11,-11,22,22,'#040708');q(-10,-10,20,20,o.hot?'#3a2522':'#1e282c');
    q(-10,-10,20,3,o.hot?'#6a2a1c':'#141c1f');for(let i=-9;i<9;i+=2)q(i,-9,1,1,o.hot?'#ff7a4a':'#2a3a40');
    for(let i=0;i<4;i++)q(-8,-5+i*2,16,1,o.hot?'#4d2c26':'#2b3a40');
    (o.tags||[]).slice(0,5).forEach((c,i)=>q(-8+i*3,3,2,1,c));
    q(-10,5,20,5,'#0c1214');q(-10,5,20,1,'#33444a');
    for(let i=0;i<8;i++){const ph=((f>>2)+i*5+(o.seed||0)*3)%7;q(-8+i*2,7,1,1,o.down?(bl?'#ff4d3d':'#4a1712'):(i<o.n?(ph>1?'#3dff8a':'#156b38'):'#26332f'))}
    q(7,7,2,2,o.dirty?(bl?'#ffc24b':'#4d3a10'):'#4fb3ff');if(o.optic===false)q(-9,7,1,1,bl?'#ff4d5e':'#000');
    g.restore();if(o.n0)num(g,o.n0,x+(o.n0>9?8:10),y+9,'#e4eff1');if(o.dual){r(1,1,2,2,'#ffd23f');r(21,1,2,2,'#ffd23f')}break}
  case'cool':r(1,1,22,22,'#5f7a87');r(2,2,20,20,'#c3d6de');r(5,4,14,14,'#4d6b79');
    if((f>>2)%2){r(11,5,2,12,'#e9f5fa');r(6,10,12,2,'#e9f5fa')}else for(let i=0;i<12;i++){r(6+i,5+i,1,1,'#e9f5fa');r(17-i,5+i,1,1,'#e9f5fa')}
    r(11,10,2,2,'#26414d');r(3,20,18,2,'#4fb3ff');break;
  case'power':r(1,1,22,22,'#121212');for(let i=0;i<22;i+=4){r(1+i,1,2,3,'#f4c430');r(1+i,20,2,3,'#f4c430')}r(3,5,18,14,'#2d2b1f');
    [[12,6],[11,7],[10,8],[9,9],[9,10],[10,10],[11,10],[12,10],[13,10],[12,11],[11,12],[10,13],[9,14]].forEach(([a,b])=>r(a,b,3,1,'#ffd84d'));r(18,7,2,2,bl?'#3dff8a':'#156b38');break;
  case'ups':r(2,2,20,20,'#5a646a');r(3,3,18,18,'#262d31');r(5,5,14,3,'#16303f');r(6,6,8,1,'#4fb3ff');for(let i=0;i<5;i++)r(5+i*3,10,2,9,i<4||bl?'#3dff8a':'#1b4d30');break;
  case'gen':r(1,4,22,17,'#a57a10');r(2,5,20,15,'#f2c230');r(4,8,11,9,'#3a3a2a');for(let i=0;i<4;i++)r(5,9+i*2,9,1,'#6a6a50');r(17,1,3,6,'#555');r(16,12,4,4,'#222');r(17,13,2,2,o.run?(bl?'#3dff8a':'#156b38'):'#333');break;
  case'fire':r(8,4,8,18,'#c92a22');r(8,4,8,2,'#ff7a6e');r(10,2,4,2,'#9aa');r(11,1,2,1,'#677');r(9,10,6,5,'#f2f2f2');r(11,11,2,3,'#c92a22');r(17,5,5,6,'#2a1416');r(19,7,1,1,bl?'#ff3b30':'#5a1410');break;
  case'cctv':r(10,15,3,7,'#7d878c');r(5,9,13,7,'#dfe4e6');r(5,15,13,1,'#a9b3b8');r(16,10,4,4,'#1b2326');r(17,11,2,2,'#4fb3ff');r(7,11,1,1,bl?'#ff3b30':'#5a1410');break;
  case'access':r(3,1,18,22,'#4a382b');r(4,2,16,20,'#7a5d47');r(4,12,16,1,'#6a4f3c');r(17,11,1,3,'#e0c977');r(6,5,4,6,'#11181a');r(7,6,2,1,bl?'#3dff8a':'#156b38');r(7,8,2,2,'#556');break;
  case'fibre':r(0,8,16,8,'#b85c14');r(0,9,16,2,'#ffad5c');{const p=(f>>1)%20;r(p-3,11,3,3,'#fff1c4')}r(14,2,10,20,'#2f383c');r(15,3,8,18,'#3f4a4f');for(let i=0;i<5;i++)r(17,5+i*3,4,1,bl&&i%2?'#3dff8a':'#ffad5c');break;
  case'core':r(0,0,24,24,'#040708');r(1,1,22,22,'#163049');r(1,1,22,3,'#0e2235');for(let j=0;j<4;j++)for(let i=0;i<9;i++){const ph=((f>>2)+i*3+j*7)%9;r(3+i*2,7+j*3,1,1,ph>2?'#3dff8a':'#156b38')}
    r(3,20,18,2,o.dirty?(bl?'#ffc24b':'#4d3a10'):'#4fb3ff');break;
  case'inrow':r(5,1,14,22,'#4f6874');r(6,2,12,20,'#c3d6de');for(let i=0;i<6;i++)r(7,4+i*3,10,1,((f>>2)+i)%3?'#7f9aa7':'#e9f5fa');r(6,20,12,2,'#4fb3ff');r(15,3,2,1,bl?'#3dff8a':'#156b38');break;
  case'solar':r(3,18,2,5,'#666');r(19,18,2,5,'#666');r(1,3,22,16,'#cfd6da');r(2,4,20,14,'#1b2b4a');for(let i=0;i<4;i++)r(2+i*5,4,1,14,'#3b5a8a');for(let j=0;j<3;j++)r(2,8+j*4,20,1,'#3b5a8a');r(4+((f>>3)%16),5,2,2,'#bfe3ff');break;
  case'sell':for(let i=0;i<14;i++){r(4+i,4+i,3,3,'#ff4d5e');r(17-i,4+i,3,3,'#ff4d5e')}break;
  }
}
function floor(g,x,y,k){
  g.fillStyle=k==='cold'?FL.cold:k==='hot'?FL.hot:FL.base;g.fillRect(x,y,T,T);
  g.fillStyle=FL.hi;g.fillRect(x,y,T,1);g.fillRect(x,y,1,T);g.fillStyle=FL.lo;g.fillRect(x+T-1,y,1,T);g.fillRect(x,y+T-1,T,1);
  if(k==='cold'){g.fillStyle=FL.dot;for(let a=4;a<22;a+=4)for(let b=4;b<22;b+=4)g.fillRect(x+a,y+b,1,1)}
  if(k==='hot'){g.fillStyle=FL.hotl;for(let a=3;a<22;a+=6)g.fillRect(x+a,y+3,2,18)}
}
function techSpr(g,x,y){x|=0;y|=0;const r=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};const st=tech.tx!==null&&(frame>>3)%2;
  r(-3,-12,7,3,'#ffd23f');r(-2,-9,5,4,'#e8b48a');r(-3,-5,7,6,'#ff9f1c');r(-3,-3,7,1,'#f2f2f2');r(-3,1,3,5-(st?1:0),'#2d3a4a');r(1,1,3,5-(st?0:1),'#2d3a4a');r(-4,6,9,1,'#0006')}

/* ================= map render ================= */
const cv=$('#map'),ctx=cv.getContext('2d');cv.width=GW*T;cv.height=GH*T;
function draw(){
  const coolSet=new Set();S.grid.forEach((c,i)=>{if(c&&(c.t==='cool'||c.t==='inrow')&&!(S.broken&&S.broken[i])){const x=i%GW,y=i/GW|0,rr=B[c.t].r;for(let a=-rr;a<=rr;a++)for(let b=-rr;b<=rr;b++)coolSet.add((y+b)*GW+(x+a))}});
  const kind={};
  racks().forEach(r=>{const ix=r.x+DX[r.dir],iy=r.y+DY[r.dir],ex=r.x-DX[r.dir],ey=r.y-DY[r.dir];
    if(coolSet.has(iy*GW+ix))kind[iy*GW+ix]=kind[iy*GW+ix]==='hot'?'mix':'cold';
    if(r.devs.length)kind[ey*GW+ex]=kind[ey*GW+ex]==='cold'?'mix':'hot'});
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const k=kind[y*GW+x];floor(ctx,x*T,y*T,k==='mix'?'hot':k)}
  S.grid.forEach((c,i)=>{if(!c)return;const x=i%GW,y=i/GW|0;
    if(c.t==='rack'){const r=S.racks[c.id];const tags=[...new Set(r.devs.map(d=>d.c))].map(id=>{const k=S.contracts.find(z=>z.id===id);return k?COL[k.ti%COL.length]:'#888'});
      const down=S.contracts.some(k=>k.rack===r.id&&k.st==='down')||r.pwrOff;
      spr(ctx,'rack',x*T,y*T,frame,{dir:r.dir,n:Math.min(8,r.devs.length),tags,hot:r.temp>32,down,dirty:dirty(r.sw),seed:r.n,n0:r.n,optic:r.optic,dual:r.dual});
      if(SET.fx&&r.temp>30&&r.devs.length&&Math.random()<(r.temp-28)/50){const ex=x-DX[r.dir],ey=y-DY[r.dir];parts.push({x:ex*T+4+Math.random()*16,y:ey*T+6+Math.random()*12,l:40,c:r.temp>40?'#ff4d3d':'#ff9f45',vy:-.3})}}
    else{spr(ctx,c.t,x*T,y*T,frame,{seed:i,run:S.genRun>0,dirty:c.t==='core'&&dirty(S.core.sw)});
      if(c.t==='gen'&&S.genRun>0&&frame%6===0)parts.push({x:x*T+18,y:y*T+1,l:50,c:'#9aa4a8',vy:-.35})}});
  if(heat){
    racks().forEach(r=>{const a=air(r);const ix=r.x+DX[r.dir],iy=r.y+DY[r.dir],ex=r.x-DX[r.dir],ey=r.y-DY[r.dir];
      chev(ix,iy,(r.dir+2)%4,a.recirc?'#c58bff':'#4fb3ff');if(r.devs.length)chev(ex,ey,(r.dir+2)%4,'#ff6a3d');
      const k=Math.min(1,Math.max(0,(r.temp-18)/30));ctx.fillStyle=`rgba(255,${Math.round(220-180*k)},60,${.08+k*.4})`;ctx.fillRect(r.x*T,r.y*T,T,T)});
  }
  parts=parts.filter(p=>p.l-->0);parts.forEach(p=>{p.y+=p.vy;p.x+=Math.sin((p.l+p.y)/5)*.25;ctx.globalAlpha=Math.min(1,p.l/30);ctx.fillStyle=p.c;ctx.fillRect(p.x|0,p.y|0,2,2)});ctx.globalAlpha=1;
  if(tech.tx!==null){const dx=tech.tx-tech.x,dy=tech.ty-tech.y,d=Math.hypot(dx,dy);if(d<1.5){tech.tx=null}else{tech.x+=dx/d*1.6;tech.y+=dy/d*1.6}}
  else if(frame%240===0&&Math.random()<.5){tech.tx=Math.max(T,Math.min((GW-1)*T,tech.x+rnd(-3,3)*T));tech.ty=Math.max(T,Math.min((GH-1)*T,tech.y+rnd(-2,2)*T))}
  drawAdv(ctx);if(S.staff&&S.staff.length)drawStaff(ctx);else techSpr(ctx,tech.x,tech.y);
  if(sel){ctx.strokeStyle='#ffc24b';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.lineDashOffset=-(frame>>2);ctx.strokeRect(sel.x*T+.5,sel.y*T+.5,T-1,T-1);ctx.setLineDash([])}
  if(hover&&tool){
    const {x,y}=hover,c=cell(x,y),badT=tool==='sell'?(!c||c.t==='fibre'||c.t==='core'):(!!c||S.money<B[tool].c||!leased(x));
    const rr=B[tool].r;if(rr&&!badT){ctx.fillStyle=tool==='fire'?'rgba(255,77,94,.12)':'rgba(79,179,255,.16)';ctx.fillRect((x-rr)*T,(y-rr)*T,(rr*2+1)*T,(rr*2+1)*T)}
    ctx.globalAlpha=.65;if(tool!=='sell')spr(ctx,tool,x*T,y*T,frame,{dir:rot,n:0});ctx.globalAlpha=1;
    if(tool==='rack'&&!badT){chev(x+DX[rot],y+DY[rot],(rot+2)%4,'#4fb3ff');chev(x-DX[rot],y-DY[rot],(rot+2)%4,'#ff6a3d')}
    ctx.strokeStyle=badT?'#ff4d5e':'#45e08a';ctx.strokeRect(x*T+.5,y*T+.5,T-1,T-1);
  }
  if(S.outage&&(frame>>3)%2){ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(0,0,cv.width,cv.height)}
}
function chev(x,y,dir,c){if(x<0||y<0||x>=GW||y>=GH)return;ctx.save();ctx.translate(x*T+12,y*T+12);ctx.rotate(dir*Math.PI/2);ctx.fillStyle=c;ctx.globalAlpha=.85;
  const o=((frame>>2)%8)-4;for(let i=0;i<5;i++){ctx.fillRect(-i,o+i-2,1,2);ctx.fillRect(i,o+i-2,1,2)}ctx.restore();ctx.globalAlpha=1}

/* ================= sound ================= */
function beep(k){if(!sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const seq={ok:[[660,.06],[880,.09]],live:[[523,.07],[659,.07],[784,.12]],bad:[[180,.18]],info:[[740,.05]],click:[[1200,.02]]}[k]||[[600,.05]];
  let t=ac.currentTime;seq.forEach(([f,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.type=k==='bad'?'sawtooth':'square';o.frequency.value=f;g.gain.setValueAtTime(.04,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);t+=d})}catch(e){}}

/* ================= UI ================= */
function tierName(){return S.rep<25?'Tier I':S.rep<50?'Tier II':S.rep<75?'Tier III':'Tier IV'}
function renderTop(){
  const f=fac(),bw=bwUsed(),A=S.mode==='academy';
  const pc=f.pue===0?'':f.pue<=1.5?'var(--ok)':f.pue<=1.8?'var(--warn)':'var(--hot)';
  const items=A?[[`Lesson ${S.lesson+1}`,LESSONS[S.lesson].t]]:[['Day '+S.day,S.wave?'Heatwave!':S.outage?'POWER OUT':'Clear skies'],[S.mode==='sandbox'?'Sandbox':fm(S.money),S.mode==='sandbox'?'unlimited money':(S.delta>=0?'+':'')+fm(S.delta)+'/day'],[`${tierName()} · ${Math.round(S.rep)}`,'Reputation']];
  items.push([`${f.total.toFixed(1)}/${f.cap} kW`,`Power${f.ups?' · UPS '+f.ups:''}${f.gen?' · Gen '+f.gen:''}`],[f.pue?f.pue.toFixed(2):'–',`${wk('pue','PUE')}`],[`${(bw/1000).toFixed(1)}/${ISP[S.isp].mbps/1000} Gb`,'Bandwidth'],[secScore(),'Security']);
  if(!A&&S.opt.energy)items.push([`×${S.ePrice.toFixed(2)}`,'Energy price']);if(!A&&S.staff.length)items.push([S.staff.length,`Staff${S.jobs.length?' · '+S.jobs.length+' jobs':''}`]);if(!A&&S.res)items.push([`${S.res.left}d`,'R&D: '+RES[S.res.id].n]);
  $('#bRnd').hidden=A||!S.opt.research;$('#bStats').hidden=A;
  $('#stats').innerHTML=items.map(([b,s],i)=>`<div class="st"><b style="${(!A&&i===1&&S.money<0)||(f.total>f.cap*.9&&b.includes('kW'))?'color:var(--bad)':s.includes('PUE')?'color:'+pc:''}">${b}</b><span>${s}</span></div>`).join('');
}
function renderTools(){
  const t=$('#tools');let h='',cat='';
  TOOLS.forEach((k,i)=>{if(B[k].cat!==cat){cat=B[k].cat;h+=`<h3>${cat}</h3>`}
    const lock=B[k].req&&!S.tech[B[k].req],key=k==='sell'?'Del':i<9?i+1:i===9?0:'';
    h+=`<button class="tool${tool===k?' on':''}${lock?' lock':''}" data-t="${k}" title="${esc(B[k].d)}" ${lock||(k!=='sell'&&S.money<B[k].c)?'disabled':''}><canvas width="24" height="24" data-ic="${k}"></canvas><div><b>${B[k].n}</b><span>${lock?'Needs R&D':k==='sell'?'50% back':fm(B[k].c)}${key!==''?' · '+key:''}</span></div></button>`;
    if(k==='rack')h+=`<button class="tool rot" data-rot="1" title="R: rotate the next rack"><span class="arw" style="transform:rotate(${rot*90}deg)">▼</span><div><b>Rotate: front faces ${DIRN[rot]}</b><span>R key</span></div></button>`});
  t.innerHTML=h;t.querySelectorAll('canvas[data-ic]').forEach(c=>spr(c.getContext('2d'),c.dataset.ic,0,0,0,{dir:rot,n:3}));
}
const chipsOf=c=>{const q=[`<span class="chip">${wk('vlan','VLAN')} ${c.vlan}</span>`,`<span class="chip">${c.mbps>=1000?c.mbps/1000+' Gbps':c.mbps+' Mbps'}</span>`];
  if(c.sec)q.push(`<span class="chip w">Security ≥ ${c.sec}</span>`);if(c.ups)q.push(`<span class="chip w">${wk('ups','UPS')}</span>`);if(c.dual)q.push(`<span class="chip w">${wk('ab','A+B power')}</span>`);if(c.lag)q.push(`<span class="chip w">${wk('lag','LAG uplink')}</span>`);return q.join('')};
function kit(d){const n={};d.forEach(k=>n[k]=(n[k]||0)+1);return Object.entries(n).map(([k,v])=>`${v}× ${DEV[k].n}`).join(', ')}
const autoOK=()=>S.mode==='sandbox'||(S.mode==='career'&&(S.stats.lived>=5||S.tech.ansible));
function cCard(c){
  const col=COL[c.ti%COL.length];
  if(c.st==='offer')return`<div class="card"><div class="hd"><span class="nm"><i class="dot" style="background:${col}"></i>${esc(c.cust)}</span><span class="money">${fm(c.rent)}/day</span></div>
    <div class="sub">${kit(c.d)} · ${c.term} day term</div><div class="chips">${chipsOf(c)}</div><div class="sub">${wk('cidr',netTxt(c))}</div>
    <div class="sub">${c.ded?`<b style="color:var(--warn)">${wk('dedicated','Dedicated')}:</b> you buy the hardware (${fm(c.setup)})`:`${wk('colo','Colocation')}: customer brings kit`} · go live within ${c.dl} days${c.exp<50?` · expires in ${c.exp}d`:''}</div>
    <div class="row"><button class="btn pri" data-act="acc" data-id="${c.id}" ${c.ded&&S.money<c.setup?'disabled':''}>Accept</button><button class="btn" data-act="dec" data-id="${c.id}">Decline</button></div></div>`;
  const is=issues(c),r=S.racks[c.rack];
  const tg=c.st==='live'?'<span class="tag live">LIVE</span>':c.st==='down'?`<span class="tag down">DOWN ${c.down}d</span>`:S.mode==='academy'?(is.length?'<span class="tag pend">TO DO</span>':'<span class="tag live">PASSING</span>'):`<span class="tag pend">GO LIVE ≤ ${Math.max(0,c.dl)}d</span>`;
  return`<div class="card"><div class="hd"><span class="nm"><i class="dot" style="background:${col}"></i>${esc(c.cust)}</span>${tg}</div>
    <div class="sub">${kit(c.d)}${S.mode!=='academy'?` · ${fm(c.rent)}/day${c.st!=='pending'?` · ${c.left}d left`:''}`:''}</div><div class="chips">${chipsOf(c)}</div>
    <div class="sub">${wk('cidr',netTxt(c))}${c.ips.length?` · servers ${c.ips[0]}${c.ips.length>1?'–'+c.ips[c.ips.length-1].split('.').pop():''}`:''}</div>
    <div class="sub">${r?`RACK-${r.n} · ${fmtPorts(c.ports)} · uplink ${uplinkName(r)} · core port1.0.${r.n}`:(S.jobs.some(j=>j.type==='install'&&j.cid===c.id)?'Install job queued for your technicians.':'Not racked yet. Select a rack and install.')}</div>
    ${S.mode==='academy'&&LESSONS[S.lesson].nonet?'<p class="sub">Network setup isn’t part of this lesson.</p>':is.length?`<ul class="chk">${is.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<ul class="chk good"><li>All checks passing</li></ul>'}
    <div class="row">${r?`<button class="btn sm" data-act="go" data-id="${c.rack}">Rack</button><button class="btn sm" data-act="con" data-id="${c.rack}">Console</button><button class="btn sm" data-act="con" data-id="core">Core</button><button class="btn sm" data-act="trace" data-id="${c.id}">Packet trace</button>`:''}
    ${r&&c.st==='pending'&&autoOK()&&is.length?`<button class="btn sm pri" data-act="auto" data-id="${c.id}">Auto-provision${S.mode==='career'&&!S.tech.ansible?' £300':''}</button>`:''}</div></div>`;
}
let lastPanel='';
function renderPanel(force){
  let h='';const A=S.mode==='academy';
  if(tab==='cust'){
    if(!A)h+=`<h2>Enquiries</h2>`+(S.offers.length?S.offers.map(cCard).join(''):'<div class="empty">No enquiries right now. More arrive as your reputation grows.</div>');
    h+=`<h2>Customers</h2>`+(S.contracts.length?S.contracts.map(cCard).join(''):'<div class="empty">No customers yet.</div>');
    if(!A&&!autoOK())h+=`<p class="sub">Provision 5 customers by hand to unlock ${wk('iac','automation')}.</p>`;
  }else if(tab==='ins')h=inspector();
  else if(tab==='net')h=netView();
  else if(tab==='staff')h=staffView();
  else if(tab==='tix'){
    h+=`<h2>Trouble tickets</h2>`+(S.tickets.length?S.tickets.map(t=>{const c=S.contracts.find(k=>k.id===t.cid);if(!c)return'';const r=S.racks[c.rack];
      return`<div class="card tix"><div class="hd"><span class="nm"><i class="dot" style="background:${COL[c.ti%COL.length]}"></i>${esc(c.cust)}</span><span class="tag down">OPEN ${t.age}d</span></div>
      <p class="quote">“${esc(t.text)}”</p><div class="sub">${r?`RACK-${r.n} · ${esc(r.sw.run.host)} · VLAN ${c.vlan} · ${fmtPorts(c.ports)}`:''}</div>
      ${t.showHint?`<p class="sub hintx">${esc(t.hint)}</p>`:''}
      <div class="row"><button class="btn sm" data-act="con" data-id="${c.rack}">Rack console</button><button class="btn sm" data-act="con" data-id="core">Core</button>${t.showHint?'':`<button class="btn sm" data-act="thint" data-id="${t.id}">Hint</button>`}<button class="btn sm" data-act="trace" data-id="${c.id}">Packet trace</button></div></div>`}).join(''):'<div class="empty">No open tickets. Enjoy the quiet.</div>');
    h+=`<p class="sub">${wk('ticket','How to work a ticket')} · Tickets close themselves when the customer passes every check again.${A?'':' Fix within 2 days for a bonus.'}</p>`;
  }else h=A?lessonView():goalView();
  const p=$('#panel');if(!force&&h===lastPanel)return;lastPanel=h;const st=p.scrollTop;p.innerHTML=h;p.scrollTop=st;
  document.querySelectorAll('#tabs button').forEach(b=>{b.classList.toggle('on',b.dataset.tab===tab);if(b.dataset.tab==='tix')b.innerHTML=`Tickets${S.tickets.length?` <i class="badge">${S.tickets.length}</i>`:''}`;if(b.dataset.tab==='goal')b.textContent=A?'Lesson':'Goals'});
}
function inspector(){
  const c=sel&&cell(sel.x,sel.y);
  if(sel&&!leased(sel.x)){const L=nextLease();return`<h2>Leased to someone else</h2><p class="sub">This part of the building isn’t yours yet. Take the next section to grow the hall (columns ${S.lease+1}–${L.to}).</p><div class="row"><button class="btn pri" data-act="lease" ${S.money<L.c?'disabled':''}>Lease the next section: ${fm(L.c)}</button></div>`}
  if(!c)return'<div class="empty">Click something on the floor to inspect it.<br><br>Racks show their elevation, airflow, upgrades and a console button.</div>';
  if(c.t==='rack'){
    const r=S.racks[c.id],cool=(coolAlloc()[r.id]||0)*air(r).f,hh=rackHeat(r),a=air(r);
    const tc=r.temp>45?'var(--bad)':r.temp>27?'var(--warn)':'var(--ok)';
    let h=`<div class="hd2"><h2>RACK-${r.n}</h2><span class="tag off">${esc(r.sw.run.host)}</span></div>
    <div class="kv"><span>${wk('inlet','Inlet temp')}</span><b style="color:${tc}">${r.temp.toFixed(1)}°C</b><span>Heat / cooling</span><b>${hh.toFixed(1)} / ${cool.toFixed(1)} kW</b>
    <span>${wk('aisle','Airflow')}</span><b style="color:${a.recirc||a.blocked?'var(--hot)':a.contained?'var(--ok)':'inherit'}">${airTxt(r)}</b><span>Front faces</span><b>${DIRN[r.dir]}</b>
    <span>Space</span><b>${usedU(r)}/41 U</b><span>Switch ports</span><b>${r.devs.length}/22 used</b><span>Config</span><b style="color:${dirty(r.sw)?'var(--warn)':'var(--ok)'}">${dirty(r.sw)?'Unsaved changes':'Saved'}</b>
    ${r.loop?`<span>Patch audit</span><b style="color:var(--bad)">Rogue cable port1.0.${r.loop.a} ⇄ port1.0.${r.loop.b} <button class="btn xs" data-act="unplug">Remove</button></b>`:''}<span>Uplink</span><b style="color:${uplinkUp(r)?'inherit':'var(--bad)'}">${uplinkName(r)}${lagActive(r)?' (LAG)':''}${r.optic===false?' · optic FAILED':''}</b><span>Fire cover</span><b>${fireCovers(r)?'Yes':'None'}</b></div>
    <div class="bar"><i style="width:${Math.min(100,Math.max(3,(r.temp-15)/35*100))}%;background:${tc}"></i></div>
    <div class="row"><button class="btn pri" data-act="con" data-id="${r.id}">Console</button><button class="btn" data-act="rot" data-d="-1" title="Rotate anticlockwise">⟲</button><button class="btn" data-act="rot" data-d="1" title="Rotate clockwise">⟳</button>${r.devs.length?'':'<button class="btn dng" data-act="demo">Demolish</button>'}</div>
    <h3>Upgrades</h3><div class="row">
      <button class="btn sm" data-act="upg" data-k="blank" ${r.blank||S.money<UPG.blank.c?'disabled':''}>${r.blank?'✓ ':''}Blanking panels ${r.blank?'':fm(UPG.blank.c)}</button>
      <button class="btn sm" data-act="upg" data-k="dual" ${r.dual||count('power')<2||S.money<UPG.dual.c?'disabled':''} title="${count('power')<2?'Needs 2 power feeds':''}">${r.dual?'✓ ':''}A+B PDUs ${r.dual?'':fm(UPG.dual.c)}</button>
      ${r.optic===false?`<button class="btn sm pri" data-act="upg" data-k="optic">Replace optic ${fm(UPG.optic.c)}</button>`:''}</div><p class="sub">Why? ${wk('blank','Blanking panels')} · ${wk('ab','A+B power')}${count('power')<2?' (needs 2 power feeds)':''} · ${wk('optic','Optics')}</p>`;
    const pend=S.contracts.filter(k=>k.st==='pending'&&!k.rack);
    if(pend.length)h+=`<h3>Install kit</h3>`+pend.map(k=>`<div class="card"><div class="hd"><span class="nm"><i class="dot" style="background:${COL[k.ti%COL.length]}"></i>${esc(k.cust)}</span><button class="btn sm pri" data-act="ins" data-id="${k.id}" data-r="${r.id}" ${plan(k,r)?'':'disabled'}>Install here</button></div><div class="sub">${kit(k.d)}</div></div>`).join('');
    const map=Array(42).fill(null);r.devs.forEach(d=>{for(let i=0;i<DEV[d.k].u;i++)map[d.u+i]=d});
    let el='';for(let u=42;u>=1;u--){const d=u===42?{sw:1}:map[u];const k=d&&!d.sw?S.contracts.find(z=>z.id===d.c):null;const col=d?(d.sw?'#4fb3ff':COL[(k||{ti:10}).ti%COL.length]):null;
      const top=d&&!d.sw&&u===d.u+DEV[d.k].u-1;
      el+=`<div class="u">${u%5===0||u===42||u===1?u:''}</div><button class="s${d?' f':''}${elSel&&d&&!d.sw&&elSel===d.n?' sl':''}" style="${col?`background:${col}`:''}" ${d&&!d.sw?`data-act="dev" data-n="${esc(d.n)}"`:''} aria-label="U${u}">${top&&DEV[d.k].u>=2?esc(d.n):''}</button>`}
    h+=`<h3>Elevation ${wk('u','(U)')}</h3><div class="elev">${el}</div>`;
    const dv=elSel&&r.devs.find(d=>d.n===elSel);
    if(dv){const k=S.contracts.find(z=>z.id===dv.c),q=r.sw.run.ports[dv.p];h+=`<div class="card"><b>${esc(dv.n)}</b><div class="kv"><span>Type</span><b>${DEV[dv.k].n}</b><span>Position</span><b>U${dv.u}${DEV[dv.k].u>1?'–U'+(dv.u+DEV[dv.k].u-1):''}</b><span>Power</span><b>${DEV[dv.k].kw} kW (${Math.round(DEV[dv.k].kw*3412)} BTU/h)</b><span>Switch port</span><b>port1.0.${dv.p} · ${q.s?'admin-down':q.m+' VLAN '+(q.m==='access'?q.v:'trunk')}</b><span>IP address</span><b>${dv.ip}/${k?k.net.len:''}</b><span>Gateway</span><b>${k?gwOf(k):''}</b><span>MAC</span><b>${macOf(dv.n)}</b><span>Customer</span><b>${k?esc(k.cust):''}</b></div></div>`}
    return h;
  }
  if(c.t==='core'){const cf=S.core.sw.run;return`<div class="hd2"><h2>Core switch</h2><span class="tag off">${esc(cf.host)}</span></div><p class="sub">A ${wk('core','Layer 3 core')}. Port 1.0.N goes down to RACK-N (pre-bundled to both rack uplinks). Port 1.0.24 goes up to your carrier. It is every customer’s ${wk('gw','default gateway')} through ${wk('svi','SVIs')}.</p>
    <div class="kv"><span>VLANs</span><b>${Object.keys(cf.vlans).length-1}</b><span>Gateways (SVIs)</span><b>${Object.values(cf.svi).filter(s=>s.ip).length}</b><span>Config</span><b style="color:${dirty(S.core.sw)?'var(--warn)':'var(--ok)'}">${dirty(S.core.sw)?'Unsaved changes':'Saved'}</b></div>
    <div class="row"><button class="btn pri" data-act="con" data-id="core">Open console</button></div>`}
  if(c.t==='fibre'){const nx0=ISP[S.isp+1],nx=nx0&&(!nx0.req||S.tech[nx0.req])?nx0:null;return`<h2>Fibre entry</h2><p class="sub">Your carrier’s handoff. It lands on core port1.0.24.</p><div class="kv"><span>Plan</span><b>${ISP[S.isp].n}</b><span>Cost</span><b>${fm(ISP[S.isp].day)}/day</b><span>In use</span><b>${bwUsed()} Mbps</b></div>
    ${nx?`<button class="btn pri" data-act="isp" ${S.money<nx.up?'disabled':''}>Upgrade to ${nx.n}: ${fm(nx.up)}</button><span class="sub">then ${fm(nx.day)}/day</span>`:`<span class="sub">${nx0?'Research 100G optics to unlock the next plan.':'Top plan reached.'}</span>`}`}
  const b=B[c.t];let ex='';const f=fac();
  if(c.t==='cool'){const n=racks().filter(r=>Math.max(Math.abs(sel.x-r.x),Math.abs(sel.y-r.y))<=2);ex=`<div class="kv"><span>Racks served</span><b>${n.map(r=>'RACK-'+r.n).join(', ')||'none'}</b><span>Capacity</span><b>${S.wave?(B.cool.cap*.7).toFixed(1)+' kW (heatwave)':B.cool.cap+' kW'}</b></div>`}
  const ii=sel.y*GW+sel.x;if(['cool','inrow','ups','gen'].includes(c.t)&&S.opt.failures)ex+=`<div class="kv"><span>${wk('wear','Wear')}</span><b style="color:${S.broken[ii]?'var(--bad)':(S.wear[ii]||0)>50?'var(--warn)':'inherit'}">${S.broken[ii]?'FAILED':Math.round(S.wear[ii]||0)+'%'}</b></div><div class="row"><button class="btn sm${S.broken[ii]?' pri':''}" data-act="maint">${S.broken[ii]?(jobsOn()?'Queue repair':'Call contractor £600'):(jobsOn()?'Queue service (£150 parts)':'Service now £150')}</button></div>`;
  if(c.t==='inrow')ex+=`<p class="sub">${wk('inrow','In-row cooling')}</p>`;
  if(c.t==='ups'||c.t==='gen'||c.t==='power')ex+=`<div class="kv"><span>Hall load</span><b>${f.total.toFixed(1)} kW</b><span>${c.t==='power'?'Supply':c.t==='ups'?'UPS cover':'Generator cover'}</span><b>${c.t==='power'?f.cap:c.t==='ups'?f.ups:f.gen} kW</b></div>`;
  return`<h2>${b.n}</h2><p class="sub">${esc(b.d)}</p>${ex}<div class="row"><button class="btn dng" data-act="demo">Demolish (+${fm(b.c/2)})</button></div>`;
}
function netView(){
  const core=S.core.sw.run;
  let h=`<h2>Network</h2><p class="sub">Internet → ${wk('core','core')} → ${wk('tor','top-of-rack switches')} → servers. Green links carry every customer VLAN they need.</p>
  <div class="nv"><div class="nd isp"><b>Internet</b><span>${ISP[S.isp].n} · ${bwUsed()}/${ISP[S.isp].mbps} Mbps</span></div><i class="ln ok"></i>
  <div class="nd core"><div class="hd"><b>${esc(core.host)}</b><button class="btn sm" data-act="con" data-id="core">Console</button></div><span>${Object.values(core.svi).filter(s=>s.ip).map(s=>s.ip+'/'+s.len).join(' · ')||'no gateways yet'}${dirty(S.core.sw)?' · <em class="w">unsaved</em>':''}</span></div>`;
  racks().forEach(r=>{const cs=S.contracts.filter(c=>c.rack===r.id);const bad=cs.filter(c=>{const p=path(c);return p.some(x=>!x.ok&&['down','up'].includes(x.id))}).length;const okL=uplinkUp(r)&&!bad;
    h+=`<i class="ln ${cs.length?(okL?'ok':'bad'):''}"></i><div class="nd rk"><div class="hd"><b>RACK-${r.n} · ${esc(r.sw.run.host)}</b><button class="btn sm" data-act="con" data-id="${r.id}">Console</button></div>
    <span>core port1.0.${r.n} ⇄ ${uplinkName(r)}${lagActive(r)?' (LAG)':''}${r.optic===false?' · <em class="b">optic failed</em>':''}${dirty(r.sw)?' · <em class="w">unsaved</em>':''}</span>
    ${cs.map(c=>{const p=path(c),f=p.find(x=>!x.ok);return`<div class="nc"><i class="dot" style="background:${COL[c.ti%COL.length]}"></i><span>${esc(c.tag)} · VLAN ${c.vlan} · ${fmtPorts(c.ports)}</span><em class="${f?'b':'g'}">${f?f.name:'OK'}</em><button class="btn xs" data-act="trace" data-id="${c.id}">Trace</button></div>`}).join('')||'<div class="sub">No customer kit</div>'}</div>`});
  return h+'</div>';
}
function goalView(){
  let h=`<h2>${S.mode==='sandbox'?'Sandbox':'Road to Tier IV'}</h2>`+GOALS.map(g=>{const d=g[2]();return`<div class="goal${d?' done':''}"><i>${d?'✓':'○'}</i><div><b>${g[0]}</b><div class="sub">${g[1]}</div></div></div>`}).join('');
  h+=`<div class="kv"><span>Total rent</span><b>${fm(S.stats.rev)}</b><span>Breach-free streak</span><b>${S.stats.streak} days (best ${S.stats.best})</b><span>Customers live</span><b>${liveN()}</b><span>Tickets resolved</span><b>${S.stats.tix}</b></div>`;
  if(S.mode==='sandbox')h+=`<div class="row"><button class="btn" data-act="events">${S.events?'Random events: on':'Random events: off'}</button><button class="btn" data-act="sim" data-k="cut">Power cut</button><button class="btn" data-act="sim" data-k="grid">Grid outage</button><button class="btn" data-act="sim" data-k="feed">Feed maintenance</button><button class="btn" data-act="sim" data-k="fault">Inject fault</button></div>`;
  h+=`<h2>Event log</h2><div class="log">${S.log.slice(-16).reverse().map(l=>`<span>${esc(l)}</span>`).join('')||'<span>Quiet so far.</span>'}</div>`;
  return h;
}
function lessonView(){
  const L=LESSONS[S.lesson],st=goalStates();
  return`<div class="lesson"><span class="sub">Academy · Lesson ${S.lesson+1} of ${LESSONS.length}</span><h2>${L.t}</h2>${L.read}</div>
  ${L.acts?`<div class="row">${L.acts.map((a,i)=>`<button class="btn" data-act="lact" data-i="${i}">${a[0]}</button>`).join('')}</div>`:''}
  <h3>Objectives</h3>${L.goals.map((g,i)=>`<div class="goal${st[i]?' done':''}"><i>${st[i]?'✓':'○'}</i><div><b>${g[0]}</b></div></div>`).join('')}
  <div class="row"><button class="btn pri" data-act="quiz" ${st.every(Boolean)?'':'disabled'}>Take the quiz</button><button class="btn" data-act="lreset">Restart lesson</button><button class="btn" data-act="acad">All lessons</button></div>`;
}
function hint(){
  let t;const rs=racks();
  if(S.mode==='academy'){const L=LESSONS[S.lesson],st=goalStates(),i=st.indexOf(false);t=i<0?'All objectives done. <b>Take the quiz</b> in the Lesson tab.':`<b>Next:</b> ${L.goals[i][0]}.`}
  else{const off=S.offers.find(o=>o.tut);
    if(off&&!S.contracts.length)t=`Welcome! Accept <b>Halfpenny Hosting</b> in the Customers tab. New here? The <b>Academy</b> (Menu) teaches everything step by step.`;
    else if(jobsOn()&&S.jobs.some(j=>!S.staff.some(w=>JOBS[j.type].r.includes(w.role))))t=`A job is waiting with nobody to do it. Hire someone in the <b>Staff</b> tab.`;
    else if(!rs.length)t=`Pick <b>Rack + switch</b> (key 1). Press <b>R</b> to choose which way its front faces, then click the floor.`;
    else if(rs.some(r=>!coolers(r)))t=`A rack has no cooling. Place a <b>CRAC unit</b> within 2 tiles (key 2). Keep its front (LED side) clear: that’s the air intake.`;
    else{const p=S.contracts.find(c=>c.st==='pending'&&!c.rack);
      if(p)t=`Click a rack, then <b>Install here</b> for ${esc(p.cust)}.`;
      else{const q=S.contracts.find(c=>c.st==='pending');
        if(q){const iq=issues(q);t=iq.length?`<b>${esc(q.cust)}:</b> ${esc(iq[0])}. Open the console from the customer card. Press <b>Manual</b> for a worked example.`:`<b>${esc(q.cust)}</b> passes every check and goes live at the end of the day.`}
        else{const d=rs.find(r=>dirty(r.sw));
          if(d||dirty(S.core.sw))t=`${d?'RACK-'+d.n:'The core'} has unsaved config (amber LED). Type <b>write memory</b> or a power cut will wipe it.`;
          else if(S.tickets.length)t=`You have an open <b>trouble ticket</b>. Diagnose it with show commands.`;
          else if(rs.some(r=>air(r).recirc))t=`A rack is breathing another rack’s exhaust. Press <b>H</b> for the airflow view and rotate it.`;
          else if(fac().total>fac().cap*.85)t=`You're near your power limit. Add a <b>Power feed</b> before the breaker trips.`;
          else if(!count('fire'))t=`No fire suppression yet. A hot rack could burn down with your customers’ kit in it.`;
          else if(!count('ups'))t=`Bigger customers want a <b>UPS</b>, and it saves you when the grid blips.`;
          else t=`Grow the hall. Watch power, PUE and bandwidth in the top bar. <b>H</b> shows airflow.`}}}}
  $('#hint').innerHTML=t;
}
function render(){renderTop();renderTools();renderPanel();hint()}
function toast(m,k='info'){const d=document.createElement('div');d.className='toast '+k;d.textContent=m;const ts=$('#toasts');ts.prepend(d);while(ts.children.length>3)ts.lastChild.remove();setTimeout(()=>d.remove(),6000)}
function log(m){S.log.push(`Day ${S.day}: ${m}`);if(S.log.length>60)S.log.shift()}
function save(){if(S.mode==='academy')return;try{localStorage.setItem(SAVE,JSON.stringify(S))}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE));if(s&&(s.v===2||s.v===3)&&s.grid)return migrate(s)}catch(e){}return null}
function prog(){try{return JSON.parse(localStorage.getItem(PROG))||{}}catch(e){return{}}}
function setProg(i,sc){try{const p=prog();p[i]=Math.max(p[i]||0,sc);localStorage.setItem(PROG,JSON.stringify(p))}catch(e){}}
function walkTo(x,y){if(S.staff&&S.staff.length)return;tech.tx=x*T+12;tech.ty=y*T+22}

/* ================= academy ================= */
const H={
  base(m){baseState('academy');S.money=m;put(0,1,'power');S.events=false},
  put:(x,y,t)=>put(x,y,t),rack:(x,y,d)=>put(x,y,'rack',d),sign:o=>signCustom(o),rackIn:(c,r)=>install(c.id,r.id,true),
  cfg:(id,lines)=>runScript(id,lines),select:r=>{sel={x:r.x,y:r.y}},racks,coolers,C:i=>S.contracts[i],R:i=>racks()[i],
  flag:k=>!!S.flags[k],setFlag:k=>{S.flags[k]=true},air,fac,port:(r,p)=>r.sw.run.ports[p],iss:i=>S.contracts[i]?issues(S.contracts[i]):['missing'],
  up:r=>uplinkObj(r),core:()=>S.core.sw,dirty,svi:(v,ip,len)=>{const s=S.core.sw.run.svi[v];return!!s&&s.ip===ip&&s.len===len&&!s.s},lag:lagActive,carries,
  cut,gridOutage,feedMaint,count,fault
};
function goalStates(){const L=LESSONS[S.lesson];return L.goals.map(g=>{try{return!!g[1](H)}catch(e){return false}})}
let quizShown=false;
function startLesson(i){$('#toasts').innerHTML='';LESSONS[i].setup(H);S.lesson=i;for(let k=0;k<12;k++)thermalStep(.5);tab='goal';quizShown=false;speed=0;setSpeedUI();closeModal();closeTerm();render();renderPanel(true);toast(`Lesson ${i+1}: ${LESSONS[i].t}`,'info')}
function lessonTick(){thermalStep(.35);resolveTickets();renderTop();renderPanel();hint();const st=goalStates();if(st.every(Boolean)&&!quizShown){quizShown=true;beep('live');setTimeout(()=>openQuiz(S.lesson),700)}}

/* ================= modals ================= */
function modal(h,cls=''){$('#mbox').className='mbox '+cls;$('#mbox').innerHTML=h;$('#modal').hidden=false;const f=$('#mbox').querySelector('input,button');if(f)f.focus({preventScroll:true})}
function closeModal(){$('#modal').hidden=true}
const modalOpen=()=>!$('#modal').hidden;
function titleScreen(){
  const sv=loadSave(),p=prog(),done=Object.keys(p).length;
  modal(`<div class="ttl"><div class="big"><span class="c">HOT</span><span class="h">AISLE</span></div><p class="tag2">Build a data centre. Configure it. Keep it alive.</p>
  <div class="menu">
   ${sv?`<button class="mi pri" data-m="cont"><b>Continue</b><span>${sv.mode==='sandbox'?'Sandbox':'Career'} · day ${sv.day}${sv.mode==='career'?' · '+fm(sv.money):''}</span></button>`:''}
   <button class="mi" data-m="career"><b>New career</b><span>Pick a difficulty and which systems you want: staff, R&D, expansion, energy market, failures, incidents. Reach Tier IV.</span></button>
   <button class="mi" data-m="acad"><b>Academy</b><span>${LESSONS.length} hands-on lessons with quizzes, from rack units to troubleshooting. ${done}/${LESSONS.length} done.</span></button>
   <button class="mi" data-m="sandbox"><b>Sandbox</b><span>Unlimited money, every customer, all research unlocked, events you trigger yourself.</span></button>
   <button class="mi" data-m="wiki"><b>Datapedia</b><span>${GLOSS.length} plain-English explanations of data centre and networking terms.</span></button>
  </div><p class="sub cr">© 2026 Rikki Keene</p></div>`,'title');
}
function acadMenu(){const p=prog();
  modal(`<h2>Academy</h2><p>Each lesson sets up a scenario, explains one idea, then checks you can do it. Finish the objectives to unlock a short quiz.</p>
  <div class="lessons">${LESSONS.map((L,i)=>`<button class="li" data-l="${i}"><i>${p[i]!==undefined?'✓':i+1}</i><div><b>${L.t}</b><span>${L.sum}${p[i]!==undefined?` · best quiz ${p[i]}/${L.quiz.length}`:''}</span></div></button>`).join('')}</div>
  <div class="row"><button class="btn" data-m="title">Back</button></div>`)}
function wikiModal(key){
  const cats=[...new Set(GLOSS.map(g=>g[2]))];
  modal(`<h2>Datapedia</h2><input id="wq" type="search" placeholder="Search terms (VLAN, PUE, subnet…)" aria-label="Search the Datapedia">
  <div class="row cats">${['All',...cats].map(c=>`<button class="btn sm${c==='All'?' on':''}" data-cat="${c}">${c}</button>`).join('')}</div><div id="wl" class="wl"></div><div class="row"><button class="btn" data-close>Close</button></div>`);
  let cat='All';const draw=()=>{const q=$('#wq').value.toLowerCase();$('#wl').innerHTML=GLOSS.filter(g=>(cat==='All'||g[2]===cat)&&(g[1]+g[3]).toLowerCase().includes(q)).map(g=>`<details ${g[0]===key?'open':''} id="w-${g[0]}"><summary><b>${g[1]}</b><span>${g[2]}</span></summary><p>${g[3]}</p></details>`).join('')||'<p class="sub">Nothing matches.</p>'};
  draw();$('#wq').oninput=draw;$('#mbox').querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{cat=b.dataset.cat;$('#mbox').querySelectorAll('[data-cat]').forEach(x=>x.classList.toggle('on',x===b));draw()});
  if(key)setTimeout(()=>{const e=document.getElementById('w-'+key);if(e)e.scrollIntoView({block:'center'})},50);
}
function toolsModal(){
  modal(`<h2>NetToolkit</h2><p class="sub">Quick calculators engineers keep open all day.</p>
  <h3>Subnet calculator</h3><input id="sc" value="10.60.1.64/26" aria-label="Address and prefix, for example 10.0.0.0/24"><div id="sco" class="kv big"></div>
  <h3>Heat and power</h3><div class="row"><label>IT load <input id="kw" type="number" value="5" min="0" step="0.1"> kW</label></div><div id="kwo" class="kv big"></div>
  <h3>Transfer time</h3><div class="row"><label>Size <input id="gb" type="number" value="500" min="0"> GB</label><label>Link <input id="mb" type="number" value="1000" min="1"> Mbps</label></div><div id="tto" class="kv big"></div>
  <div class="row"><button class="btn" data-close>Close</button></div>`);
  const up=()=>{const v=$('#sc').value.trim();let [ip,l]=v.split('/');l=l&&l.includes('.')?mask2len(l):+l;
    if(ip2n(ip)===null||!(l>=0&&l<=32)){$('#sco').innerHTML='<span>Format</span><b>Type an address like 10.60.1.64/26</b>'}
    else{const s=subnet(ip,l);$('#sco').innerHTML=`<span>Network</span><b>${n2ip(s.net)}/${l}</b><span>Mask</span><b>${s.mask}</b><span>Wildcard</span><b>${s.wild}</b><span>First usable</span><b>${l>=31?'–':n2ip(s.first)}</b><span>Last usable</span><b>${l>=31?'–':n2ip(s.last)}</b><span>Broadcast</span><b>${n2ip(s.bc)}</b><span>Usable hosts</span><b>${s.hosts.toLocaleString('en-GB')}</b>`}
    const kw=+$('#kw').value||0;$('#kwo').innerHTML=`<span>Heat</span><b>${Math.round(kw*3412).toLocaleString('en-GB')} BTU/h</b><span>Current at 230 V</span><b>${(kw*1000/230).toFixed(1)} A single-phase</b><span>Yearly energy</span><b>${Math.round(kw*8760).toLocaleString('en-GB')} kWh</b>`;
    const gb=+$('#gb').value||0,mb=+$('#mb').value||1,sec=gb*8000/mb;$('#tto').innerHTML=`<span>At line rate</span><b>${sec<60?sec.toFixed(1)+' s':sec<3600?(sec/60).toFixed(1)+' min':(sec/3600).toFixed(1)+' h'}</b><span>Rule of thumb</span><b>real-world is ~80–90% of line rate</b>`};
  ['sc','kw','gb','mb'].forEach(i=>$('#'+i).oninput=up);up();
}
let QZ=null;
function openQuiz(i){const L=LESSONS[i];QZ={i,q:0,score:0,order:L.quiz.map(q=>{const o=q[1].map((t,j)=>({t,ok:j===q[2]}));for(let k=o.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[o[k],o[j]]=[o[j],o[k]]}return o})};quizStep()}
function quizStep(ans){
  const L=LESSONS[QZ.i];
  if(QZ.q>=L.quiz.length){setProg(QZ.i,QZ.score);const nx=QZ.i+1<LESSONS.length;
    modal(`<h2>${QZ.score===L.quiz.length?'Perfect!':'Lesson complete'}</h2><p class="score">${QZ.score} / ${L.quiz.length}</p><p>${L.t} is done. ${QZ.score<L.quiz.length?'Have another read of the Datapedia for the ones you missed.':''}</p>
    <div class="row">${nx?`<button class="btn pri" data-l="${QZ.i+1}">Next: ${LESSONS[QZ.i+1].t}</button>`:''}<button class="btn" data-m="acad">All lessons</button><button class="btn" data-close>Keep exploring</button></div>`);return}
  const q=L.quiz[QZ.q],opts=QZ.order[QZ.q];
  modal(`<span class="sub">Quiz · ${L.t} · ${QZ.q+1}/${L.quiz.length}</span><h2 class="qq">${q[0]}</h2><div class="qopts">${opts.map((o,j)=>`<button class="qo${ans!==undefined?(o.ok?' right':j===ans?' wrong':''):''}" data-qa="${j}" ${ans!==undefined?'disabled':''}>${o.t}</button>`).join('')}</div>
  ${ans!==undefined?`<p class="why"><b>${opts[ans].ok?'Correct.':'Not quite.'}</b> ${q[3]}</p><div class="row"><button class="btn pri" data-qn="1">Next</button></div>`:''}`);
}
function traceModal(cid){
  const c=S.contracts.find(k=>k.id===cid);if(!c)return;const P=path(c);const fail=P.findIndex(h=>!h.ok);const reach=fail<0?P.length:fail;
  if(reach>=P.length)S.flags.trace3=true;
  const icons={isp:'☁',svi:'⇄',down:'↓',up:'▣',acc:'⊡',srv:'▤',kit:'?'};
  modal(`<h2>Packet trace: ${esc(c.cust)}</h2><p class="sub">Follow one packet from the internet to ${c.ips[0]||'the server'} and see where it stops. VLAN ${c.vlan} · gateway ${gwOf(c)}/${c.net.len}</p>
  <div class="trc"><div class="hops">${P.map((h,i)=>`<div class="hop" data-i="${i}"><i>${icons[h.id]}</i><span>${h.name}</span></div>`).join('')}<b class="pkt" id="pkt"></b></div></div>
  <ol class="tl" id="tl"></ol><div class="row"><button class="btn" data-close>Close</button>${S.racks[c.rack]?`<button class="btn" data-act2="con" data-id="${c.rack}">Rack console</button><button class="btn" data-act2="con" data-id="core">Core console</button>`:''}</div>`,'wide');
  let i=0;const step=()=>{if($('#modal').hidden||!$('#tl'))return;const h=P[i];const el=$('#mbox').querySelector(`.hop[data-i="${i}"]`);if(!el)return;
    const pk=$('#pkt');pk.style.left=(el.offsetLeft+el.offsetWidth/2-7)+'px';
    el.classList.add(h.ok?'ok':'bad');$('#tl').insertAdjacentHTML('beforeend',`<li class="${h.ok?'ok':'bad'}"><b>${h.name}</b> ${esc(h.ok?h.say:h.why)}</li>`);beep(h.ok?'click':'bad');
    if(h.ok&&++i<P.length)setTimeout(step,650);else if(h.ok)$('#tl').insertAdjacentHTML('beforeend','<li class="ok"><b>Success.</b> The customer’s service works end to end.</li>')};
  setTimeout(step,300);
}
function scriptModal(sc){
  const txt=`! ${sc.r.sw.run.host}\n${sc.rack.join('\n')}\n\n! ${S.core.sw.run.host}\n${sc.core.join('\n')}`;
  modal(`<h2>Auto-provisioned</h2><p>This is the script your automation pushed. It is exactly what you would type by hand. Reading it is a good way to learn.</p><pre>${esc(txt)}</pre><div class="row"><button class="btn" data-copy>Copy</button><button class="btn pri" data-close>Done</button></div>`);
  $('#mbox').querySelector('[data-copy]').onclick=e=>{navigator.clipboard.writeText(txt).then(()=>e.target.textContent='Copied',()=>e.target.textContent='Copy blocked')};
}
const MAN=`! on the rack switch (rack-1)
enable
configure terminal
vlan database
vlan 10 name HALF
exit
interface port1.0.1-1.0.2
switchport mode access
switchport access vlan 10
exit
interface port1.0.24
switchport mode trunk
switchport trunk allowed vlan add 10
end
write memory

! on the core switch (core-sw-01)
enable
configure terminal
vlan database
vlan 10 name HALF
exit
interface vlan10
ip address 10.0.10.1/24
end
write memory`;
function manual(){
  modal(`<h2>Engineer’s manual</h2>
<p>You run a ${wk('colo','colocation')} hall. Each customer gets a ${wk('vlan','VLAN')} and an IP ${wk('cidr','subnet')}. To go live their path has to work end to end: server → ${wk('access','access port')} → rack ${wk('trunk','trunk')} uplink → core switch → ${wk('svi','gateway')} → internet.</p>
<h3>Worked example: Halfpenny Hosting, VLAN 10, ports 1–2, gateway 10.0.10.1/24</h3><pre>${MAN}</pre><div class="row"><button class="btn" data-copy>Copy</button></div>
<h3>Keeping it alive</h3><ul>
<li><b>Save config.</b> Power cuts reboot switches back to their ${wk('runcfg','startup-config')}. An amber LED means unsaved changes.</li>
<li><b>Airflow.</b> Racks breathe in at the front (LED side) and out the back. Put fronts face to face across a ${wk('aisle','cold aisle')}. Press H to see it. Bad airflow raises temperatures and ${wk('pue','PUE')}.</li>
<li><b>Power.</b> Over capacity trips the breaker. ${wk('ups','UPS')} rides through blips; a ${wk('gen','generator')} is needed for long outages. With two feeds, ${wk('ab','A+B PDUs')} survive feed maintenance.</li>
<li><b>Heat.</b> Over 45°C servers shut down. Over 52°C for 3 days the rack catches fire unless suppression is within 4 tiles.</li>
<li><b>Redundancy.</b> Optics fail. A ${wk('lag','LAG')} on ports 23–24 keeps a rack up.</li>
<li><b>Tickets.</b> Customers report symptoms, not causes. Diagnose with show commands; the packet trace shows the broken hop.</li></ul>
<h3>Staff and the rest</h3><ul><li><b>Staff:</b> technicians rack kit, fit upgrades and swap optics; network engineers work tickets (you can read exactly what they typed in the event log); facilities engineers service kit before it fails; security officers raise your security score. Jobs take time, so plan ahead.</li><li><b>R&D</b> unlocks in-row and liquid cooling, solar, Li-ion UPS, DDoS scrubbing, automation and 100G fibre.</li><li><b>Stats</b> shows your history and achievements. <b>Settings</b> has themes, sound and the optional systems.</li><li>Drag the console by its title bar, resize it from the corner, or maximise it.</li></ul>
<h3>Commands</h3><table>${[['show lldp neighbors','Which server is on which port'],['show vlan brief','VLANs and their members'],['show interface brief','Port status, mode and VLAN'],['show mac address-table','Which MACs were learned where'],['show ip interface brief','Gateways (SVIs) and their state'],['show ip route','Routing table'],['show static-channel-group','LAG members'],['ping 10.0.10.2','Test reachability from the core'],['do show …','Run show from config mode'],['interface sa1','Configure a LAG'],['interface vlan10','Configure a gateway'],['reload','Reboot (loses unsaved config!)']].map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
<h3>Keys</h3><p>1–9, 0 tools · Delete demolish · R rotate · right-click or Esc cancels · Space pause · H airflow view · \` console · in the console: Tab completes, ↑/↓ history, Ctrl+Z back to #</p>
<div class="row"><button class="btn pri" data-close>Back to the hall</button></div>`);
  $('#mbox').querySelector('[data-copy]').onclick=e=>{navigator.clipboard.writeText(MAN).then(()=>e.target.textContent='Copied',()=>e.target.textContent='Copy blocked')};
}
function showWin(){log('Tier IV certified!');modal(`<h2 style="color:var(--ok)">Tier IV certified!</h2><p>Every goal done on day ${S.day}. Keep growing the hall, or try running Kettle.ai and Quasar Exchange side by side without a single breach.</p><div class="row"><button class="btn pri" data-close>Keep building</button></div>`)}
function showOver(){modal(`<h2 style="color:var(--bad)">Into administration</h2><p>The bank pulled the plug at ${fm(S.money)}. Every great data centre starts with a failed one.</p><div class="row"><button class="btn pri" data-m="career">New career</button><button class="btn" data-m="title">Menu</button></div>`)}

/* ================= console ================= */
let sessions={},activeSess=null;const tout=$('#tout'),tinp=$('#tinp');
function openTerm(id){const d=devOf(id);if(!d)return;
  if(!sessions[id])sessions[id]={ss:newSess(),out:[`HotAisle ${d.kind==='core'?'HA-48XC core':'HA-24GT'} · AW+-style CLI`,'Type ? for help. Tab completes. Shortcuts like "conf t" and "sh vl br" work.',''],h:[],hi:0};
  activeSess=id;$('#term').hidden=false;renderTerm();tinp.focus();if(d.r)walkTo(d.r.x,d.r.y);else walkTo(S.core.x,S.core.y)}
function closeTerm(){$('#term').hidden=true;tinp.blur()}
function renderTerm(){
  const ids=Object.keys(sessions).filter(id=>devOf(id));
  $('#ttabs').innerHTML=ids.map(id=>{const d=devOf(id);return`<button class="tt${id===activeSess?' on':''}" data-s="${id}">${esc(d.sw.run.host)}${dirty(d.sw)?' •':''}<i data-x="${id}" aria-label="Close session">×</i></button>`}).join('')+`<button class="tt add" data-s="core" title="Open the core console">+ core</button>`;
  if(!activeSess||!devOf(activeSess)){activeSess=ids[0]||null;if(!activeSess){closeTerm();return}}
  const s=sessions[activeSess];tout.textContent=s.out.slice(-500).join('\n')+'\n';tout.scrollTop=tout.scrollHeight;$('#tpr').textContent=promptOf(devOf(activeSess),s.ss);
}
tinp.addEventListener('keydown',e=>{
  const s=sessions[activeSess];if(!s)return;const d=devOf(activeSess);
  if(e.key==='Enter'){const v=tinp.value;tinp.value='';if(v.trim()){s.h.push(v);s.hi=s.h.length}s.out.push(promptOf(d,s.ss)+v);const o=cli(d,s.ss,v);s.out.push(...o);
    if(o.close){closeTerm();delete sessions[activeSess];activeSess=null}else renderTerm();
    if(S.mode!=='academy'){resolveTickets()}render()}
  else if(e.key==='ArrowUp'){e.preventDefault();if(s.hi>0){s.hi--;tinp.value=s.h[s.hi]}}
  else if(e.key==='ArrowDown'){e.preventDefault();if(s.hi<s.h.length-1){s.hi++;tinp.value=s.h[s.hi]}else{s.hi=s.h.length;tinp.value=''}}
  else if(e.key==='Tab'){e.preventDefault();const p=tinp.value.split(' ');const last=p.pop().toLowerCase();if(!last)return;const m=WORDS.filter(w=>w.startsWith(last));
    if(m.length===1){p.push(m[0]);tinp.value=p.join(' ')+(m[0].endsWith('.')?'':' ')}else if(m.length>1){s.out.push(m.join('  '));renderTerm()}}
  else if(e.key==='Escape')closeTerm();
  else if(e.key==='z'&&e.ctrlKey){e.preventDefault();if(s.ss.mode!=='exec'&&s.ss.mode!=='priv'){s.ss.mode='priv';s.ss.ifs=null;s.out.push('^Z');renderTerm()}}
});
$('#ttabs').addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(x){delete sessions[x.dataset.x];if(activeSess===x.dataset.x)activeSess=null;renderTerm();return}const b=e.target.closest('[data-s]');if(b)openTerm(b.dataset.s)});
$('#tx').onclick=closeTerm;$('#tout').addEventListener('click',()=>tinp.focus());

/* ================= input ================= */
function tileAt(e){const r=cv.getBoundingClientRect();const x=Math.floor((e.clientX-r.left)/r.width*GW),y=Math.floor((e.clientY-r.top)/r.height*GH);return x>=0&&x<GW&&y>=0&&y<GH?{x,y}:null}
const tip=$('#tip');
cv.addEventListener('mousemove',e=>{hover=tileAt(e);const c=hover&&cell(hover.x,hover.y);
  if(c&&!tool){let t='';if(c.t==='rack'){const r=S.racks[c.id];t=`RACK-${r.n} · ${r.temp.toFixed(1)}°C · ${rackHeat(r).toFixed(1)} kW · ${airTxt(r)}`}else if(c.t==='core')t='Core switch · click to inspect';else if(c.t==='fibre')t=`Fibre entry · ${ISP[S.isp].n}`;else t=B[c.t].n;
    const mr=$('.mapw').getBoundingClientRect();tip.textContent=t;tip.hidden=false;tip.style.left=Math.min(e.clientX-mr.left+14,mr.width-tip.offsetWidth-6)+'px';tip.style.top=(e.clientY-mr.top+16)+'px'}else tip.hidden=true});
cv.addEventListener('mouseleave',()=>{hover=null;tip.hidden=true});
cv.addEventListener('contextmenu',e=>{e.preventDefault();tool=null;render()});
cv.addEventListener('click',e=>{
  const p=tileAt(e);if(!p)return;const c=cell(p.x,p.y);beep('click');
  if(tool==='sell'){demolish(p);return}
  if(!leased(p.x)){sel=p;tab='ins';render();return}
  if(tool){if(c){sel=p;tab='ins';elSel=null;render();return}
    if(S.money<B[tool].c){toast('Not enough money','bad');return}
    if(tool==='rack'&&!rackNum()){toast('The core has 23 rack downlinks. That’s the limit for this hall','bad');return}
    S.money-=B[tool].c;put(p.x,p.y,tool,rot);sel=p;if(tool==='rack'){tab='ins';walkTo(p.x,p.y)}if(S.mode==='sandbox')S.money=1e7;render();return}
  sel=c?p:null;elSel=null;if(c)tab='ins';render();
});
function demolish(p){
  const c=cell(p.x,p.y);if(!c)return;
  if(c.t==='fibre'||c.t==='core'){toast('The fibre entry and core stay. Click them to inspect','warn');return}
  if(c.t==='rack'){const r=S.racks[c.id];if(r.devs.length){toast('Rack still has customer kit in it','bad');return}delete sessions[r.id];if(activeSess===r.id)activeSess=null;delete S.racks[c.id]}
  S.money+=(B[c.t].c||0)/2;S.grid[p.y*GW+p.x]=null;if(sel&&sel.x===p.x&&sel.y===p.y)sel=null;if(S.mode==='sandbox')S.money=1e7;render();
}
$('#tools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rot){rot=(rot+1)%4;render();return}const t=b.dataset.t;if(t){tool=tool===t?null:t;render()}});
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.tab;renderPanel(true)};
document.addEventListener('click',e=>{const w=e.target.closest('[data-wiki]');if(w){e.preventDefault();e.stopPropagation();wikiModal(w.dataset.wiki)}},true);
$('#panel').onclick=e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const id=b.dataset.id,a=b.dataset.act;beep('click');
  if(a==='acc'){const o=S.offers.find(x=>x.id==id);if(!o)return;if(o.ded){const cst=Math.round(o.setup*(S.disc>=S.day?.7:1));if(S.money<cst)return;S.money-=cst}o.st='pending';S.offers=S.offers.filter(x=>x!==o);S.contracts.push(o);toast(`Signed ${o.cust}. Go live within ${o.dl} days`,'ok');log(`Signed ${o.cust}`)}
  else if(a==='dec')S.offers=S.offers.filter(x=>x.id!=id);
  else if(a==='go'){const r=S.racks[id];sel={x:r.x,y:r.y};tab='ins'}
  else if(a==='con'){openTerm(id);return}
  else if(a==='ins'){if(jobsOn()){const c=S.contracts.find(k=>k.id==id),r=S.racks[b.dataset.r];if(!plan(c,r))return toast('Not enough free U or switch ports in that rack','bad');queueJob({type:'install',key:'i'+id,cid:+id,rid:r.id,n:c.d.length,label:`Rack ${c.cust} kit in RACK-${r.n}`});toast(`Install job queued: ${c.cust}`,'info')}else install(+id,b.dataset.r)}
  else if(a==='demo'){if(sel)demolish(sel)}
  else if(a==='isp'){const nx=ISP[S.isp+1];if(nx&&(!nx.req||S.tech[nx.req])&&S.money>=nx.up){S.money-=nx.up;S.isp++;toast(`Upgraded to ${nx.n}`,'ok');log(`Fibre upgraded to ${nx.n}`)}}
  else if(a==='rot'){const r=S.racks[cell(sel.x,sel.y).id];r.dir=(r.dir+(+b.dataset.d)+4)%4;if(S.mode==='academy')thermalStep(.3)}
  else if(a==='upg'){const r=S.racks[cell(sel.x,sel.y).id],k=b.dataset.k;if(S.money<UPG[k].c)return;S.money-=UPG[k].c;if(S.mode==='sandbox')S.money=1e7;
    if(jobsOn()){queueJob({type:k==='optic'?'optic':'upg',key:k+r.id,k,rid:r.id,label:`${UPG[k].n} for RACK-${r.n}`});toast(`Job queued: ${UPG[k].n}`,'info')}
    else{if(k==='optic')r.optic=true;else r[k]=true;walkTo(r.x,r.y);toast(`${UPG[k].n} fitted to RACK-${r.n}`,'ok');resolveTickets()}}
  else if(a==='hire')hire(id);else if(a==='fire')fire(id);
  else if(a==='wauto'){const w=S.staff.find(x=>x.id==id);w.auto[b.dataset.k]=!w.auto[b.dataset.k]}
  else if(a==='jcancel'){const j=S.jobs.find(x=>x.id==id);if(j){const w=S.staff.find(x=>x.id===j.w);if(w){w.job=null;w.st='idle'}S.jobs=S.jobs.filter(x=>x!==j)}}
  else if(a==='lease')buyLease();
  else if(a==='maint'){const i=sel.y*GW+sel.x,c=cell(sel.x,sel.y);if(S.broken[i]){if(jobsOn())queueJob({type:'repair',key:'r'+i,idx:i,label:`Repair ${B[c.t].n}`});else{S.money-=600;delete S.broken[i];S.wear[i]=0;toast('Contractor repaired it: £600','ok')}}else{if(jobsOn())queueJob({type:'maint',key:'m'+i,idx:i,label:`Service ${B[c.t].n}`});else{S.money-=150;S.wear[i]=0;toast('Serviced: £150','ok')}}}
  else if(a==='unplug'){const r=S.racks[cell(sel.x,sel.y).id];if(jobsOn())queueJob({type:'unplug',key:'u'+r.id,rid:r.id,label:`Remove rogue cable, RACK-${r.n}`});else{r.loop=null;toast('Rogue cable removed','ok')}resolveTickets()}
  else if(a==='res'){researchModal();return}
  else if(a==='dev'){elSel=b.dataset.n;S.flags.elev=true}
  else if(a==='trace'){traceModal(+id);return}
  else if(a==='auto'){const c=S.contracts.find(k=>k.id==id);if(S.mode==='career'&&!S.tech.ansible){if(S.money<300)return toast('Not enough money','bad');S.money-=300}const sc=genScript(c);if(!sc)return;runScript(sc.r.id,sc.rack);runScript('core',sc.core);c.auto=true;scriptModal(sc);render();return}
  else if(a==='thint'){const t=S.tickets.find(x=>x.id==id);if(t)t.showHint=true}
  else if(a==='events')S.events=!S.events;
  else if(a==='sim'){const k=b.dataset.k;if(k==='cut')cut();else if(k==='grid')gridOutage();else if(k==='feed')feedMaint();else{const c=S.contracts.filter(x=>x.st==='live'&&x.rack);if(c.length){fault(pick(c),pick(['shut','vlan','trunk','svi','loop']));toast('Fault injected. Check Tickets','warn')}else toast('Need a live customer first','warn')}}
  else if(a==='lact'){LESSONS[S.lesson].acts[+b.dataset.i][1](H)}
  else if(a==='quiz'){openQuiz(S.lesson);return}
  else if(a==='lreset'){startLesson(S.lesson);return}
  else if(a==='acad'){acadMenu();return}
  render();renderPanel(true);
};
$('#modal').addEventListener('click',e=>{
  if(e.target.id==='modal'&&!$('#mbox').classList.contains('title')){closeModal();return}
  if(e.target.closest('[data-close]')){closeModal();return}
  const m=e.target.closest('[data-m]');
  if(m){const k=m.dataset.m;beep('click');
    if(k==='cont'){S=loadSave();sessions={};activeSess=null;closeModal();speed=1;setSpeedUI();render()}
    else if(k==='career'||k==='sandbox')careerSetup(k)
    else if(k==='acad')acadMenu();else if(k==='wiki')wikiModal();else if(k==='title')titleScreen();return}
  const l=e.target.closest('[data-l]');if(l){startLesson(+l.dataset.l);return}
  const qa=e.target.closest('[data-qa]');if(qa){const j=+qa.dataset.qa;if(QZ.order[QZ.q][j].ok){QZ.score++;beep('ok')}else beep('bad');quizStep(j);return}
  if(e.target.closest('[data-qn]')){QZ.q++;quizStep();return}
  const a2=e.target.closest('[data-act2]');if(a2){closeModal();openTerm(a2.dataset.id)}
});
function setSpeedUI(){document.querySelectorAll('[data-sp]').forEach(x=>x.classList.toggle('on',+x.dataset.sp===speed))}
$('#speed').addEventListener('click',e=>{const b=e.target.closest('[data-sp]');if(!b)return;if(S.mode==='academy'){toast('Time is paused in the Academy. Temperatures still update.','info');return}speed=+b.dataset.sp;setSpeedUI()});
$('#bHeat').onclick=()=>{heat=!heat;$('#bHeat').classList.toggle('on',heat)};
$('#bMan').onclick=manual;$('#bWiki').onclick=()=>wikiModal();$('#bKit').onclick=toolsModal;$('#bMenu').onclick=()=>{save();titleScreen()};
$('#bSet').onclick=()=>settingsModal();$('#bStats').onclick=()=>statsModal();$('#bRnd').onclick=()=>researchModal();
document.addEventListener('keydown',e=>{
  if(e.target===tinp||e.target.tagName==='INPUT')return;
  if(e.key==='Escape'){if(modalOpen()&&!$('#mbox').classList.contains('title'))closeModal();else{tool=null;render()}return}
  if(modalOpen())return;
  if(e.key==='`'){e.preventDefault();if($('#term').hidden){openTerm(activeSess||(sel&&cell(sel.x,sel.y)&&cell(sel.x,sel.y).t==='rack'?cell(sel.x,sel.y).id:'core'))}else closeTerm();return}
  if(e.key===' '){e.preventDefault();if(S.mode!=='academy'){speed=speed?0:1;setSpeedUI()}return}
  if(e.key==='h'||e.key==='H'){$('#bHeat').click();return}
  if(e.key==='r'||e.key==='R'){rot=(rot+1)%4;render();return}
  if(e.key==='Delete'||e.key==='Backspace'){tool=tool==='sell'?null:'sell';render();return}
  if(/^[0-9]$/.test(e.key)){const n=e.key==='0'?10:+e.key;const t=TOOLS.filter(k=>k!=='sell')[n-1];if(t&&!(B[t].req&&!S.tech[B[t].req])){tool=tool===t?null:t;render()}}
});

/* ================= loop ================= */
let last=performance.now();
function loop(now){
  const dt=Math.min(200,now-last);last=now;frame++;
  if(S.mode==='academy'){if(now-lastAcad>1000&&!modalOpen()){lastAcad=now;lessonTick()}$('#dayb').style.width='0'}
  else{if(speed&&!modalOpen()&&!S.over){acc+=dt*speed;staffTick(dt*speed/1000);if(acc>=DAYMS){acc-=DAYMS;day()}}$('#dayb').style.width=(acc/DAYMS*100)+'%';
    if(frame%30===0&&(tab==='staff'||tab==='ins'))renderPanel()}
  draw();requestAnimationFrame(loop);
}
