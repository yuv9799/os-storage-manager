# ☠ Tab-Pocalypse — The Visual Memory Leak Game

> *"Your browser didn't crash... it collapsed into a singularity."*

A chaotic, real-time physics simulation that visualizes browser memory leakage through falling tab bodies, live system metrics, and a progressively glitching UI. Add tabs, watch them pile up, and see your system melt down into an **Event Horizon** singularity collapse.

---

## 🎮 How It Works

1. **Add Tabs** — Open virtual browser tabs (Article, YouTube, Course, Social)
2. **Watch Them Fall** — Each tab is a physics body with mass, restitution, and density
3. **Monitor System Impact** — CPU, RAM, Temperature, Cognitive Load bars tick up in real time
4. **Click to Purge** — Click a tab on the canvas → press "I AM NEVER GOING TO READ THIS" to destroy it
5. **Trigger the Singularity** — If tabs pile up near the 💀 EVENT HORIZON for 3 seconds, the system collapses

## ⚡ Features

### 🧠 Progressive UI Corruption
The UI glitches harder as system load increases:

| Level | Load | What You'll See |
|-------|------|-----------------|
| 0 (Healthy) | <20% | Clean interface |
| 1 (Warning) | 20-50% | Glitched text, subtle jitter |
| 2 (Strain) | 50-80% | Corrupted borders, scrambled text (Täb-Pøcälÿpse), flicker |
| 3 (Critical) | >80% | RGB shift, upside-down text, reversed tab names, full chaos |

### 🌌 Event Horizon Singularity
- Purple cosmic rift with pulsing glow
- Random lightning bolts across the void
- 💀 Skull markers floating along the threshold
- "☠ THE EVENT HORIZON ☠" label with animated fire glow
- Particle swallower effect — dots being consumed by the rift

### 🖥 Live Metrics Dashboard
- Real-time CPU, RAM, Temperature, Cognitive Load bars
- 60-second history chart with 💀 EVENT HORIZON collapse line
- FPS counter & memory pressure indicator

### ☠ Laptop Lifespan Killers Reference
Educational section listing 12 common laptop-damaging habits:
- 🔌 Plugged at 100% constantly
- 🔋 Letting battery reach 0%
- 🌡 Constant overheating (85-100°C)
- 🔇 Blocking air vents
- 💨 Never cleaning cooling system
- ⚡ Low-quality chargers
- 🔴 Frequent hard shutdowns
- 💾 Improper BIOS/firmware updates
- 💿 SSD nearly full (95-100%)
- 📥 Excessive write operations
- ⚡ No surge protection
- 🚨 Ignoring overheating warnings

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/yuv9799/os-storage-manager.git

# Install dependencies
cd os-storage-manager && npm install

# Start the development server
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🛠 Built With

- **React 19** — UI framework
- **Matter.js** — 2D physics engine
- **Tailwind CSS** — Utility-first styling
- **HTML5 Canvas** — Custom rendering with particle effects

## 📦 Project Structure

```
tab-pocalypse/
├── public/
│   └── index.html          # HTML shell
├── src/
│   ├── App.js              # Main React app with glitch UI
│   ├── physicsEngine.js    # Matter.js physics + canvas rendering
│   ├── SystemChart.js      # 60s live metrics chart
│   ├── tabTypes.js         # Tab type configurations
│   ├── index.js            # React entry point
│   └── index.css           # Glitch animations + global styles
├── package.json
├── tailwind.config.js
└── postcss.config.js
```

## 🤝 Contributing

Found a bug? Want to add more tab types or glitch effects? PRs welcome!

## 📄 License

ISC