/* Hot Aisle · AW+-style CLI engine · © 2026 Rikki Keene */
const PROMPT={exec:'>',priv:'#',config:'(config)#',vlan:'(config-vlan)#',if:'(config-if)#'};
const BAD="% Invalid input detected at '^' marker.",INC='% Incomplete command.';
const isw=(t,w,m=1)=>!!t&&t.length>=m&&w.startsWith(t.toLowerCase());
const newPort=()=>({m:'access',v:1,a:[],d:'',s:false,g:0});
function defCfg(host,core){
  const ports={};for(let i=1;i<=24;i++){ports[i]=newPort();if(core){if(i<24){ports[i].m='trunk';ports[i].a='all';ports[i].d='to rack-'+i}else ports[i].d='ISP uplink'}}
  return{host,vlans:{1:'default'},ports,sa:{},svi:{}};
}
function devOf(id){if(id==='core')return{id:'core',kind:'core',sw:S.core.sw,r:null};const r=S.racks[id];return r?{id,kind:'rack',sw:r.sw,r}:null}
const newSess=()=>({mode:'exec',ifs:null,ask:null});
function promptOf(d,ss){return d.sw.run.host+PROMPT[ss.mode]}
function parsePorts(s){if(!s)return null;const res=[];
  for(const part of s.split(',')){const m=part.match(/^(?:port)?1\.0\.(\d+)(?:-(?:port)?(?:1\.0\.)?(\d+))?$/i);if(!m)return null;
    const a=+m[1],b=m[2]?+m[2]:a;if(a<1||b>24||a>b)return null;for(let i=a;i<=b;i++)res.push(i)}return[...new Set(res)]}
function parseVl(s){if(!s)return null;const res=[];for(const part of String(s).split(',')){const m=part.match(/^(\d+)(?:-(\d+))?$/);if(!m)return null;const a=+m[1],b=m[2]?+m[2]:a;if(a<1||b>4094||a>b||b-a>300)return null;for(let i=a;i<=b;i++)res.push(i)}return res}
const carries=(L,v)=>!!L&&!L.s&&L.m==='trunk'&&(L.a==='all'||L.a.includes(v));
function ifName(t){return t.k==='port'?fmtPorts(t.l):t.k==='sa'?'sa'+t.g:'vlan'+t.v}
function macOf(name){let h=0;for(const ch of name)h=(h*31+ch.charCodeAt(0))>>>0;const x=('00000000'+h.toString(16)).slice(-8);return`0000.${x.slice(0,4)}.${x.slice(4)}`}

function cli(d,ss,line){
  const o=[];const say=(...x)=>o.push(...x);const sw=d.sw,cf=sw.run;
  if(ss.ask){const a=ss.ask;ss.ask=null;a(line.trim().toLowerCase(),say);return o}
  const t=line.trim().split(/\s+/).filter(Boolean);if(!t.length)return o;
  if(t[t.length-1]==='?'||t[0].toLowerCase()==='help'){say(...helpText(ss));return o}
  const k=t[0].toLowerCase(),M=ss.mode;
  const save=()=>{sw.start=clone(sw.run);say('Building configuration...','[OK]')};
  const priv=tt=>{const a=(tt[0]||'').toLowerCase();
    if(isw(a,'show',2)){showCmd(d,tt.slice(1),say);return true}
    if(isw(a,'ping',2)){if(!tt[1])say(INC);else ping(d,tt[1],say);return true}
    if(isw(a,'terminal',2))return true;
    if(M==='exec')return false;
    if(isw(a,'write',2)){if(!tt[1]||isw(tt[1],'memory',1))save();else say(BAD);return true}
    if(isw(a,'copy',2)){if(tt[1]&&isw(tt[1],'running-config',3)&&tt[2]&&isw(tt[2],'startup-config',3))save();else say(INC);return true}
    if(isw(a,'reload',3)||isw(a,'reboot',3)){say('reboot system? (y/n):');ss.ask=(ans,say2)=>{if(ans[0]==='y'){rebootDev(d.id,'Rebooting at user request');say2('Rebooting...')}};return true}
    return false};
  if(M==='exec'){
    if(isw(k,'enable',2))ss.mode='priv';
    else if(priv(t));
    else if(isw(k,'exit',2)||isw(k,'logout',3)||isw(k,'quit',1))o.close=true;
    else say(BAD);return o}
  if(M==='priv'){
    if(priv(t))return o;
    if(isw(k,'configure',4)){if(!t[1]||isw(t[1],'terminal',1)){ss.mode='config';say('Enter configuration commands, one per line.  End with CNTL/Z.')}else say(BAD)}
    else if(isw(k,'disable',3))ss.mode='exec';
    else if(isw(k,'exit',2))o.close=true;
    else say(BAD);return o}
  if(isw(k,'do',2)){if(!priv(t.slice(1)))say(BAD);return o}
  if(isw(k,'end',2)){ss.mode='priv';ss.ifs=null;return o}
  if(isw(k,'exit',2)){ss.mode=M==='config'?'priv':'config';ss.ifs=null;return o}
  if(isw(k,'interface',3)){
    const arg=t.slice(1).join('').toLowerCase();if(!arg){say(INC);return o}
    let m;
    if((m=arg.match(/^vlan(\d+)$/))){const v=+m[1];if(!cf.vlans[v]){say(`% VLAN ${v} does not exist. Create it in "vlan database" first`);return o}if(!cf.svi[v])cf.svi[v]={ip:null,len:0,s:false,d:''};ss.mode='if';ss.ifs={k:'svi',v};return o}
    if((m=arg.match(/^sa(\d+)$/))){const g=+m[1];if(!cf.sa[g]){say(`% sa${g} does not exist. Add ports to it with "static-channel-group ${g}" first`);return o}ss.mode='if';ss.ifs={k:'sa',g};return o}
    const p=parsePorts(arg);if(!p){say('% Invalid interface name');return o}ss.mode='if';ss.ifs={k:'port',l:p};return o}
  const neg=k==='no',a=neg?t.slice(1):t,k2=(a[0]||'').toLowerCase(),a1=(a[1]||'').toLowerCase();
  if(M==='config'){
    if(isw(k2,'hostname',3)){if(neg){cf.host='awplus';return o}const h=a[1];if(!h){say(INC);return o}if(!/^[A-Za-z][\w.-]{0,31}$/.test(h)){say('% Invalid hostname');return o}cf.host=h;return o}
    if(isw(k2,'vlan',2)&&isw(a1,'database',1)){ss.mode='vlan';return o}
    if(isw(k2,'ip',2)&&isw(a1,'route',1)){say('% Static routes are managed by your carrier on this switch');return o}
    say(BAD);return o}
  if(M==='vlan'){
    if(!isw(k2,'vlan',2)){say(BAD);return o}
    const l=parseVl(a[1]);if(!l){say(a[1]?'% Invalid VLAN ID':INC);return o}
    if(neg){if(l.includes(1)){say('% Default VLAN 1 cannot be deleted');return o}
      l.forEach(v=>{delete cf.vlans[v];delete cf.svi[v];const fix=q=>{if(q.v===v)q.v=1;if(Array.isArray(q.a))q.a=q.a.filter(x=>x!==v)};Object.values(cf.ports).forEach(fix);Object.values(cf.sa).forEach(fix)});return o}
    const rest=a.slice(2),nm=v=>{if(!cf.vlans[v])cf.vlans[v]='VLAN'+String(v).padStart(4,'0')};
    if(rest.length&&isw(rest[0],'name',1)){if(l.length>1){say('% Name can only be set on a single VLAN');return o}if(!rest[1]){say(INC);return o}if(rest[1].length>32){say('% Name too long');return o}cf.vlans[l[0]]=rest[1];return o}
    if(rest.length&&isw(rest[0],'state',2)){l.forEach(nm);return o}
    if(rest.length){say(BAD);return o}
    l.forEach(nm);return o}
  /* interface mode */
  const tg=ss.ifs;
  if(tg.k==='svi'){
    const s=cf.svi[tg.v];
    if(isw(k2,'ip',2)&&isw(a1,'address',2)){
      if(neg){s.ip=null;s.len=0;return o}
      let ip=a[2],len;if(!ip){say(INC);return o}
      if(ip.includes('/')){[ip,len]=ip.split('/');len=+len}else{len=a[3]?mask2len(a[3]):null;if(!a[3]){say(INC);return o}}
      if(ip2n(ip)===null||!(len>=8&&len<=30)){say('% Invalid IP address or mask');return o}
      const sn=subnet(ip,len),n=ip2n(ip);if(n===sn.net||n===sn.bc){say('% Invalid host address: that is the network or broadcast address');return o}
      for(const [v,x] of Object.entries(cf.svi)){if(+v===tg.v||!x.ip)continue;const o2=subnet(x.ip,x.len);const lo=Math.min(x.len,len);if(subnet(ip,lo).net===subnet(x.ip,lo).net){say(`% Overlapping network with vlan${v} (${n2ip(o2.net)}/${x.len})`);return o}}
      s.ip=ip;s.len=len;return o}
    if(isw(k2,'shutdown',4)){s.s=!neg;return o}
    if(isw(k2,'description',4)){s.d=neg?'':a.slice(1).join(' ').slice(0,64);return o}
    say(BAD);return o}
  const objs=tg.k==='sa'?[cf.sa[tg.g]]:tg.l.map(p=>cf.ports[p]);
  if(isw(k2,'description',4)){if(neg){objs.forEach(q=>q.d='');return o}const ds=a.slice(1).join(' ');if(!ds){say(INC);return o}objs.forEach(q=>q.d=ds.slice(0,64));return o}
  if(isw(k2,'shutdown',4)){objs.forEach(q=>q.s=!neg);return o}
  if(isw(k2,'static-channel-group',3)||isw(k2,'channel-group',3)){
    if(tg.k!=='port'){say(BAD);return o}
    if(k2.startsWith('c')){say('% LACP (channel-group) is not supported on this model. Use static-channel-group');return o}
    if(neg){tg.l.forEach(p=>cf.ports[p].g=0);cleanSa(cf);return o}
    const g=+a[1];if(!a[1]){say(INC);return o}if(!(g>=1&&g<=32)){say('% Invalid aggregator number');return o}
    if(!cf.sa[g]){const src=cf.ports[tg.l.includes(24)?24:tg.l[0]];cf.sa[g]={m:src.m,v:src.v,a:Array.isArray(src.a)?src.a.slice():src.a,d:'',s:false}}tg.l.forEach(p=>cf.ports[p].g=g);cleanSa(cf);return o}
  if(isw(k2,'switchport',2)){
    if(tg.k==='port'){const mem=tg.l.filter(p=>cf.ports[p].g);if(mem.length&&a[1]){say(`% port1.0.${mem[0]} is a member of sa${cf.ports[mem[0]].g}. Configure interface sa${cf.ports[mem[0]].g} instead`);return o}}
    if(!a[1])return o;
    if(isw(a1,'mode',2)){if(neg){objs.forEach(q=>q.m='access');return o}const m=(a[2]||'').toLowerCase();
      if(isw(m,'access',1))objs.forEach(q=>q.m='access');else if(isw(m,'trunk',1))objs.forEach(q=>{q.m='trunk';if(q.a!=='all'&&!Array.isArray(q.a))q.a=[]});else say(m?BAD:INC);return o}
    if(isw(a1,'access',2)){if(!isw(a[2]||'','vlan',1)){say(a[2]?BAD:INC);return o}
      if(neg){objs.forEach(q=>q.v=1);return o}
      const v=+a[3];if(!a[3]){say(INC);return o}if(!(v>=1&&v<=4094)){say('% Invalid VLAN ID');return o}
      if(objs.some(q=>q.m!=='access')){say('% Port is not an access port. Use "switchport mode access" first');return o}
      if(!cf.vlans[v]){say(`% VLAN ${v} does not exist. Create it in "vlan database" first`);return o}
      objs.forEach(q=>q.v=v);return o}
    if(isw(a1,'trunk',2)){const s2=(a[2]||'').toLowerCase();
      if(isw(s2,'native',2))return o;
      if(!isw(s2,'allowed',2)){say(s2?BAD:INC);return o}
      if(!isw(a[3]||'','vlan',1)){say(a[3]?BAD:INC);return o}
      if(objs.some(q=>q.m!=='trunk')){say('% Port is not a trunk port. Use "switchport mode trunk" first');return o}
      const op=(a[4]||'').toLowerCase();
      if(isw(op,'all',2)){objs.forEach(q=>q.a='all');return o}
      if(isw(op,'none',1)){objs.forEach(q=>q.a=[]);return o}
      if(isw(op,'add',2)||isw(op,'remove',1)){const l=parseVl(a[5]);if(!l){say(a[5]?'% Invalid VLAN list':INC);return o}
        if(isw(op,'add',2)){const miss=l.filter(v=>!cf.vlans[v]);if(miss.length){say(`% VLAN ${miss[0]} does not exist. Create it in "vlan database" first`);return o}
          objs.forEach(q=>{if(q.a!=='all')q.a=[...new Set([...q.a,...l])].sort((x,y)=>x-y)})}
        else objs.forEach(q=>{const base=q.a==='all'?Object.keys(cf.vlans).map(Number):q.a;q.a=base.filter(v=>!l.includes(v))});return o}
      say(op?BAD:INC);return o}
    say(BAD);return o}
  if(isw(k2,'speed',2)||isw(k2,'duplex',2)){return o}
  say(BAD);return o;
}
function cleanSa(cf){const used=new Set(Object.values(cf.ports).map(p=>p.g).filter(Boolean));Object.keys(cf.sa).forEach(g=>{if(!used.has(+g))delete cf.sa[g]})}

function helpText(ss){
  const H={exec:[['enable','Turn on privileged commands'],['show ...','Show system information'],['ping A.B.C.D','Test reachability'],['exit','Close the console']],
    priv:[['configure terminal','Enter configuration mode'],['show running-config','Current config'],['show vlan brief','VLANs and members'],['show interface brief','Port status'],['show lldp neighbors','What is plugged in where'],['show mac address-table','Learned MAC addresses'],['show ip interface brief','IP interfaces'],['show ip route','Routing table'],['show static-channel-group','Link aggregation'],['show system environment','Temperature and power'],['ping A.B.C.D','Test reachability'],['write memory','Save running-config to startup-config'],['reload','Reboot the switch'],['disable','Back to user mode']],
    config:[['hostname NAME','Set the switch name'],['vlan database','Enter VLAN configuration'],['interface port1.0.1-1.0.4','Select ports'],['interface sa1','Select a link aggregator'],['interface vlan10','Select a VLAN IP interface (SVI)'],['do show ...','Run a show command'],['end / exit','Leave configuration mode']],
    vlan:[['vlan 10 name ACME','Create VLAN 10 with a name'],['vlan 20-22','Create several VLANs'],['no vlan 10','Delete a VLAN'],['exit','Back to config']]};
  let rows=H[ss.mode];
  if(ss.mode==='if'){rows=ss.ifs.k==='svi'?[['ip address A.B.C.D/LEN','Set the gateway address'],['no ip address','Remove it'],['shutdown / no shutdown','Disable or enable'],['exit','Back to config']]
    :[['switchport mode access|trunk','Set the port mode'],['switchport access vlan 10','Untagged member of VLAN 10'],['switchport trunk allowed vlan add 10,20','Tag VLANs on a trunk'],['switchport trunk allowed vlan remove 10','Untag a VLAN'],...(ss.ifs.k==='port'?[['static-channel-group 1','Bundle ports into sa1']]:[]),['description TEXT','Label it'],['shutdown / no shutdown','Disable or enable'],['exit','Back to config']]}
  return rows.map(([x,y])=>'  '+x.padEnd(42)+y);
}

function physUp(d,p){
  if(d.kind==='core')return p===24||!!rackByNum(p);
  const r=d.r;if(p===24)return r.optic!==false;if(p===23)return true;
  if(r.loop&&(p===r.loop.a||p===r.loop.b))return!S.outage&&!r.pwrOff;
  const dv=r.devs.find(x=>x.p===p);return!!dv&&!S.outage&&!r.pwrOff&&r.temp<=45;
}
function showCmd(d,t,say){
  const cf=d.sw.run,k=(t[0]||'').toLowerCase(),k1=(t[1]||'').toLowerCase();
  if(!k)return say(INC);
  if(isw(k,'running-config',3))return say(...cfgText(cf).split('\n'));
  if(isw(k,'startup-config',3))return say(...cfgText(d.sw.start).split('\n'));
  if(isw(k,'vlan',2)){
    const rows=Object.keys(cf.vlans).map(Number).sort((a,b)=>a-b).map(v=>{const mem=[];
      for(let p=1;p<=24;p++){const q=cf.ports[p];if(q.g){const L=cf.sa[q.g];if(L&&carries({...L,s:false},v))mem.push(`port1.0.${p}(t)`);else if(L&&L.m==='access'&&L.v===v)mem.push(`port1.0.${p}(u)`);continue}
        if(q.m==='access'&&q.v===v)mem.push(`port1.0.${p}(u)`);if(q.m==='trunk'&&(q.a==='all'||q.a.includes(v)))mem.push(`port1.0.${p}(t)`)}
      return String(v).padEnd(8)+cf.vlans[v].slice(0,16).padEnd(17)+'STATIC  ACTIVE  '+mem.join(' ')});
    return say('VLAN ID Name             Type    State   Member ports','                                         (u)-Untagged, (t)-Tagged','======= ================ ======= ======= ====================',...rows)}
  if(isw(k,'ip',2)){
    if(isw(k1,'interface',2)){const rows=['Interface            IP-Address          Status          Protocol'];
      Object.keys(cf.vlans).map(Number).sort((a,b)=>a-b).forEach(v=>{const s=cf.svi[v];rows.push(`vlan${v}`.padEnd(21)+(s&&s.ip?`${s.ip}/${s.len}`:'unassigned').padEnd(20)+(s&&s.s?'admin down':'admin up').padEnd(16)+(s&&s.ip&&!s.s?'running':'down'))});return say(...rows)}
    if(isw(k1,'route',2)){const rows=['Codes: C - connected, S - static, * - candidate default',''];
      if(d.kind==='core'){rows.push('Gateway of last resort is 203.0.113.1 to network 0.0.0.0','','S*      0.0.0.0/0 [1/0] via 203.0.113.1, port1.0.24')}
      Object.entries(cf.svi).forEach(([v,s])=>{if(s.ip&&!s.s){const sn=subnet(s.ip,s.len);rows.push(`C       ${n2ip(sn.net)}/${s.len} is directly connected, vlan${v}`)}});return say(...rows)}
    return say(INC)}
  if(isw(k,'interface',3)){const rows=['Interface    Status      Mode    VLAN      Description','===========  ==========  ======  ========  ==========='];
    for(let p=1;p<=24;p++){const q=cf.ports[p];const L=q.g?cf.sa[q.g]||q:q;
      rows.push(`port1.0.${p}`.padEnd(13)+(q.s?'admin-down':physUp(d,p)?'up':'down').padEnd(12)+(q.g?'sa'+q.g:L.m).padEnd(8)+(L.m==='access'?String(L.v):(L.a==='all'?'all':L.a.join(',')||'none')).slice(0,9).padEnd(10)+q.d)}
    Object.entries(cf.sa).forEach(([g,L])=>{const up=Object.entries(cf.ports).some(([p,q])=>q.g==g&&!q.s&&physUp(d,+p));rows.push(`sa${g}`.padEnd(13)+(L.s?'admin-down':up?'up':'down').padEnd(12)+L.m.padEnd(8)+(L.m==='access'?String(L.v):(L.a==='all'?'all':L.a.join(',')||'none')).slice(0,9).padEnd(10)+L.d)});
    return say(...rows)}
  if(isw(k,'static-channel-group',3)||isw(k,'etherchannel',3)){const gs=Object.keys(cf.sa);if(!gs.length)return say('% No static aggregators configured');
    const rows=['% LAG Maximum : 32'];gs.forEach(g=>{rows.push(`% Static Aggregator: sa${g}`,'% Member:');Object.entries(cf.ports).forEach(([p,q])=>{if(q.g==g)rows.push(`   port1.0.${p}${physUp(d,+p)&&!q.s?'':'  (link down)'}`)})});return say(...rows)}
  if(isw(k,'lldp',2)){const rows=['Local Port   Neighbor (System Name)       Neighbor Port','===========  ===========================  ============='];
    if(d.kind==='rack'){d.r.devs.slice().sort((a,b)=>a.p-b.p).forEach(x=>{if(physUp(d,x.p))rows.push(`port1.0.${x.p}`.padEnd(13)+x.n.padEnd(29)+'eth0')});
      if(d.r.loop){const L=d.r.loop;rows.push(`port1.0.${L.a}`.padEnd(13)+d.sw.run.host.padEnd(29)+`port1.0.${L.b}`,`port1.0.${L.b}`.padEnd(13)+d.sw.run.host.padEnd(29)+`port1.0.${L.a}`)}
      rows.push('port1.0.23'.padEnd(13)+S.core.sw.run.host.padEnd(29)+`port1.0.${d.r.n} (bundle)`);if(d.r.optic!==false)rows.push('port1.0.24'.padEnd(13)+S.core.sw.run.host.padEnd(29)+`port1.0.${d.r.n}`)}
    else{for(let n=1;n<=23;n++){const r=rackByNum(n);if(r)rows.push(`port1.0.${n}`.padEnd(13)+r.sw.run.host.padEnd(29)+'port1.0.24')}rows.push('port1.0.24'.padEnd(13)+'isp-pe-01'.padEnd(29)+'xe-0/0/7')}
    return say(...rows)}
  if(isw(k,'mac',2)){const rows=['VLAN  Port         MAC Address      Type','====  ===========  ===============  =======',...macTable(d).map(e=>String(e.v).padEnd(6)+e.p.padEnd(13)+e.mac.padEnd(17)+(e.t||'dynamic'))];return say(...rows)}
  if(isw(k,'system',2)||isw(k,'environment',3)){
    if(d.kind==='core')return say('Inlet temperature : 21.0 C OK','PSU 1 / PSU 2     : OK / OK','Fans              : OK');
    const r=d.r;return say(`Inlet temperature : ${r.temp.toFixed(1)} C ${r.temp>45?'CRITICAL':r.temp>27?'ABOVE ASHRAE RECOMMENDED':'OK'}`,`Rack heat load    : ${rackHeat(r).toFixed(2)} kW`,`Cooling allocated : ${(coolAlloc()[r.id]||0).toFixed(2)} kW`,`Airflow           : ${airTxt(r)}`,`PDU A / PDU B     : ${r.pwrOff?'FAIL':'OK'} / ${r.dual?(r.pwrOff?'FAIL':'OK'):'not fitted'}`)}
  if(isw(k,'version',3))return say(`HotAisle ${d.kind==='core'?'HA-48XC core':'HA-24GT'}, AW+-style software 5.5.2`,`Uptime: ${S.day} days`,`Hostname: ${cf.host}`);
  say(BAD);
}
function macTable(d){
  const out=[];
  const rackSide=(r,dv)=>{const cf=r.sw.run,q=cf.ports[dv.p];if(q.s||q.g||q.m!=='access'||!physUp({kind:'rack',r},dv.p))return null;return q.v};
  if(d.kind==='rack'){d.r.devs.forEach(dv=>{const v=rackSide(d.r,dv);if(v!==null){out.push({v,p:`port1.0.${dv.p}`,mac:macOf(dv.n)});if(d.r.loop&&loopOn(d.r)&&d.r.loop.v===v)[d.r.loop.a,d.r.loop.b].forEach(lp=>out.push({v,p:`port1.0.${lp}`,mac:macOf(dv.n),t:'FLAPPING'}))}})}
  else{racks().forEach(r=>{if(r.n>23)return;const cf=r.sw.run,u=uplinkObj(r),cq=S.core.sw.run.ports[r.n];
    if(!uplinkUp(r))return;
    r.devs.forEach(dv=>{const v=rackSide(r,dv);if(v===null||!cf.vlans[v]||!carries(u,v)||!carries(cq,v)||!S.core.sw.run.vlans[v])return;out.push({v,p:`port1.0.${r.n}`,mac:macOf(dv.n)})})})}
  return out.sort((a,b)=>a.v-b.v||a.p.localeCompare(b.p,undefined,{numeric:true}));
}
function ping(d,ip,say){
  const n=ip2n(ip);if(n===null){say(`ping: ${ip}: Name or service not known`);return}
  const cf=d.sw.run,ok=(ttl,ms)=>{say(`PING ${ip} (${ip}) 56(84) bytes of data.`);for(let i=1;i<=3;i++)say(`64 bytes from ${ip}: icmp_seq=${i} ttl=${ttl} time=${(ms+Math.random()*ms*.3).toFixed(2)} ms`);say('',`--- ${ip} ping statistics ---`,'3 packets transmitted, 3 received, 0% packet loss')};
  const fail=(from)=>{say(`PING ${ip} (${ip}) 56(84) bytes of data.`);for(let i=1;i<=3;i++)say(`From ${from} icmp_seq=${i} Destination Host Unreachable`);say('',`--- ${ip} ping statistics ---`,'3 packets transmitted, 0 received, +3 errors, 100% packet loss')};
  for(const s of Object.values(cf.svi))if(s.ip===ip&&!s.s)return ok(64,.05);
  let hit=null;for(const [v,s] of Object.entries(cf.svi)){if(!s.ip||s.s)continue;const sn=subnet(s.ip,s.len);if(subnet(n,s.len).net===sn.net){hit={v:+v,s};break}}
  if(!hit){if(d.kind==='core'&&!S.outage)return ok(117,8.5);say('connect: Network is unreachable');return}
  for(const c of S.contracts){const i=(c.ips||[]).indexOf(ip);if(i<0)continue;
    if(c.vlan===hit.v&&path(c).every(h=>h.ok||(d.kind==='rack'&&['svi','down','isp'].includes(h.id)))){S.flags['ping'+c.id]=true;return ok(64,.4)}
    return fail(hit.s.ip)}
  fail(hit.s.ip);
}
function cfgText(cf){
  const L=['!',`hostname ${cf.host}`,'!','vlan database'];
  Object.keys(cf.vlans).map(Number).filter(v=>v!==1).sort((a,b)=>a-b).forEach(v=>L.push(` vlan ${v} name ${cf.vlans[v]}`,` vlan ${v} state enable`));
  L.push('!');
  const sig=p=>JSON.stringify(cf.ports[p]);let p=1;
  const body=q=>{if(q.d)L.push(` description ${q.d}`);L.push(' switchport',` switchport mode ${q.m}`);
    if(q.m==='access'&&q.v!==1)L.push(` switchport access vlan ${q.v}`);
    if(q.m==='trunk'){if(q.a==='all')L.push(' switchport trunk allowed vlan all');else if(q.a.length)L.push(` switchport trunk allowed vlan add ${q.a.join(',')}`)}
    if(q.g)L.push(` static-channel-group ${q.g}`);if(q.s)L.push(' shutdown');L.push('!')};
  while(p<=24){let e=p;while(e<24&&sig(e+1)===sig(p))e++;L.push(e>p?`interface port1.0.${p}-1.0.${e}`:`interface port1.0.${p}`);body(cf.ports[p]);p=e+1}
  Object.entries(cf.sa).forEach(([g,q])=>{L.push(`interface sa${g}`);body({...q,g:0})});
  Object.entries(cf.svi).forEach(([v,s])=>{L.push(`interface vlan${v}`);if(s.d)L.push(` description ${s.d}`);if(s.ip)L.push(` ip address ${s.ip}/${s.len}`);if(s.s)L.push(' shutdown');L.push('!')});
  L.push('end');return L.join('\n');
}
const WORDS=['enable','configure','terminal','show','running-config','startup-config','vlan','database','brief','interface','switchport','mode','access','trunk','allowed','add','remove','all','none','description','shutdown','hostname','write','memory','copy','reload','exit','end','name','lldp','neighbors','do','no','disable','system','environment','version','static-channel-group','address','route','mac','address-table','ping','port1.0.'];
