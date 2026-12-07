/* Hot Aisle · game data · © 2026 Rikki Keene */
const GW=24,GH=14,T=24,DAYMS=4000,SAVE='hotaisle-save-v2',PROG='hotaisle-academy-v2';
const DX=[0,-1,0,1],DY=[1,0,-1,0],DIRN=['south','west','north','east'];

const B={
  rack:{n:'Rack + switch',c:2500,cat:'Racks',d:'42U cabinet with a 24-port HA-24 top-of-rack switch. Ports 1–22 for kit, 23–24 uplink to the core. Press R to rotate before placing: the LED side is the front (air intake).'},
  cool:{n:'CRAC unit',c:3000,cat:'Cooling',cap:14,r:2,d:'Computer Room Air Conditioner. Shares 14 kW of cooling between racks within 2 tiles. Works best when racks form proper hot and cold aisles.'},
  inrow:{n:'In-row cooler',c:2200,cat:'Cooling',cap:10,r:1,req:'inrow',d:'Sits right next to the racks. 10 kW of cooling for racks within 1 tile, and cheaper to run than a CRAC. Needs the In-row cooling research.'},
  power:{n:'Power feed',c:4000,cat:'Power',kw:25,d:'A 25 kW utility feed. Two or more feeds let racks run A+B PDUs.'},
  ups:{n:'UPS',c:3500,cat:'Power',kw:30,d:'30 kW of battery. Bridges blips and the seconds a generator needs to start, but only lasts minutes.'},
  gen:{n:'Generator',c:6000,cat:'Power',kw:40,d:'40 kW diesel generator. Takes over in a long grid outage once the UPS has bridged the start-up gap.'},
  solar:{n:'Solar inverter',c:5000,cat:'Power',kw:4,req:'solar',d:'Rooftop solar feeding an inverter. Offsets around 4 kW of grid energy on a sunny day, so lower bills. Needs the Solar research.'},
  fire:{n:'Fire suppression',c:2000,cat:'Safety',r:4,d:'Early smoke detection plus clean-agent gas suppression covering 4 tiles.'},
  cctv:{n:'CCTV camera',c:800,cat:'Security',sec:1,d:'+1 security score.'},
  access:{n:'Access door',c:1500,cat:'Security',sec:2,d:'Card + PIN access control. +2 security score.'},
  sell:{n:'Demolish',c:0,cat:'Tools',d:'Remove equipment for a 50% refund.'}
};
const TOOLS=Object.keys(B);
const UPG={blank:{n:'Blanking panels',c:150},dual:{n:'A+B PDUs',c:1200},optic:{n:'Replace optic',c:250}};
const DEV={
  s1:{n:'1U server',u:1,kw:.35,cost:1800,rent:70,p:'SRV'},
  s2:{n:'2U server',u:2,kw:.6,cost:3200,rent:110,p:'SRV'},
  st:{n:'4U storage',u:4,kw:.9,cost:6000,rent:160,p:'SAN'},
  gpu:{n:'4U GPU node',u:4,kw:3.2,cost:22000,rent:650,p:'GPU'},
  fw:{n:'1U firewall',u:1,kw:.2,cost:2500,rent:60,p:'FW'}
};
const COL=['#4fb3ff','#ff8a5c','#45e08a','#c58bff','#ffd23f','#ff7eb6','#5ef2e0','#b5e048','#ff9f45','#8fa8ff','#f0f0f0','#e0a96d','#9df0a0','#ff5f8f','#7fd1ff'];
const TPL=[
  {c:'Halfpenny Hosting',t:'HALF',d:['s1','s1'],mbps:100,rep:0},
  {c:'Tin Roof Radio',t:'TINR',d:['s1','s2'],mbps:300,rep:0},
  {c:'Clockwork Couriers',t:'CLKW',d:['s2','s2','s1'],mbps:200,rep:0},
  {c:'Sprocket Bike Co',t:'SPKT',d:['fw','s1'],mbps:100,rep:0},
  {c:'PixelPint Games',t:'PXPT',d:['s2','s2','s2','s2'],mbps:800,rep:12},
  {c:'Bramble & Co Solicitors',t:'BRMB',d:['fw','s2','st'],mbps:100,sec:3,rep:18},
  {c:'Orbit Cartography',t:'ORBT',d:['s2','s2','st','st'],mbps:500,rep:25},
  {c:'Lantern Health Records',t:'LNTN',d:['fw','s2','s2','st'],mbps:300,sec:5,ups:1,rep:32},
  {c:'Northgate Credit Union',t:'NGCU',d:['fw','s2','s2','s2','st'],mbps:300,sec:5,ups:1,lag:1,rep:40},
  {c:'Fogbank Streaming',t:'FOGB',d:['s2','s2','s2','s2','s2','s2','st','st'],mbps:3000,lag:1,rep:45},
  {c:'Ravenscar Biotech',t:'RVBT',d:['fw','s2','gpu','st'],mbps:600,sec:4,ups:1,dual:1,rep:52},
  {c:'Kettle.ai',t:'KTAI',d:['gpu','gpu','gpu','gpu'],mbps:4000,ups:1,dual:1,lag:1,rep:60},
  {c:'Moorland Council DR',t:'MOOR',d:['fw','s1','s1','s1','s1','s1','s1','s2','s2','st'],mbps:1000,sec:6,ups:1,dual:1,lag:1,rep:68},
  {c:'Gullwing Airlines',t:'GULL',d:['fw','s2','s2','s2','s2','st','st'],mbps:1500,ups:1,dual:1,lag:1,rep:75},
  {c:'Quasar Exchange',t:'QSRX',d:['fw','fw','s2','s2','s2','s2','s2','s2'],mbps:2000,sec:7,ups:1,dual:1,lag:1,rep:82}
];
const ISP=[{n:'1 Gbps fibre',mbps:1000,day:40,up:0},{n:'10 Gbps fibre',mbps:10000,day:150,up:15000},{n:'40 Gbps dual fibre',mbps:40000,day:450,up:60000},{n:'100 Gbps diverse fibre',mbps:100000,day:900,up:120000,req:'fibre100'}];

/* ---------- IP helpers ---------- */
const ip2n=s=>{const p=String(s).split('.');if(p.length!==4)return null;const v=p.map(x=>/^\d{1,3}$/.test(x)?+x:-1);if(v.some(x=>x<0||x>255))return null;return((v[0]*16777216)+(v[1]<<16)+(v[2]<<8)+v[3])>>>0};
const n2ip=n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join('.');
const lenMask=l=>l<=0?0:(0xFFFFFFFF<<(32-l))>>>0;
const mask2len=s=>{const n=ip2n(s);if(n===null)return null;for(let l=0;l<=32;l++)if(lenMask(l)===n)return l;return null};
function subnet(ip,len){const n=typeof ip==='number'?ip:ip2n(ip),m=lenMask(len);const net=(n&m)>>>0,bc=(net|(~m>>>0))>>>0;return{net,bc,first:net+1,last:bc-1,hosts:len>=31?0:bc-net-1,mask:n2ip(m),wild:n2ip((~m)>>>0)}}

/* ---------- Datapedia ---------- */
const GLOSS=[
 ['u','Rack unit (U)','Facility','One rack unit is 1.75 inches (44.45 mm) of vertical space. Kit is sold by height: a 1U server, a 2U server, a 4U storage shelf. A common full-height rack is 42U.'],
 ['rack','19-inch rack','Facility','The standard cabinet width for IT equipment (EIA-310). Servers bolt to rails at the front and back. Air should go in at the front and out at the back.'],
 ['colo','Colocation','Facility','The customer owns the servers and rents space, power, cooling, security and connectivity from you. You provide the building, they bring the kit.'],
 ['dedicated','Dedicated server','Facility','You own the hardware and rent the whole machine to one customer. More money up front, higher rent.'],
 ['tor','Top-of-rack (ToR) switch','Networking','A switch at the top of each rack that the servers in that rack plug into. It uplinks to a bigger core or spine switch.'],
 ['core','Core switch','Networking','The central switch every rack uplinks to. In Hot Aisle it is a Layer 3 switch: it also routes between customer subnets and the internet.'],
 ['spineleaf','Spine and leaf','Networking','A modern data centre design. Every leaf (ToR) switch connects to every spine switch, so any two servers are the same number of hops apart. Hot Aisle uses a simpler core-and-access layout.'],
 ['pdu','PDU','Power','Power Distribution Unit: the power strip inside the rack. Racks often have two, fed from separate A and B supplies.'],
 ['ab','A+B power','Power','Two independent power paths into a rack. Servers with dual power supplies plug into both, so maintenance or a failure on one feed does not drop the server.'],
 ['kw','kW and power density','Power','Power is measured in kilowatts. A typical rack draws a few kW; GPU racks for AI can draw tens of kW. Every watt in becomes heat you must remove.'],
 ['ups','UPS','Power','Uninterruptible Power Supply. Batteries that keep kit running through blips and bridge the gap while generators start. Usually sized for minutes, not hours.'],
 ['gen','Generator','Power','Diesel generators carry the site through long grid outages. They need some seconds to start and stabilise, which is exactly what the UPS covers.'],
 ['n1','N+1 and 2N','Power','N is what you need to carry the load. N+1 adds one spare component. 2N duplicates the whole system. More redundancy, more cost.'],
 ['tier','Tier I–IV','Facility','The Uptime Institute’s classification. Tier I is basic capacity. Tier II adds redundant components. Tier III is concurrently maintainable: any part can be taken down for maintenance without an outage. Tier IV is fault tolerant.'],
 ['pue','PUE','Cooling','Power Usage Effectiveness = total facility power ÷ IT power. 1.0 would mean every watt goes to servers. Recent industry surveys put the average at around 1.5–1.6.'],
 ['crac','CRAC / CRAH','Cooling','Computer Room Air Conditioner (its own refrigeration) or Air Handler (uses chilled water). Both push cold air into the room, often under a raised floor.'],
 ['aisle','Hot aisle / cold aisle','Cooling','Racks are placed front-to-front and back-to-back. Fronts face a cold aisle where cool air is supplied. Backs face a hot aisle where exhaust is collected. Mixing the two wastes cooling.'],
 ['contain','Aisle containment','Cooling','Doors and roofs that seal a hot or cold aisle so exhaust cannot loop round to the intakes. It lowers temperatures and PUE.'],
 ['blank','Blanking panels','Cooling','Plastic or metal plates that fill empty U. Without them, hot exhaust leaks forward through the gaps and gets pulled back into the servers.'],
 ['inlet','Inlet temperature','Cooling','What matters is the air temperature at the server’s front intake. ASHRAE recommends roughly 18–27°C for most IT kit.'],
 ['fire','Fire detection and suppression','Safety','Data halls use very early smoke detection (aspirating systems like VESDA) and clean-agent gas or inert gas suppression that puts out fire without soaking the electronics.'],
 ['sec','Physical security','Safety','CCTV, card access, mantraps, cages and visitor logs. Banks and healthcare customers audit this before they sign.'],
 ['sla','SLA','Operations','Service Level Agreement: what uptime you promise and what you pay back when you miss it.'],
 ['ticket','Trouble ticket','Operations','A customer report of a problem. Good engineers gather symptoms, check each layer from the physical link upwards, fix, then confirm.'],
 ['iac','Automation','Operations','Writing configuration as scripts or templates so it is the same every time. Tools like Ansible push config to hundreds of switches. You learn it by hand first.'],
 ['switch','Ethernet switch','Networking','Forwards frames between ports using MAC addresses. It learns which MAC lives on which port by watching traffic (the MAC address table).'],
 ['mac','MAC address','Networking','A 48-bit hardware address on every network interface, like 0000.cd12.3456. Switches forward on MAC; routers forward on IP.'],
 ['portname','AW+ port names','Networking','On AlliedWare Plus a port is named port1.0.1: stack member 1, module 0, port 1. Ranges are written port1.0.1-1.0.4.'],
 ['vlan','VLAN','Networking','A Virtual LAN splits one switch into separate Layer 2 broadcast domains. Customer A in VLAN 10 cannot see customer B in VLAN 20. IDs run 1–4094; VLAN 1 is the default.'],
 ['access','Access port','Networking','A switch port that belongs to one VLAN and sends frames untagged. Servers plug into access ports.'],
 ['trunk','Trunk port','Networking','A link that carries many VLANs at once by tagging each frame with its VLAN ID. Switch-to-switch links are trunks.'],
 ['dot1q','802.1Q tag','Networking','The IEEE standard for VLAN tagging. A 4-byte tag is inserted into the Ethernet frame; 12 bits of it hold the VLAN ID (hence 4094 usable VLANs).'],
 ['lldp','LLDP','Networking','Link Layer Discovery Protocol (IEEE 802.1AB). Devices announce their name and port to neighbours, so "show lldp neighbors" tells you what is plugged in where.'],
 ['lag','Link aggregation (LAG)','Networking','Bundling several physical links into one logical link for more bandwidth and redundancy. If one member fails, traffic carries on over the others. AW+ calls a static bundle "sa1" and an LACP bundle "po1".'],
 ['lacp','LACP','Networking','Link Aggregation Control Protocol (IEEE 802.3ad, now 802.1AX). Lets both ends negotiate a bundle. Static aggregation skips the negotiation.'],
 ['stp','Spanning tree','Networking','A protocol that stops Layer 2 loops by blocking redundant paths. LAGs are popular because they add redundancy without needing spanning tree to block anything.'],
 ['runcfg','Running vs startup config','Networking','The running-config lives in RAM and changes as you type. The startup-config is saved in flash and loaded at boot. "write memory" copies running to startup. Forget it and a reboot undoes your work.'],
 ['osi','Layer 2 vs Layer 3','IP','Layer 2 (data link) moves frames inside one network using MAC addresses and VLANs. Layer 3 (network) moves packets between networks using IP addresses and routes.'],
 ['ip','IPv4 address','IP','A 32-bit address written as four numbers 0–255, like 10.20.30.40. Private ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) are used inside networks.'],
 ['cidr','Subnet and CIDR','IP','10.20.30.64/26 means the first 26 bits are the network. The rest are hosts. A /26 has 2^(32−26) = 64 addresses: 62 usable, because the first is the network address and the last is broadcast.'],
 ['mask','Subnet mask','IP','The same as the prefix length but written like an address. /24 = 255.255.255.0, /26 = 255.255.255.192, /28 = 255.255.255.240.'],
 ['gw','Default gateway','IP','The router address a server sends traffic to when the destination is outside its own subnet. Usually the first or last usable address in the subnet.'],
 ['svi','SVI (interface vlan)','IP','A Switched Virtual Interface: a routed IP interface for a whole VLAN on a Layer 3 switch. "interface vlan10" with "ip address 10.0.10.1/24" makes the switch the gateway for VLAN 10.'],
 ['route','Routing table','IP','The list of networks a router knows. Connected (C) routes come from its own interfaces. A default route (0.0.0.0/0) catches everything else and points at the internet.'],
 ['ping','Ping','IP','Sends an ICMP echo request and waits for a reply. It proves the whole path works in both directions. "Destination Host Unreachable" means the router has a route but cannot reach the host.'],
 ['bw','Bandwidth','Networking','How much data a link can carry per second: Mbps or Gbps. 1 Gbps = 1000 Mbps. Customers buy a committed amount and you must have the upstream capacity.'],
 ['optic','Optics (SFP)','Networking','Small pluggable transceivers that turn electrical signals into light for fibre. They do fail, which is one reason uplinks come in pairs.'],
 ['btu','BTU/h','Cooling','A unit of heat often used for cooling. 1 kW of IT load produces about 3,412 BTU per hour.'],
 ['loop','Switching loop / broadcast storm','Networking','If two ports on the same VLAN are cabled together, broadcast frames go round and round forever, multiplying each time. The switch melts down. Spanning tree normally blocks the loop; without it, find the cable and shut one end.'],
 ['ddos','DDoS attack','Operations','Distributed Denial of Service: floods of junk traffic from thousands of machines aimed at one target. Options are to absorb it with spare capacity, scrub it through a filtering service, or null-route the victim so the rest of the network survives.'],
 ['dcim','DCIM','Operations','Data Centre Infrastructure Management software. It watches power, cooling, space and assets in one place and warns you before things fail.'],
 ['inrow','In-row cooling','Cooling','Cooling units that sit in the row of racks instead of round the room edge. Short air paths mean they handle dense racks efficiently.'],
 ['liquid','Direct liquid cooling','Cooling','Coolant is piped to cold plates on the CPUs and GPUs, carrying most of the heat away as liquid. Essential for modern AI racks that would overwhelm air cooling.'],
 ['freecool','Free cooling','Cooling','Using cold outside air or water to cool the hall instead of running compressors, whenever the weather allows. A big lever for PUE in the UK climate.'],
 ['liion','Lithium-ion UPS','Power','Li-ion batteries are smaller, lighter, last longer and lose less energy than traditional lead-acid UPS batteries.'],
 ['dr','Demand response','Power','Getting paid by the grid operator to cut your load for a short time when the grid is under stress.'],
 ['iso','ISO/IEC 27001','Operations','The international standard for information security management. Colocation customers often require their provider to be certified, and auditors check physical security, procedures and records.'],
 ['ppm','Planned preventive maintenance','Operations','Servicing equipment on a schedule before it breaks. Cheaper than emergency repairs and far cheaper than outages.'],
 ['wear','MTBF','Operations','Mean Time Between Failures: the average running time before a component fails. As equipment ages without servicing, failures get more likely.']
];
const WIKI=Object.fromEntries(GLOSS.map(g=>[g[0],g]));

/* ---------- Academy lessons ----------
   setup(H) builds the scenario using game helpers; goals are [text, fn(H)] */
const LESSONS=[
{t:'Racks, U and power',nonet:1,sum:'What a rack is, how kit is sized and why power means heat.',
 read:`<p>Servers live in <b>19-inch racks</b>. Height is measured in <b>rack units</b>: 1U is 1.75 inches (44.45 mm). Your racks are 42U; the top 1U holds the switch.</p>
<p>Every watt a server draws turns into heat. A rack’s power draw in <b>kW</b> is also how much heat you have to remove, which is why every rack needs cooling nearby.</p>
<p><b>Your job:</b> build a rack, put a CRAC unit within 2 tiles, then click the rack and install the customer’s kit. Click a server in the elevation drawing to see its details.</p>`,
 setup(H){H.base(20000);H.sign({cust:'Halfpenny Hosting',tag:'HALF',d:['s2','s2','st'],vlan:10,net:{base:'10.0.10.0',len:24,rule:'given'}})},
 goals:[['Place a rack',H=>H.racks().length>0],['Cover every rack with CRAC cooling',H=>H.racks().length&&H.racks().every(r=>H.coolers(r))],['Install the customer’s kit in a rack',H=>H.C(0).rack],['Click a server in the rack elevation',H=>H.flag('elev')],['Keep the rack inlet under 27°C',H=>H.racks().length&&H.racks().every(r=>r.temp<27)&&H.C(0).rack]],
 quiz:[['How tall is one rack unit (1U)?',['1.75 inches (44.45 mm)','1 inch (25.4 mm)','2 inches (50.8 mm)','10 cm'],0,'1U is 1.75 inches. A 42U rack has about 1.87 m of usable mounting height.'],
  ['With nothing else fitted, how many 2U servers fit in a 42U rack?',['21','42','20','84'],0,'42 ÷ 2 = 21. In Hot Aisle the switch takes 1U, so you get 20 plus a spare U.'],
  ['Almost all the electrical power a server uses ends up as…',['Heat','Light','Sound','Charge stored in its battery'],0,'That’s why power and cooling are planned together: 10 kW in means 10 kW of heat out.']]},
{t:'Hot aisle, cold aisle',nonet:1,sum:'Airflow, recirculation, containment and PUE.',
 read:`<p>Servers pull cool air in at the <b>front</b> and blow hot air out of the <b>back</b>. The LED side of each rack on the floor is its front.</p>
<p>These two rows both face south, so the back row blows its exhaust straight into the front row’s intakes. That’s <b>recirculation</b>, and it cooks servers.</p>
<p>Turn the racks so the two rows face <b>each other</b> across a shared <b>cold aisle</b>, with their backs to hot aisles. Select a rack and use the rotate buttons. Press <b>H</b> to see airflow: blue for intake, red for exhaust.</p>
<p>Good airflow also lowers <b>PUE</b> (total power ÷ IT power), because the CRACs work less.</p>`,
 setup(H){H.base(10000);H.put(9,6,'cool');H.put(14,6,'cool');H.put(2,1,'power');
   const kits=[['s2','s2','st'],['s2','st','st'],['s2','s2','s2','s2'],['st','st','s2']];
   [10,11,12,13].forEach((x,i)=>{const r=H.rack(x,5,0);const c=H.sign({cust:'Row A '+(i+1),tag:'RA'+(i+1),d:kits[i],vlan:100+i,net:{base:`10.2.${i}.0`,len:24,rule:'given'}});H.rackIn(c,r)});
   [10,11,12,13].forEach((x,i)=>{const r=H.rack(x,7,0);const c=H.sign({cust:'Row B '+(i+1),tag:'RB'+(i+1),d:kits[3-i],vlan:200+i,net:{base:`10.3.${i}.0`,len:24,rule:'given'}});H.rackIn(c,r)})},
 goals:[['No rack is breathing another rack’s exhaust',H=>H.racks().every(r=>!H.air(r).recirc)],['Form a cold aisle with at least 6 racks facing each other',H=>H.racks().filter(r=>H.air(r).contained).length>=6],['Fit blanking panels to every part-filled rack',H=>H.racks().every(r=>r.blank)],['Every rack inlet below 27°C',H=>H.racks().every(r=>r.temp<27)],['Hall PUE below 1.75',H=>H.fac().pue<1.75]],
 quiz:[['Where do servers take in cooling air?',['At the front','At the back','Through the top','Through the sides'],0,'Front to back is the near-universal convention, which is what makes hot and cold aisles work.'],
  ['What is a cold aisle?',['The aisle between rack fronts, where cool air is supplied','The aisle behind the racks','A corridor outside the data hall','A rack with no servers in it'],0,'Rack fronts face each other across the cold aisle; backs face each other across the hot aisle.'],
  ['A hall has a PUE of 2.0. What does that mean?',['For every 1 kW of IT, another 1 kW goes on cooling and overheads','The servers are running at half speed','There are twice as many CRACs as racks','The UPS is 2 kW'],0,'PUE = total ÷ IT. 2.0 means half the bill is overhead.'],
  ['Why fit blanking panels?',['To stop hot exhaust leaking forward through empty U','To make the rack look tidy for customers','To earth the rack','To hold cables in place'],0,'Gaps let hot air short-circuit straight back to the intakes.']]},
{t:'VLANs and access ports',sum:'Keeping customers apart on a shared switch.',
 read:`<p>Two customers share RACK-1’s switch. A <b>VLAN</b> splits one switch into separate networks so they can’t see each other’s traffic. VLAN IDs run 1–4094; every port starts in VLAN 1.</p>
<p>Servers plug into <b>access ports</b>: one VLAN, frames sent untagged. The uplink and core are already set up for you.</p>
<pre>enable
configure terminal
vlan database
vlan 10 name HALF
vlan 20 name TINR
exit
interface port1.0.1-1.0.2
switchport access vlan 10
exit</pre>
<p>Then do the same for Tin Roof’s ports into VLAN 20. Use <b>show lldp neighbors</b> to see which server is on which port.</p>`,
 setup(H){H.base(5000);H.put(9,5,'cool');const r=H.rack(10,5,0);
   const a=H.sign({cust:'Halfpenny Hosting',tag:'HALF',d:['s1','s1'],vlan:10,net:{base:'10.0.10.0',len:24,rule:'given'}});H.rackIn(a,r);
   const b=H.sign({cust:'Tin Roof Radio',tag:'TINR',d:['s1','s2','s1'],vlan:20,net:{base:'10.0.20.0',len:24,rule:'given'}});H.rackIn(b,r);
   H.cfg(r.id,['en','conf t','int port1.0.24','sw mode trunk','sw trunk allowed vlan all','end','wr']);
   H.cfg('core',['en','conf t','vlan database','vlan 10 name HALF','vlan 20 name TINR','exit','int vlan10','ip address 10.0.10.1/24','int vlan20','ip address 10.0.20.1/24','end','wr']);
   H.select(r);},
 goals:[['Create VLAN 10 and VLAN 20 on rack-1',H=>{const v=H.R(0).sw.run.vlans;return v[10]&&v[20]}],['Halfpenny’s ports untagged in VLAN 10',H=>H.C(0).ports.every(p=>H.port(H.R(0),p).v===10)],['Tin Roof’s ports untagged in VLAN 20',H=>H.C(1).ports.every(p=>H.port(H.R(0),p).v===20)],['Both customers pass every check',H=>!H.iss(0).length&&!H.iss(1).length]],
 quiz:[['What does a VLAN create?',['A separate Layer 2 broadcast domain on shared switches','A faster cable','A backup power circuit','A copy of the running-config'],0,'Traffic in VLAN 10 stays in VLAN 10 unless a router moves it.'],
  ['An access port carries…',['One VLAN, untagged','Every VLAN, tagged','Only VLAN 1','Power over Ethernet only'],0,'The server doesn’t need to know about VLANs at all.'],
  ['Which VLAN are ports in on a brand-new switch?',['VLAN 1','VLAN 0','VLAN 4094','No VLAN'],0,'VLAN 1 is the default and can’t be deleted.'],
  ['What is the range of usable VLAN IDs?',['1–4094','0–255','1–1024','1–65535'],0,'The 802.1Q VLAN field is 12 bits; 0 and 4095 are reserved.']]},
{t:'Trunks and 802.1Q',sum:'Carrying many VLANs between switches.',
 read:`<p>The access side is done, but RACK-1’s uplink (<b>port1.0.24</b>) is still a plain access port in VLAN 1. Customer traffic can’t leave the rack.</p>
<p>Links between switches are <b>trunks</b>. Each frame gets an <b>802.1Q tag</b>: 4 extra bytes holding the VLAN ID, so the switch at the other end knows which VLAN it belongs to.</p>
<pre>interface port1.0.24
switchport mode trunk
switchport trunk allowed vlan add 30</pre>
<p>The VLAN must also exist on the <b>core switch</b> (click the core next to the fibre entry, or use the Network tab). Finally give the core a gateway for the customer. Lesson 6 explains this properly:</p>
<pre>interface vlan30
ip address 10.0.30.1/24</pre>
<p>Then run a <b>packet trace</b> from the Customers tab and watch the packet make it all the way to the server.</p>`,
 setup(H){H.base(5000);H.put(9,5,'cool');const r=H.rack(10,5,0);
   const a=H.sign({cust:'Orbit Cartography',tag:'ORBT',d:['s2','s2'],vlan:30,net:{base:'10.0.30.0',len:24,rule:'given'}});H.rackIn(a,r);
   H.cfg(r.id,['en','conf t','vlan database','vlan 30 name ORBT','exit','int port1.0.1-1.0.2','sw acc vlan 30','end','wr']);H.select(r)},
 goals:[['Make rack-1 port1.0.24 a trunk',H=>H.up(H.R(0)).m==='trunk'],['Allow VLAN 30 on the trunk',H=>{const u=H.up(H.R(0));return u.a==='all'||u.a.includes(30)}],['Create VLAN 30 on core-sw-01',H=>!!H.core().run.vlans[30]],['Give the core its gateway: interface vlan30, 10.0.30.1/24',H=>H.svi(30,'10.0.30.1',24)],['Run a packet trace that reaches the server',H=>H.flag('trace3')]],
 quiz:[['How big is an 802.1Q VLAN tag?',['4 bytes','1 byte','12 bytes','64 bytes'],0,'4 bytes inserted after the source MAC address.'],
  ['What does a trunk port do?',['Carries many VLANs over one link, tagging each frame','Carries power to the rack','Connects a single server','Blocks all broadcast traffic'],0,'Trunks join switches together.'],
  ['Why are tags needed on a trunk?',['So the far switch knows which VLAN each frame belongs to','To encrypt the traffic','To make frames smaller','To set the link speed'],0,'Without a tag, frames from different customers would be indistinguishable.'],
  ['How many bits of the tag hold the VLAN ID?',['12','8','16','32'],0,'2^12 = 4096 values, with 0 and 4095 reserved.']]},
{t:'Running vs startup config',sum:'Why "write memory" is a habit.',
 read:`<p>Everything you type changes the <b>running-config</b>, which lives in RAM. At boot a switch loads its <b>startup-config</b> from flash.</p>
<p>Someone configured this customer perfectly… and never saved. The amber LED on the rack (and a dirty marker on the core) means the running and startup configs differ.</p>
<pre>write memory
! or the long form
copy running-config startup-config</pre>
<p>Save both switches, then press <b>Simulate power cut</b>. If the customer still passes every check after the reboot, you’ve done it.</p>`,
 setup(H){H.base(5000);H.put(9,5,'cool');const r=H.rack(10,5,0);
   const a=H.sign({cust:'Clockwork Couriers',tag:'CLKW',d:['s2','s1'],vlan:40,net:{base:'10.0.40.0',len:24,rule:'given'}});H.rackIn(a,r);
   H.cfg(r.id,['en','conf t','vlan database','vlan 40 name CLKW','exit','int port1.0.1-1.0.2','sw acc vlan 40','int port1.0.24','sw mode trunk','sw trunk allowed vlan add 40','end']);
   H.cfg('core',['en','conf t','vlan database','vlan 40 name CLKW','exit','int vlan40','ip address 10.0.40.1/24','end']);H.select(r)},
 acts:[['Simulate power cut',H=>{H.cut();H.setFlag('cut')}]],
 goals:[['Save rack-1 (running = startup)',H=>!H.dirty(H.R(0).sw)],['Save core-sw-01',H=>!H.dirty(H.core())],['Customer passing checks',H=>!H.iss(0).length],['Survive a power cut with the customer still passing',H=>H.flag('cut')&&!H.iss(0).length]],
 quiz:[['Where does the running-config live?',['RAM','Flash','The core switch','The cloud'],0,'RAM is wiped when the power goes.'],
  ['What does "write memory" do?',['Copies the running-config to the startup-config','Clears the MAC address table','Reboots the switch','Shows the config'],0,'Same as copy running-config startup-config.'],
  ['After a reboot a switch runs…',['Its startup-config','Its last running-config','A blank config','The core switch’s config'],0,'Unsaved changes are gone.']]},
{t:'Subnets and gateways',sum:'CIDR maths, SVIs and routing.',
 read:`<p>Each customer gets an IP <b>subnet</b>. The core switch is their <b>default gateway</b>, using an <b>SVI</b>: a routed interface for a VLAN.</p>
<p><b>Working out a /26:</b> 32 − 26 = 6 host bits → 2⁶ = 64 addresses, in blocks of 64 (0, 64, 128, 192). For 10.60.1.64/26: network 10.60.1.64, first usable .65, last usable .126, broadcast .127.</p>
<pre>interface vlan61
ip address 10.60.1.65/26
! a mask works too: ip address 10.60.1.65 255.255.255.192</pre>
<p>The VLANs and trunks are already done. Work out each gateway from the rule on its contract card. The <b>NetToolkit</b> subnet calculator (top bar) is there to check your maths. Then <b>ping</b> a server in each subnet from the core.</p>`,
 setup(H){H.base(5000);H.put(9,5,'cool');const r=H.rack(10,5,0);
   const a=H.sign({cust:'Lantern Health Records',tag:'LNTN',d:['s2','s2'],vlan:61,net:{base:'10.60.1.64',len:26,rule:'first'}});H.rackIn(a,r);
   const b=H.sign({cust:'Sprocket Bike Co',tag:'SPKT',d:['fw','s1'],vlan:62,net:{base:'10.60.2.32',len:28,rule:'last'}});H.rackIn(b,r);
   H.cfg(r.id,['en','conf t','vlan database','vlan 61 name LNTN','vlan 62 name SPKT','exit','int port1.0.1-1.0.2','sw acc vlan 61','int port1.0.3-1.0.4','sw acc vlan 62','int port1.0.24','sw mode trunk','sw trunk allowed vlan add 61,62','end','wr']);
   H.cfg('core',['en','conf t','vlan database','vlan 61 name LNTN','vlan 62 name SPKT','end','wr']);H.select(r)},
 goals:[['Correct gateway on vlan61 (first usable of 10.60.1.64/26)',H=>H.svi(61,'10.60.1.65',26)],['Correct gateway on vlan62 (last usable of 10.60.2.32/28)',H=>H.svi(62,'10.60.2.46',28)],['Ping a Lantern server from core-sw-01',H=>H.flag('ping'+H.C(0).id)],['Ping a Sprocket server from core-sw-01',H=>H.flag('ping'+H.C(1).id)]],
 quiz:[['How many usable host addresses are in a /26?',['62','64','30','126'],0,'2⁶ = 64, minus network and broadcast = 62.'],
  ['What is the subnet mask for a /28?',['255.255.255.240','255.255.255.248','255.255.255.224','255.255.255.0'],0,'28 ones: the last octet is 11110000 = 240.'],
  ['What does a default gateway do?',['Routes traffic to destinations outside the local subnet','Assigns IP addresses','Stores the startup-config','Translates MAC addresses to names'],0,'Anything not on the local subnet is sent to the gateway.'],
  ['What is the broadcast address of 10.0.0.0/30?',['10.0.0.3','10.0.0.4','10.0.0.255','10.0.0.1'],0,'A /30 has 4 addresses: .0 network, .1 and .2 usable, .3 broadcast.']]},
{t:'Link aggregation',sum:'Two uplinks, one logical link, no single point of failure.',
 read:`<p>Northgate Credit Union is live over a single uplink. If that optic fails, they’re down. Their contract demands a <b>LAG</b>: ports 23 and 24 bundled into one logical link.</p>
<pre>interface port1.0.23-1.0.24
static-channel-group 1
exit
interface sa1
switchport mode trunk
switchport trunk allowed vlan add 70</pre>
<p>Once a port joins a group, its VLAN settings come from the aggregator (<b>sa1</b>), so configure the trunk there. Check with <b>show static-channel-group</b>. Then press <b>Pull port1.0.24’s optic</b>: the customer should stay up over port 23.</p>`,
 setup(H){H.base(5000);H.put(9,5,'cool');H.put(2,1,'ups');const r=H.rack(10,5,0);
   const a=H.sign({cust:'Northgate Credit Union',tag:'NGCU',d:['fw','s2','s2'],vlan:70,lag:1,net:{base:'10.70.0.0',len:24,rule:'given'}});H.rackIn(a,r);
   H.cfg(r.id,['en','conf t','vlan database','vlan 70 name NGCU','exit','int port1.0.1-1.0.3','sw acc vlan 70','int port1.0.24','sw mode trunk','sw trunk allowed vlan add 70','end','wr']);
   H.cfg('core',['en','conf t','vlan database','vlan 70 name NGCU','exit','int vlan70','ip address 10.70.0.1/24','end','wr']);H.select(r)},
 acts:[['Pull port1.0.24’s optic',H=>{H.R(0).optic=false;H.setFlag('pulled')}],['Refit the optic',H=>{H.R(0).optic=true}]],
 goals:[['Ports 23 and 24 in static-channel-group 1',H=>{const p=H.R(0).sw.run.ports;return p[23].g&&p[23].g===p[24].g}],['sa1 trunking VLAN 70',H=>H.lag(H.R(0))&&H.carries(H.up(H.R(0)),70)],['Save rack-1',H=>!H.dirty(H.R(0).sw)],['Customer stays up with port1.0.24’s optic pulled',H=>H.flag('pulled')&&!H.R(0).optic&&!H.iss(0).length]],
 quiz:[['What does a LAG give you?',['More bandwidth and link redundancy','Encryption','A second VLAN','Faster CPU'],0,'Traffic is shared across members; if one fails, the rest carry on.'],
  ['Which standard defines LACP?',['IEEE 802.3ad (now 802.1AX)','IEEE 802.1Q','IEEE 802.11','IEEE 802.1AB'],0,'802.1Q is VLANs, 802.11 is Wi-Fi, 802.1AB is LLDP.'],
  ['Where do you put the VLAN settings for a bundled port?',['On the aggregator (sa1 / po1)','On each member port only','On the core’s VLAN 1','Nowhere, LAGs carry everything'],0,'Members inherit the aggregator’s config.']]},
{t:'Power redundancy',sum:'UPS, generators, A+B feeds and N+1.',
 read:`<p>Ravenscar Biotech needs power that never drops. You have one feed and nothing else.</p>
<p>A <b>UPS</b> catches blips instantly but lasts minutes. A <b>generator</b> takes some seconds to start, then runs for hours; the UPS covers that gap. <b>A+B PDUs</b> on two separate feeds mean maintenance on one feed doesn’t drop the rack.</p>
<p>Build a UPS and a generator that each cover the full load, add a second power feed, then fit A+B PDUs to the rack (Inspect panel). Finally test it: simulate a long grid outage and feed A maintenance.</p>`,
 setup(H){H.base(30000);H.put(9,5,'cool');const r=H.rack(10,5,0);
   const a=H.sign({cust:'Ravenscar Biotech',tag:'RVBT',d:['fw','s2','st'],vlan:80,ups:1,dual:1,net:{base:'10.80.0.0',len:24,rule:'given'}});H.rackIn(a,r);
   H.cfg(r.id,['en','conf t','vlan database','vlan 80 name RVBT','exit','int port1.0.1-1.0.3','sw acc vlan 80','int port1.0.24','sw mode trunk','sw trunk allowed vlan add 80','end','wr']);
   H.cfg('core',['en','conf t','vlan database','vlan 80 name RVBT','exit','int vlan80','ip address 10.80.0.1/24','end','wr']);H.select(r)},
 acts:[['Simulate grid outage',H=>{const ok=H.gridOutage();H.setFlag(ok?'gridok':'gridfail')}],['Simulate feed A maintenance',H=>{const ok=H.feedMaint();H.setFlag(ok?'feedok':'feedfail')}]],
 goals:[['UPS covering the full load',H=>{const f=H.fac();return f.ups>=f.total}],['Generator covering the full load',H=>{const f=H.fac();return f.gen>=f.total}],['Second power feed and A+B PDUs on the rack',H=>H.count('power')>=2&&H.R(0).dual],['Survive a grid outage',H=>H.flag('gridok')],['Survive feed A maintenance',H=>H.flag('feedok')]],
 quiz:[['What is a UPS mainly for in a data centre?',['Bridging blips and the gap until generators take over','Running the site for days','Cooling the batteries','Measuring PUE'],0,'Batteries are expensive; minutes is the usual design.'],
  ['What does N+1 mean?',['One more component than the load needs','Twice the needed capacity','One feed per rack','One spare rack'],0,'If one unit fails, the remaining N can still carry the load.'],
  ['An Uptime Tier III facility is…',['Concurrently maintainable','Fault tolerant','Basic capacity only','Cloud only'],0,'Tier IV is fault tolerant; Tier III lets you maintain any component without an outage.'],
  ['Why give a rack A+B power?',['Dual-PSU servers stay up if one feed or PDU goes down','To double the speed','To halve the electricity bill','To power two racks at once'],0,'Each power supply is on a separate path.']]},
{t:'Troubleshooting',sum:'Diagnose three broken customers from their tickets.',
 read:`<p>The night shift “tidied up” and saved their changes. Three customers have raised tickets in the <b>Tickets</b> tab.</p>
<p>Work methodically, from the bottom of the stack up: Is the link up? Is the port in the right VLAN? Does the trunk carry the VLAN? Is the gateway there?</p>
<pre>show interface brief
show vlan brief
show lldp neighbors
show mac address-table
show running-config</pre>
<p>The <b>packet trace</b> will point at the broken hop, but try finding it with show commands first.</p>`,
 setup(H){H.base(5000);H.put(9,5,'cool');H.put(9,8,'cool');const r=H.rack(10,5,0),r2=H.rack(10,8,2);
   const L=[['Halfpenny Hosting','HALF',['s1','s1'],11,r],['PixelPint Games','PXPT',['s2','s2','s2'],12,r],['Tin Roof Radio','TINR',['s1','s2'],13,r2]];
   L.forEach(([c,t,d,v,rk],i)=>{const k=H.sign({cust:c,tag:t,d,vlan:v,net:{base:`10.9.${v}.0`,len:24,rule:'given'}});H.rackIn(k,rk);k.st='live'});
   H.cfg(r.id,['en','conf t','vlan database','vlan 11 name HALF','vlan 12 name PXPT','exit','int port1.0.1-1.0.2','sw acc vlan 11','int port1.0.3-1.0.5','sw acc vlan 12','int port1.0.24','sw mode trunk','sw trunk allowed vlan add 11,12','end','wr']);
   H.cfg(r2.id,['en','conf t','vlan database','vlan 13 name TINR','exit','int port1.0.1-1.0.2','sw acc vlan 13','int port1.0.24','sw mode trunk','sw trunk allowed vlan add 13','end','wr']);
   H.cfg('core',['en','conf t','vlan database','vlan 11 name HALF','vlan 12 name PXPT','vlan 13 name TINR','exit','int vlan11','ip address 10.9.11.1/24','int vlan12','ip address 10.9.12.1/24','int vlan13','ip address 10.9.13.1/24','end','wr']);
   H.fault(H.C(0),'shut');H.fault(H.C(1),'vlan');H.fault(H.C(2),'trunk')},
 goals:[['Fix Halfpenny Hosting',H=>!H.iss(0).length],['Fix PixelPint Games',H=>!H.iss(1).length],['Fix Tin Roof Radio',H=>!H.iss(2).length],['Save every switch you changed',H=>H.racks().every(r=>!H.dirty(r.sw))&&!H.dirty(H.core())]],
 quiz:[['Which command shows which device is plugged into which port?',['show lldp neighbors','show ip route','write memory','show version'],0,'LLDP neighbours announce their names. show mac address-table helps too.'],
  ['A port shows "admin-down". What happened?',['Someone configured "shutdown" on it','The server has no power','The VLAN is missing','The optic is dirty'],0,'"no shutdown" brings it back.'],
  ['Every customer in one rack drops at once. Where do you look first?',['The shared path: the rack’s uplink or power','Each server’s access port','The customers’ firewalls','The CCTV'],0,'Common symptoms point at a common cause.']]}
];
