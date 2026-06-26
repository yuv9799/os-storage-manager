import Matter from 'matter-js';
import { TAB_TYPES } from './tabTypes';

const {
  Engine,
  World,
  Bodies,
  Body,
  Composite,
  Events,
  Mouse,
  MouseConstraint,
  Vector,
} = Matter;

export class PhysicsEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.engine = Engine.create({
      gravity: { x: 0, y: 1.5 },
    });
    this.tabBodies = new Map();
    this.particles = [];
    this.selectedBody = null;
    this.animFrameId = null;
    this.mouseConstraint = null;
    this.onSelectionChange = null;
    this.onTabRemoved = null;
    this.gameOverCheck = false;
    this.gameOverTimer = 0;
    this.gameOverThreshold = 0.15;
    this.dangerStartTime = null;
    this.onGameOver = null;
    this.fps = 60;
    this.frameCount = 0;
    this.lastFpsTime = 0;
    this.cpuUsage = 0;
    this.ramUsage = 0;
    this.fanSpeed = 0;
    this.temperature = 35 + Math.random() * 10;
    this.startTime = Date.now();
    this.onResourceUpdate = null;

    this._setupBoundaries();
    this._setupMouse();
    this._setupEvents();
  }

  getDimensions() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    return { width: rect.width * dpr, height: rect.height * dpr, dpr };
  }

  _setupBoundaries() {
    const { width, height } = this.getDimensions();
    const wallThickness = 40;

    this.floor = Bodies.rectangle(width / 2, height + wallThickness / 2, width + 200, wallThickness, {
      isStatic: true,
      label: 'floor',
      friction: 0.3,
      restitution: 0.1,
    });

    this.leftWall = Bodies.rectangle(-wallThickness / 2, height / 2, wallThickness, height * 2, {
      isStatic: true,
      label: 'leftWall',
      friction: 0.2,
      restitution: 0.3,
    });

    this.rightWall = Bodies.rectangle(width + wallThickness / 2, height / 2, wallThickness, height * 2, {
      isStatic: true,
      label: 'rightWall',
      friction: 0.2,
      restitution: 0.3,
    });

    this.ceiling = Bodies.rectangle(width / 2, -wallThickness / 2, width + 200, wallThickness, {
      isStatic: true,
      label: 'ceiling',
      isSensor: true,
    });

    Composite.add(this.engine.world, [this.floor, this.leftWall, this.rightWall, this.ceiling]);
  }

  _setupMouse() {
    const mouse = Mouse.create(this.canvas);
    mouse.pixelRatio = window.devicePixelRatio || 1;

    this.mouseConstraint = MouseConstraint.create(this.engine, {
      mouse,
      constraint: {
        stiffness: 0.2,
        render: { visible: false },
      },
    });

    this.mouseConstraint.collisionFilter.mask = 0x0001;
    Composite.add(this.engine.world, this.mouseConstraint);
  }

  _setupEvents() {
    Events.on(this.mouseConstraint, 'mousedown', (event) => {
      const mouse = this.mouseConstraint.mouse;
      const mousePosition = mouse.position;

      const bodies = Composite.allBodies(this.engine.world);
      let clickedBody = null;

      for (const body of bodies) {
        if (body.isStatic) continue;
        if (Matter.Bounds.contains(body.bounds, mousePosition)) {
          if (Matter.Vertices.contains(body.vertices, mousePosition)) {
            clickedBody = body;
            break;
          }
        }
      }

      if (clickedBody && this.tabBodies.has(clickedBody.id)) {
        this.selectedBody = clickedBody;
      } else {
        this.selectedBody = null;
      }

      if (this.onSelectionChange) {
        this.onSelectionChange(this.selectedBody ? this.tabBodies.get(this.selectedBody.id) : null);
      }
    });
  }

  addTab(tabData) {
    const type = TAB_TYPES[tabData.type.toUpperCase()] || TAB_TYPES.ARTICLE;
    const dim = this.getDimensions();
    const x = dim.width * (0.2 + Math.random() * 0.6);
    const y = -30 - Math.random() * 50;

    let body;
    if (type.shape === 'circle') {
      body = Bodies.circle(x, y, type.radius, {
        restitution: type.restitution,
        friction: type.friction,
        density: type.density,
        label: tabData.id,
        collisionFilter: { group: 0, category: 0x0001, mask: 0x0001 },
      });
    } else {
      body = Bodies.rectangle(x, y, type.width, type.height, {
        restitution: type.restitution,
        friction: type.friction,
        density: type.density,
        label: tabData.id,
        collisionFilter: { group: 0, category: 0x0001, mask: 0x0001 },
      });
    }

    Composite.add(this.engine.world, body);
    this.tabBodies.set(body.id, { tabData, type });
    return body;
  }

  removeBody(body) {
    if (!body) return null;

    const entry = this.tabBodies.get(body.id);
    if (!entry) return null;

    this._createExplosion(body.position.x, body.position.y, entry.type);

    Composite.remove(this.engine.world, body);
    this.tabBodies.delete(body.id);

    if (this.selectedBody === body) {
      this.selectedBody = null;
      if (this.onSelectionChange) this.onSelectionChange(null);
    }

    if (this.onTabRemoved) {
      this.onTabRemoved(entry.tabData.id);
    }

    return entry.tabData;
  }

  removeTabById(tabId) {
    for (const [bodyId, entry] of this.tabBodies) {
      if (entry.tabData.id === tabId) {
        const body = this._findBodyById(bodyId);
        if (body) this.removeBody(body);
        return true;
      }
    }
    return false;
  }

  _findBodyById(bodyId) {
    const bodies = Composite.allBodies(this.engine.world);
    return bodies.find(b => b.id === bodyId) || null;
  }

  _createExplosion(x, y, type) {
    const count = 20 + Math.floor(Math.random() * 15);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 3 + Math.random() * 6;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 0.015 + Math.random() * 0.02,
        size: 2 + Math.random() * 6,
        color: type.color,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.3,
      });
    }
    // Add white flash particles
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        life: 0.5,
        decay: 0.05,
        size: 8 + Math.random() * 4,
        color: '#ffffff',
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.5,
      });
    }
  }

  getSelectedBody() {
    return this.selectedBody;
  }

  getSelectedTab() {
    if (!this.selectedBody) return null;
    return this.tabBodies.get(this.selectedBody.id) || null;
  }

  getAllTabs() {
    const tabs = [];
    for (const [bodyId, entry] of this.tabBodies) {
      tabs.push({ ...entry.tabData, bodyId });
    }
    return tabs;
  }

  getSystemStats() {
    const allTabs = this.getAllTabs();
    let totalMass = 0;
    allTabs.forEach(tab => {
      const type = TAB_TYPES[tab.type.toUpperCase()] || TAB_TYPES.ARTICLE;
      totalMass += type.mass;
    });
    const capacity = 100;
    const cognitiveLoad = Math.min(100, Math.round((totalMass / capacity) * 100));

    return {
      clutterMass: totalMass,
      cognitiveLoad,
      tabCount: allTabs.length,
      fps: Math.round(this.fps),
      cpuUsage: Math.min(100, Math.round(cognitiveLoad * 0.8 + Math.random() * 5)),
      ramUsage: Math.min(100, Math.round(totalMass * 1.2 + Math.random() * 3)),
      fanSpeed: Math.min(100, Math.round(cognitiveLoad * 0.9 + 10)),
      temperature: Math.min(95, Math.round(35 + cognitiveLoad * 0.5 + Math.random() * 5)),
    };
  }

  checkGameOver() {
    const dim = this.getDimensions();
    const dangerY = dim.height * this.gameOverThreshold;

    let anyAbove = false;
    for (const [bodyId, entry] of this.tabBodies) {
      const body = this._findBodyById(bodyId);
      if (body && body.position.y < dangerY) {
        const speed = Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2);
        if (speed < 0.5) {
          anyAbove = true;
          break;
        }
      }
    }

    if (anyAbove) {
      if (!this.dangerStartTime) {
        this.dangerStartTime = Date.now();
      } else if (Date.now() - this.dangerStartTime > 3000) {
        if (this.onGameOver) this.onGameOver();
        return true;
      }
    } else {
      this.dangerStartTime = null;
    }
    return false;
  }

  render(ctx) {
    const dim = this.getDimensions();
    const { width, height, dpr } = dim;
    const w = width / dpr;
    const h = height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear with slight trailing effect for motion blur feel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Draw subtle grid
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.2)';
    ctx.lineWidth = 0.5;
    const gridSize = 50;
    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Draw system resource bars at bottom
    const stats = this.getSystemStats();
    const barY = h - 28;
    const barH = 20;
    const barGap = 8;
    const totalBarWidth = w - 20;

    // CPU Bar
    const cpuWidth = totalBarWidth * 0.31;
    const cpuX = 10;
    this._drawResourceBar(ctx, cpuX, barY, cpuWidth, barH, stats.cpuUsage, '#ef4444', 'CPU', 'rgba(239,68,68,0.08)');

    // RAM Bar
    const ramX = cpuX + cpuWidth + barGap;
    const ramWidth = totalBarWidth * 0.31;
    this._drawResourceBar(ctx, ramX, barY, ramWidth, barH, stats.ramUsage, '#f59e0b', 'RAM', 'rgba(245,158,11,0.08)');

    // Temp Bar
    const tempX = ramX + ramWidth + barGap;
    const tempWidth = totalBarWidth * 0.31;
    this._drawResourceBar(ctx, tempX, barY, tempWidth, barH, Math.min(100, (stats.temperature - 35) * 1.8), '#8b5cf6', 'TEMP', 'rgba(139,92,246,0.08)');

    // Collision pressure indicator (visual feedback for many blocks)
    const collisionCount = Composite.allBodies(this.engine.world).length;
    if (collisionCount > 20) {
      const intensity = Math.min(1, (collisionCount - 20) / 40);
      ctx.fillStyle = `rgba(239, 68, 68, ${intensity * 0.05})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Draw floor as a "taskbar" style area
    ctx.fillStyle = 'rgba(30, 41, 59, 0.6)';
    ctx.fillRect(0, h - 2, w, 2);

    // Draw Event Horizon - THE VOID (danger zone)
    const dangerY = h * this.gameOverThreshold;
    const time = Date.now() / 1000;
    const pulse = Math.sin(time * 3) * 0.4 + 0.6;

    // Void gradient — a cosmic rift in spacetime
    const voidGrad = ctx.createRadialGradient(w / 2, dangerY / 2, 0, w / 2, dangerY / 2, dangerY * 1.5);
    voidGrad.addColorStop(0, 'rgba(180, 0, 255, 0.25)');  // purple singularity core
    voidGrad.addColorStop(0.3, 'rgba(239, 68, 68, 0.12)');
    voidGrad.addColorStop(0.6, 'rgba(239, 68, 68, 0.05)');
    voidGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = voidGrad;
    ctx.fillRect(0, 0, w, dangerY);

    // Rift lightning bolts — random jagged arcs across the void
    ctx.save();
    ctx.globalAlpha = 0.15 + pulse * 0.1;
    for (let i = 0; i < 3; i++) {
      const boltX = (Math.sin(time * 1.7 + i * 4.2) * 0.4 + 0.5) * w;
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1 + Math.random();
      ctx.beginPath();
      ctx.moveTo(boltX, 0);
      let by = 0;
      let bx = boltX;
      while (by < dangerY) {
        bx += (Math.random() - 0.5) * 40;
        by += 10 + Math.random() * 15;
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Pulsing Event Horizon line — the "Rim of the Void"
    ctx.strokeStyle = `rgba(168, 85, 247, ${0.4 + pulse * 0.5})`;
    ctx.lineWidth = 4;
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 20 + pulse * 20;
    ctx.beginPath(); ctx.moveTo(0, dangerY); ctx.lineTo(w, dangerY); ctx.stroke();
    ctx.shadowBlur = 0;

    // Secondary glow line
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.2 + pulse * 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, dangerY - 3); ctx.lineTo(w, dangerY - 3); ctx.stroke();

    // Skull & crossbones markers along the threshold
    ctx.save();
    ctx.globalAlpha = 0.3 + pulse * 0.3;
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const skullCount = 7;
    for (let i = 0; i < skullCount; i++) {
      const sx = ((i + 1) / (skullCount + 1)) * w;
      const float = Math.sin(time * 2 + i * 1.5) * 3;
      ctx.fillStyle = i % 2 === 0 ? '#a855f7' : '#ef4444';
      ctx.fillText('💀', sx, dangerY + float - 14 + (i % 2 === 0 ? 0 : 3));
    }
    ctx.restore();

    // Main event horizon label — animated with fiery glow
    ctx.save();
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 15 + pulse * 15;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.6 + pulse * 0.4})`;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('☠ THE EVENT HORIZON ☠', w - 10, dangerY - 18);

    // Subtitle
    ctx.shadowBlur = 10;
    ctx.fillStyle = `rgba(168, 85, 247, ${0.3 + pulse * 0.3})`;
    ctx.font = '8px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('— singularity collapse zone —', w - 10, dangerY - 6);

    // Particle swallower effect — dots being pulled into the void
    ctx.globalAlpha = 0.1 + pulse * 0.15;
    for (let i = 0; i < 12; i++) {
      const px = (Math.sin(time * 0.5 + i * 1.1) * 0.45 + 0.5) * w;
      const py = dangerY * (0.3 + Math.sin(time * 0.7 + i * 2.3) * 0.2);
      const pSize = 1.5 + pulse * 2;
      ctx.fillStyle = i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#a855f7' : '#fbbf24';
      ctx.beginPath(); ctx.arc(px, py, pSize, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Draw tab bodies
    for (const [bodyId, entry] of this.tabBodies) {
      const body = this._findBodyById(bodyId);
      if (!body) continue;

      const isSelected = this.selectedBody === body;
      const { type } = entry;

      ctx.save();

      // Shadow
      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;

      // Selection glow
      if (isSelected) {
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 25;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;

        // Animated rotating selection ring
        const ringAngle = Date.now() / 1000 * 2;
        ctx.save();
        ctx.translate(body.position.x, body.position.y);
        ctx.rotate(ringAngle);
        if (type.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, type.radius + 6 + Math.sin(Date.now() / 200) * 2, 0, Math.PI * 1.5);
        } else {
          const rx = type.width / 2 + 5 + Math.sin(Date.now() / 200) * 1.5;
          const ry = type.height / 2 + 5 + Math.sin(Date.now() / 200) * 1.5;
          ctx.strokeRect(-rx, -ry, rx * 2, ry * 2);
        }
        ctx.stroke();
        ctx.restore();
        ctx.shadowBlur = 0;
      }

      ctx.translate(body.position.x, body.position.y);
      ctx.rotate(body.angle);

      // Draw body fill
      ctx.fillStyle = type.fillColor;
      ctx.strokeStyle = isSelected ? '#fbbf24' : type.strokeColor;
      ctx.lineWidth = isSelected ? 2.5 : 1.5;

      if (type.shape === 'circle') {
        // Metallic gradient for circles (YouTube)
        const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, type.radius);
        grad.addColorStop(0, 'rgba(255,255,255,0.3)');
        grad.addColorStop(0.5, type.fillColor);
        grad.addColorStop(1, type.strokeColor + '99');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, type.radius, 0, Math.PI * 2); ctx.fill();
        ctx.stroke();
      } else {
        // Rounded rect with gradient
        const grad = ctx.createLinearGradient(-type.width/2, -type.height/2, type.width/2, type.height/2);
        grad.addColorStop(0, type.color + '99');
        grad.addColorStop(0.5, type.fillColor);
        grad.addColorStop(1, type.strokeColor + '66');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(-type.width/2, -type.height/2, type.width, type.height, 5);
        ctx.fill();
        ctx.stroke();
      }

      // Tab icon
      ctx.fillStyle = '#fff';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(type.icon || '📄', 0, -0.5);

      // Memory indicator dot (shows how heavy this tab is)
      if (type.mass > 3) {
        ctx.fillStyle = type.mass > 10 ? '#ef4444' : type.mass > 5 ? '#f59e0b' : '#22c55e';
        ctx.beginPath();
        ctx.arc(type.width/2 - 6, -type.height/2 + 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // Draw memory leak droplets (visual effect when many tabs)
    if (this.tabBodies.size > 10) {
      const leakIntensity = Math.min(1, (this.tabBodies.size - 10) / 30);
      const time = Date.now() / 1000;
      for (let i = 0; i < Math.floor(leakIntensity * 6); i++) {
        const lx = (Math.sin(time + i * 2.7) * 0.4 + 0.5) * w;
        const ly = (Math.sin(time * 0.7 + i * 1.3) * 0.5 + 0.5) * h * 0.7 + h * 0.3;
        const lsize = 2 + leakIntensity * 4;
        ctx.fillStyle = `rgba(239, 68, 68, ${leakIntensity * 0.15})`;
        ctx.beginPath(); ctx.arc(lx, ly, lsize, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Draw particles (explosion effects)
    this._renderParticles(ctx);

    // Draw FPS counter
    ctx.fillStyle = stats.fps < 30 ? '#ef4444' : stats.fps < 50 ? '#f59e0b' : '#22c55e';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`FPS: ${stats.fps}`, 10, 10);

    // Tab count
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Tabs: ${this.tabBodies.size}`, 10, 26);
  }

  _drawResourceBar(ctx, x, y, width, height, value, color, label, bgColor) {
    // Background
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.beginPath(); ctx.roundRect(x, y, width, height, 3); ctx.fill();

    // Fill
    const fillWidth = (value / 100) * (width - 4);
    if (fillWidth > 0) {
      const grad = ctx.createLinearGradient(x, y, x + width, y);
      grad.addColorStop(0, color + '88');
      grad.addColorStop(1, color);
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.roundRect(x + 2, y + 2, fillWidth, height - 4, 2); ctx.fill();
    }

    // Label
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${label} ${value}%`, x + 4, y + height / 2);
  }

  _renderParticles(ctx) {
    const toRemove = [];
    this.particles.forEach((p, index) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= p.decay;
      p.rotation += p.rotSpeed;

      if (p.life <= 0) {
        toRemove.push(index);
        return;
      }

      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      // Draw different particle shapes
      const shape = index % 3;
      if (shape === 0) {
        // Triangle debris
        ctx.beginPath(); ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.6, p.size * 0.4);
        ctx.lineTo(-p.size * 0.6, p.size * 0.4);
        ctx.closePath(); ctx.fill();
      } else if (shape === 1) {
        // Square debris
        ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
      } else {
        // Circle spark
        ctx.beginPath(); ctx.arc(0, 0, p.size/2, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
    });

    for (let i = toRemove.length - 1; i >= 0; i--) {
      this.particles.splice(toRemove[i], 1);
    }
  }

  update() {
    // FPS calculation
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsTime >= 1000) {
      this.fps = this.frameCount * 1000 / (now - this.lastFpsTime);
      this.frameCount = 0;
      this.lastFpsTime = now;
    }

    Engine.update(this.engine, 1000 / 60);
    this.checkGameOver();
  }

  start(canvas) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    const dim = this.getDimensions();

    canvas.width = dim.width;
    canvas.height = dim.height;
    canvas.style.width = dim.width / dim.dpr + 'px';
    canvas.style.height = dim.height / dim.dpr + 'px';

    this._rebuildBoundaries();

    const loop = () => {
      this.update();
      this.render(ctx);
      this.animFrameId = requestAnimationFrame(loop);
    };

    loop();
  }

  _rebuildBoundaries() {
    Composite.remove(this.engine.world, [this.floor, this.leftWall, this.rightWall, this.ceiling]);
    this._setupBoundaries();
  }

  onResize() {
    const dim = this.getDimensions();
    this.canvas.width = dim.width;
    this.canvas.height = dim.height;
    this.canvas.style.width = dim.width / dim.dpr + 'px';
    this.canvas.style.height = dim.height / dim.dpr + 'px';
    this._rebuildBoundaries();
  }

  destroy() {
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    if (this.mouseConstraint) Composite.remove(this.engine.world, this.mouseConstraint);
    Engine.clear(this.engine);
  }

  reset() {
    const bodiesToRemove = [];
    for (const [bodyId] of this.tabBodies) {
      const body = this._findBodyById(bodyId);
      if (body) bodiesToRemove.push(body);
    }
    bodiesToRemove.forEach(b => Composite.remove(this.engine.world, b));
    this.tabBodies.clear();
    this.particles = [];
    this.selectedBody = null;
    this.dangerStartTime = null;
    this.gameOverTimer = 0;
    if (this.onSelectionChange) this.onSelectionChange(null);
  }
}