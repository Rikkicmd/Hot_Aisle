<p align="center">
  <img src="docs/screenshots/banner.png" alt="Hot Aisle — build a data centre, wire it, keep it alive" width="100%">
</p>

# Hot Aisle

**An indie, pixel-art data centre builder that teaches you how servers, networks and data halls really work.**

Build racks on a raised-floor hall, sign colocation customers, then configure their switches yourself in a real-feeling AlliedWare Plus–style command line. Get the VLANs, trunks, gateways, airflow and power right and the money rolls in. Forget to type `write memory` before a power cut and your customers go dark.

Hot Aisle runs entirely in the browser: plain HTML, CSS and JavaScript, no build step, no server, no dependencies.

> Created by **Rikki Keene** · © 2026 Rikki Keene

---

## Contents

- [Screenshots](#screenshots)
- [Game modes](#game-modes)
- [The Academy: 9 lessons](#the-academy-9-lessons)
- [How the simulation works](#how-the-simulation-works)
- [The switch CLI](#the-switch-cli)
- [Learning tools](#learning-tools)
- [Controls](#controls)
- [Running it](#running-it)
- [Project structure](#project-structure)
- [Credits](#credits)

---

## Screenshots

### The data hall
Two contained cold aisles, CRAC units, three power feeds, UPS, generators, CCTV, access control and fire suppression. The core switch sits next to the carrier's fibre entry.

![Data hall in career mode](docs/screenshots/hall.png)

### Airflow view (press **H**)
Blue chevrons are server intakes (the perforated cold-aisle tiles), red chevrons are hot exhaust. Racks breathing another rack's exhaust go purple and overheat.

![Airflow overlay](docs/screenshots/airflow.png)

### Switch consoles
Multiple console sessions in tabs, here a rack switch and the Layer 3 core: routing table, connected SVIs and a successful ping to a customer server.

![AW+ style console](docs/screenshots/console.png)

### Packet trace
Follow one packet hop by hop from the internet to the customer's server. Each hop explains what the device does with the frame. The trace stops at the first broken hop and says exactly why.

<p align="center"><img src="docs/screenshots/packet-trace.gif" alt="Animated packet trace" width="80%"></p>

| End to end success | Stopped at a broken trunk |
|---|---|
| ![Successful trace](docs/screenshots/packet-trace.png) | ![Failed trace](docs/screenshots/packet-trace-fail.png) |

### Rack inspector and elevation
Inlet temperature, heat vs. allocated cooling, airflow state, U and port usage, saved/unsaved config, LAG status, upgrades (blanking panels, A+B PDUs, optics) and a clickable 42U elevation drawing. Click any server for its port, VLAN, IP, gateway, MAC address and power draw.

![Rack inspector](docs/screenshots/inspector.png)

### Network view
Internet → core → top-of-rack switches → customers, with link health and a one-click trace for every customer.

![Network tab](docs/screenshots/network.png)

### Trouble tickets
Customers report symptoms, not causes. Work out the fault with `show` commands, fix it, and the ticket closes itself. Hints are there if you're stuck.

![Trouble tickets](docs/screenshots/tickets.png)

### Main menu

![Title screen](docs/screenshots/title.png)

---

## Game modes

| Mode | What it is |
|---|---|
| **Career** | Start with £40,000, one power feed and a 1 Gbps fibre line. Sign customers, keep them online, earn reputation and work through 11 goals from *First light* to **Tier IV**. Go below –£15,000 and the bank pulls the plug. |
| **Academy** | 9 hands-on lessons, each a pre-built scenario with a short explanation, objectives the game checks live, and a quiz with explanations. Progress is saved in your browser. |
| **Sandbox** | Unlimited money, every customer available, random events on or off, and buttons to trigger power cuts, grid outages, feed maintenance and config faults whenever you like. |

### Career goals
First light · Cool customer · Growing pains · Belt and braces · Lights stay on · Help desk hero · Six figures · Green hall (PUE ≤ 1.6) · Feeding the GPUs · Five nines-ish · Tier IV

![Goals panel](docs/screenshots/goals.png)

### Customers
15 fictional customers unlock as your reputation grows, from *Halfpenny Hosting* (two 1U servers) to *Kettle.ai* (four GPU nodes, ~13 kW in one rack) and *Quasar Exchange*. Later customers demand:

- a minimum **security score** (CCTV +1, access door +2)
- **UPS** cover for the whole hall load
- **A+B power** on their rack
- a **2-port LAG** uplink
- more **bandwidth** than your fibre plan provides
- a subnet where you must **work out the gateway yourself** ("first usable" or "last usable")

Customers come as **colocation** (they bring the kit) or **dedicated** (you buy the hardware, they pay more rent).

---

## The Academy: 9 lessons

<p align="center"><img src="docs/screenshots/academy-collage.png" alt="Academy lessons and quiz" width="100%"></p>

| # | Lesson | You learn | You do |
|---|---|---|---|
| 1 | **Racks, U and power** | 19-inch racks, rack units (1U = 1.75 in / 44.45 mm), kW and why power = heat | Build a rack, cool it, install kit, inspect a server in the elevation |
| 2 | **Hot aisle, cold aisle** | Front-to-back airflow, recirculation, containment, blanking panels, PUE | Fix a hall where one row blows exhaust into the next |
| 3 | **VLANs and access ports** | Broadcast domains, VLAN 1, VLAN ID range, untagged ports | Separate two customers on one switch |
| 4 | **Trunks and 802.1Q** | Tagging, trunk ports, VLANs end to end | Trunk the uplink, create the VLAN on the core, trace a packet to the server |
| 5 | **Running vs startup config** | RAM vs flash, `write memory` | Save both switches, then survive a simulated power cut |
| 6 | **Subnets and gateways** | CIDR, masks, usable hosts, SVIs, routing | Work out a /26 and a /28 gateway, configure them, ping both |
| 7 | **Link aggregation** | LAGs, LACP vs static, aggregator config | Bundle ports 23–24 into `sa1`, then pull an optic and stay online |
| 8 | **Power redundancy** | UPS, generators, A+B feeds, N+1, Uptime Tiers | Build redundancy, then survive a grid outage and feed maintenance |
| 9 | **Troubleshooting** | Methodical diagnosis from symptoms | Fix three customers broken by the night shift |

| Lesson 2 before | Lesson 2 after |
|---|---|
| ![Recirculating racks](docs/screenshots/lesson-airflow-before.png) | ![Contained cold aisle](docs/screenshots/lesson-airflow-after.png) |

| Lesson 6: subnets and gateways | Lesson 7: link aggregation |
|---|---|
| ![Subnet lesson](docs/screenshots/lesson-subnets.png) | ![LAG lesson](docs/screenshots/lesson-lag.png) |

Every lesson ends with a quiz. Answers are shuffled and each one is explained.

![Quiz](docs/screenshots/quiz.png)

---

## How the simulation works

### Getting a customer live
A customer's service only works when the **whole path** is right:

```
Internet ─ fibre ─ core-sw-01 port1.0.24
                     │  interface vlanX  (customer's gateway)
                     │  port1.0.N        (trunk down to RACK-N, carries VLAN X)
                   rack-N port1.0.24 / sa1 (trunk up to core, carries VLAN X)
                     │  port1.0.a-b      (access ports, untagged VLAN X)
                   customer servers     (powered, under 45 °C)
```

Plus any extras on their contract: security score, UPS, A+B power, LAG, bandwidth.

### Airflow and cooling
- Each rack has a front (the LED side) and a back. Press **R** to rotate before placing, or use the rotate buttons on a placed rack.
- Each CRAC unit shares 14 kW of cooling among racks within 2 tiles, weighted by how much heat each one makes.
- **Recirculation** (intake facing another rack's exhaust) or a **blocked intake** cuts cooling to 60% and adds heat.
- A **contained cold aisle** (fronts facing each other) gives a 15% bonus. Missing **blanking panels** on a part-filled rack costs 10%.
- Over 27 °C is above the ASHRAE recommended range. Over 45 °C, servers shut down. Stay above 52 °C for 3 days and the rack catches fire, unless fire suppression is within 4 tiles.

### Power
- Total facility load = IT load + cooling (which depends on airflow quality) + UPS losses + overheads. Go over your feeds' capacity and the breaker trips.
- **PUE** (total ÷ IT) is shown live in the top bar.
- **Grid blip:** UPS carries you, or every switch reboots.
- **Long grid outage:** UPS bridges the generator start-up. UPS alone runs flat.
- **Feed maintenance:** racks without **A+B PDUs** lose power.
- A power loss reboots switches back to their **startup-config**, so unsaved changes are lost.

### Random events
Grid blips, grid outages, feed maintenance, heatwaves (cooling −30% for 4 days), failed optics and config faults that come in as trouble tickets.

### Automation
Once you've provisioned 5 customers by hand, an **Auto-provision** button appears. It pushes the config for you, then shows the exact script it ran so you can learn from it.

---

## The switch CLI

Every rack has an **HA-24GT** top-of-rack switch (ports 1–22 for kit, 23–24 uplinks). The hall has one **HA-48XC** Layer 3 core. Both use an AlliedWare Plus–style CLI with abbreviations (`conf t`, `sh vl br`, `int`), Tab completion, `?` help, history and Ctrl+Z.

<details>
<summary><b>Supported commands</b></summary>

| Mode | Commands |
|---|---|
| User `>` | `enable`, `show …`, `ping`, `exit` |
| Privileged `#` | `configure terminal`, `show …`, `ping A.B.C.D`, `write memory`, `copy running-config startup-config`, `reload`, `disable` |
| Config | `hostname`, `vlan database`, `interface port1.0.1-1.0.4`, `interface sa1`, `interface vlan10`, `do …`, `end`, `exit` |
| VLAN database | `vlan 10 name ACME`, `vlan 20-22`, `no vlan 10` |
| Interface (port / sa) | `switchport mode access\|trunk`, `switchport access vlan N`, `switchport trunk allowed vlan add\|remove\|all\|none …`, `static-channel-group N`, `description`, `shutdown` |
| Interface (vlan) | `ip address A.B.C.D/LEN` or `ip address A.B.C.D M.M.M.M`, `no ip address`, `shutdown` |

**Show commands:** `running-config`, `startup-config`, `vlan brief`, `interface brief`, `lldp neighbors`, `mac address-table`, `ip interface brief`, `ip route`, `static-channel-group`, `system environment`, `version`

The CLI checks things the way a real switch would: VLANs must exist before use, member ports of an aggregator are configured through the aggregator, gateway addresses can't be the network or broadcast address, and overlapping subnets are rejected.

</details>

**Worked example: Halfpenny Hosting, VLAN 10, ports 1–2, gateway 10.0.10.1/24**

```
! rack-1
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

! core-sw-01
enable
configure terminal
vlan database
vlan 10 name HALF
exit
interface vlan10
ip address 10.0.10.1/24
end
write memory
```

---

## Learning tools

| Datapedia | NetToolkit |
|---|---|
| ![Datapedia](docs/screenshots/datapedia.png) | ![NetToolkit](docs/screenshots/nettoolkit.png) |

- **Datapedia:** 48 plain-English explanations covering facility, power, cooling, networking, IP and operations. Dotted-underlined words anywhere in the game open the matching entry.
- **NetToolkit:** a subnet calculator (network, mask, wildcard, first/last usable, broadcast, host count), a heat and power calculator (kW → BTU/h, amps at 230 V, yearly kWh) and a transfer-time calculator.
- **Manual:** quick-start, worked config, rules of the hall and a command reference.

![Manual](docs/screenshots/manual.png)

---

## Controls

| Key | Action |
|---|---|
| `1`–`9` | Pick a build tool |
| `R` | Rotate the next rack |
| Right-click / `Esc` | Cancel tool, close dialogs |
| `Space` | Pause / resume |
| `H` | Airflow view |
| `` ` `` | Open / close the console |
| `Tab` (console) | Complete a command |
| `↑` `↓` (console) | Command history |
| `Ctrl+Z` (console) | Back to privileged mode |

---

## Running it

There's nothing to install.

**Locally:** download or clone the repo and open `index.html` in a modern browser (Chrome, Edge, Firefox, Safari).

```bash
git clone https://github.com/Rikkicmd/Hot_Aisle.git
cd Hot_Aisle
# open index.html, or serve the folder:
python3 -m http.server 8000   # then visit http://localhost:8000
```

**GitHub Pages:** in the repo go to *Settings → Pages*, set the source to *Deploy from a branch*, choose `main` and `/ (root)`. The game will then be served at `https://rikkicmd.github.io/Hot_Aisle/`.

Fonts (Pixelify Sans, Chakra Petch, VT323) load from Google Fonts. Offline, the game falls back to system fonts and works the same. Saves and Academy progress are stored in your browser's `localStorage`.

---

## Project structure

```
Hot_Aisle/
├── index.html      Layout, styles and script includes
├── data.js         Equipment, customers, Datapedia glossary, Academy lessons and quizzes, IP helpers
├── cli.js          AW+-style CLI engine: parser, config model, show commands, ping, MAC table
├── game.js         Simulation (airflow, power, events, tickets), rendering, UI, Academy, modals
└── docs/
    └── screenshots/  Images used in this README
```

- **Rendering:** a 24 × 14 tile hall drawn on a `<canvas>` at 24 px per tile with hand-coded pixel sprites, scaled up with `image-rendering: pixelated`.
- **Simulation:** one in-game day every 4 seconds at normal speed (×2 and ×4 available). The Academy pauses time but keeps temperatures updating.
- **CLI:** the same engine drives the interactive consoles, the lesson setups and the auto-provisioning scripts.

---

## Credits

**Hot Aisle** was created by **Rikki Keene** · © 2026 Rikki Keene. All rights reserved.

Customer names and the HA-24GT / HA-48XC switches are fictional. The CLI is inspired by Allied Telesis AlliedWare Plus syntax for teaching purposes and is not affiliated with Allied Telesis.
