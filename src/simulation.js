/**
 * @file RocketMind 2D Simulation Renderer & Flight Animation Engine
 * Physically grounded 2D LunarLander visualizer for recorded Gymnasium LunarLander-v3 trajectories.
 * Interpolates smoothly between recorded states while preserving exact physics observations.
 */

export class LanderSimulation {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Object} options
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.options = {
      baseFps: 50, // LunarLander-v3 operates at 50 Hz
      primaryColor: "#38bdf8",
      comparisonColor: "#a78bfa",
      ...options
    };

    // Trajectory datasets
    this.primaryTrajectory = null;
    this.comparisonTrajectory = null;

    // Playback state
    this.isPlaying = false;
    this.speed = 1.0;
    this.currentStepFloat = 0; // Float index for smooth interpolation
    this.maxSteps = 0;
    this.lastTimestamp = null;
    this.animationFrameId = null;

    // Callbacks
    this.onStepChange = options.onStepChange || (() => {});
    this.onPlaybackEnd = options.onPlaybackEnd || (() => {});

    // Pre-generate stars for celestial background
    this.stars = this.generateStars(80);

    // Setup viewport & resize observer
    this.width = 800;
    this.height = 480;
    this.setupResize();
  }

  /**
   * Generates a deterministic starfield.
   */
  generateStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.75, // Stars primarily in upper atmosphere/space
        radius: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.7 + 0.3,
        twinkleSpeed: Math.random() * 0.04 + 0.01,
        phase: Math.random() * Math.PI * 2
      });
    }
    return stars;
  }

  /**
   * Resizes canvas based on device pixel ratio.
   */
  setupResize() {
    const updateSize = () => {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const displayWidth = Math.max(rect.width, 320);
      const displayHeight = Math.max(rect.height || displayWidth * 0.6, 240);

      this.canvas.width = Math.round(displayWidth * dpr);
      this.canvas.height = Math.round(displayHeight * dpr);

      this.width = displayWidth;
      this.height = displayHeight;

      this.render();
    };

    updateSize();
    this.resizeObserver = new ResizeObserver(() => updateSize());
    this.resizeObserver.observe(this.canvas);
  }

  /**
   * Loads primary trajectory.
   * @param {Object} data
   */
  setPrimaryTrajectory(data) {
    this.primaryTrajectory = data;
    this.updateMaxSteps();
    this.currentStepFloat = 0;
    this.render();
    this.notifyStep();
  }

  /**
   * Loads comparison trajectory (for dual flight mode).
   * @param {Object|null} data
   */
  setComparisonTrajectory(data) {
    this.comparisonTrajectory = data;
    this.updateMaxSteps();
    this.render();
    this.notifyStep();
  }

  updateMaxSteps() {
    const pLen = this.primaryTrajectory?.steps?.length || 0;
    const cLen = this.comparisonTrajectory?.steps?.length || 0;
    this.maxSteps = Math.max(pLen, cLen);
  }

  /**
   * Controls
   */
  play() {
    if (this.isPlaying) return;
    if (this.currentStepFloat >= this.maxSteps - 1) {
      this.currentStepFloat = 0;
    }
    this.isPlaying = true;
    this.lastTimestamp = performance.now();
    this.loop();
  }

  pause() {
    this.isPlaying = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.render();
    this.notifyStep();
  }

  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
    return this.isPlaying;
  }

  restart() {
    this.pause();
    this.currentStepFloat = 0;
    this.render();
    this.notifyStep();
  }

  seek(stepIndex) {
    this.currentStepFloat = Math.max(0, Math.min(stepIndex, this.maxSteps - 1));
    this.render();
    this.notifyStep();
  }

  stepForward() {
    this.pause();
    this.seek(Math.floor(this.currentStepFloat) + 1);
  }

  stepBackward() {
    this.pause();
    this.seek(Math.floor(this.currentStepFloat) - 1);
  }

  setSpeed(speed) {
    this.speed = Math.max(0.1, Number(speed) || 1.0);
  }

  /**
   * Main animation loop.
   */
  loop() {
    if (!this.isPlaying) return;

    this.animationFrameId = requestAnimationFrame((now) => {
      const delta = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;

      // Advance step counter based on 50 Hz physics rate and speed multiplier
      const stepDelta = delta * this.options.baseFps * this.speed;
      this.currentStepFloat += stepDelta;

      if (this.currentStepFloat >= this.maxSteps - 1) {
        this.currentStepFloat = this.maxSteps - 1;
        this.pause();
        this.onPlaybackEnd();
      }

      this.render();
      this.notifyStep();

      if (this.isPlaying) {
        this.loop();
      }
    });
  }

  notifyStep() {
    const idx = Math.floor(this.currentStepFloat);
    const pStep = this.primaryTrajectory?.steps?.[Math.min(idx, (this.primaryTrajectory?.steps?.length || 1) - 1)] || null;
    const cStep = this.comparisonTrajectory?.steps?.[Math.min(idx, (this.comparisonTrajectory?.steps?.length || 1) - 1)] || null;
    this.onStepChange(idx, pStep, cStep);
  }

  /**
   * Coordinate transformation from Box2D LunarLander coords to Screen Canvas pixels.
   * Box2D coordinates:
   * x in [-1.0, 1.0] (pad center at 0)
   * y in [0.0, 1.5] (ground at 0)
   */
  toScreenX(x) {
    const scaleX = this.width / 2.3;
    return this.width / 2 + x * scaleX;
  }

  toScreenY(y) {
    const groundY = this.height - 65;
    const scaleY = (this.height - 110) / 1.5;
    return groundY - y * scaleY;
  }

  /**
   * Interpolates step values smoothly.
   */
  interpolateStep(steps, floatIndex) {
    if (!steps || steps.length === 0) return null;
    const i0 = Math.floor(floatIndex);
    const i1 = Math.min(i0 + 1, steps.length - 1);
    const t = floatIndex - i0;

    const s0 = steps[i0];
    const s1 = steps[i1];

    if (!s0) return null;
    if (!s1 || i0 === i1) return s0;

    return {
      step: s0.step,
      x: s0.x + (s1.x - s0.x) * t,
      y: s0.y + (s1.y - s0.y) * t,
      vx: s0.vx + (s1.vx - s0.vx) * t,
      vy: s0.vy + (s1.vy - s0.vy) * t,
      angle: s0.angle + (s1.angle - s0.angle) * t,
      angular_velocity: s0.angular_velocity + (s1.angular_velocity - s0.angular_velocity) * t,
      left_leg_contact: t < 0.5 ? s0.left_leg_contact : s1.left_leg_contact,
      right_leg_contact: t < 0.5 ? s0.right_leg_contact : s1.right_leg_contact,
      action: s0.action,
      reward: s0.reward,
      terminated: s0.terminated,
      truncated: s0.truncated
    };
  }

  /**
   * Master Render Function
   */
  render() {
    const dpr = window.devicePixelRatio || 1;
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Draw Space Environment
    this.drawSky(ctx);

    // 2. Draw Stars & Twinkle
    this.drawStars(ctx);

    // 3. Draw Celestial Body (Earth / Distant Moon)
    this.drawCelestial(ctx);

    // 4. Draw Lunar Terrain & Landing Platform
    this.drawTerrain(ctx);

    // 5. Draw Flight Trajectory Trails
    if (this.comparisonTrajectory) {
      this.drawTrajectoryTrail(ctx, this.comparisonTrajectory.steps, this.options.comparisonColor, true);
    }
    if (this.primaryTrajectory) {
      this.drawTrajectoryTrail(ctx, this.primaryTrajectory.steps, this.options.primaryColor, false);
    }

    // 6. Draw Comparison Lander (Ghost Mode)
    if (this.comparisonTrajectory) {
      const cStep = this.interpolateStep(this.comparisonTrajectory.steps, this.currentStepFloat);
      if (cStep) {
        this.drawLander(ctx, cStep, this.options.comparisonColor, true, "Comparison Pilot");
      }
    }

    // 7. Draw Primary Lander
    if (this.primaryTrajectory) {
      const pStep = this.interpolateStep(this.primaryTrajectory.steps, this.currentStepFloat);
      if (pStep) {
        this.drawLander(ctx, pStep, this.options.primaryColor, false, "Primary Pilot");
      }
    }

    // 8. Draw Grid Overlay & Altitude Marks
    this.drawHUD(ctx);

    ctx.restore();
  }

  /**
   * Sky gradient (deep space to dark horizon).
   */
  drawSky(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, "#030712");
    grad.addColorStop(0.5, "#070e1e");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  /**
   * Starfield with subtle twinkle.
   */
  drawStars(ctx) {
    const now = performance.now() * 0.002;
    for (const star of this.stars) {
      const alpha = star.alpha * (0.6 + 0.4 * Math.sin(now + star.phase));
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(star.x * this.width, star.y * this.height, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Celestial crescent in upper corner.
   */
  drawCelestial(ctx) {
    const cx = this.width * 0.84;
    const cy = this.height * 0.22;
    const r = 28;

    // Distant Earth / planet glow
    const glow = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 2.2);
    glow.addColorStop(0, "rgba(56, 189, 248, 0.2)");
    glow.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Planet body
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Atmosphere crescent rim
    ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.6, Math.PI * 0.4);
    ctx.stroke();
  }

  /**
   * Lunar Terrain with central flat landing pad.
   */
  drawTerrain(ctx) {
    const groundY = this.height - 65;
    const padX1 = this.toScreenX(-0.2);
    const padX2 = this.toScreenX(0.2);

    ctx.save();

    // Lunar ground fill
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    ctx.lineTo(0, groundY + 15);
    ctx.lineTo(this.width * 0.12, groundY + 8);
    ctx.lineTo(this.width * 0.24, groundY + 18);
    ctx.lineTo(padX1, groundY);
    ctx.lineTo(padX2, groundY); // Flat landing platform
    ctx.lineTo(this.width * 0.76, groundY + 14);
    ctx.lineTo(this.width * 0.88, groundY + 6);
    ctx.lineTo(this.width, groundY + 20);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();

    const groundGrad = ctx.createLinearGradient(0, groundY, 0, this.height);
    groundGrad.addColorStop(0, "#1e293b");
    groundGrad.addColorStop(0.3, "#0f172a");
    groundGrad.addColorStop(1, "#090d16");
    ctx.fillStyle = groundGrad;
    ctx.fill();

    // Terrain outline
    ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw Landing Pad Structure
    const padWidth = padX2 - padX1;
    const padY = groundY;

    // Pad foundation block
    ctx.fillStyle = "#334155";
    ctx.fillRect(padX1 - 4, padY, padWidth + 8, 8);

    // Hazard Stripes on Pad Surface
    ctx.save();
    ctx.beginPath();
    ctx.rect(padX1, padY, padWidth, 6);
    ctx.clip();
    const stripeCount = 14;
    const stripeWidth = padWidth / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#f59e0b" : "#1e293b";
      ctx.fillRect(padX1 + i * stripeWidth, padY, stripeWidth, 6);
    }
    ctx.restore();

    // Center Crosshair Marker
    const centerX = this.toScreenX(0);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX, padY - 6);
    ctx.lineTo(centerX, padY + 6);
    ctx.stroke();

    // Pad Boundary Flags
    this.drawPadFlag(ctx, padX1, padY, "L");
    this.drawPadFlag(ctx, padX2, padY, "R");

    // Pad Label
    ctx.font = "9px 'DM Mono', monospace";
    ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
    ctx.textAlign = "center";
    ctx.fillText("TARGET PAD [x = 0.00]", centerX, padY + 22);

    ctx.restore();
  }

  drawPadFlag(ctx, x, y, label) {
    const flagHeight = 18;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - flagHeight);
    ctx.stroke();

    // Flag pennant
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(x, y - flagHeight);
    ctx.lineTo(x + (label === "L" ? -10 : 10), y - flagHeight + 4);
    ctx.lineTo(x, y - flagHeight + 8);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Trajectory breadcrumb trail.
   */
  drawTrajectoryTrail(ctx, steps, color, isDashed = false) {
    if (!steps || steps.length < 2) return;
    const currentMax = Math.min(Math.floor(this.currentStepFloat) + 1, steps.length);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = isDashed ? 1.5 : 2;
    if (isDashed) {
      ctx.setLineDash([4, 4]);
    }

    ctx.beginPath();
    ctx.moveTo(this.toScreenX(steps[0].x), this.toScreenY(steps[0].y));
    for (let i = 1; i < currentMax; i++) {
      ctx.lineTo(this.toScreenX(steps[i].x), this.toScreenY(steps[i].y));
    }
    ctx.stroke();

    // Draw origin point marker
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.toScreenX(steps[0].x), this.toScreenY(steps[0].y), 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws the 2D Rocket Lander Craft.
   */
  drawLander(ctx, step, accentColor, isGhost = false, label = "") {
    const sx = this.toScreenX(step.x);
    const sy = this.toScreenY(step.y);
    const groundY = this.height - 65;

    ctx.save();

    // 1. Draw Altitude Projection & Ground Shadow
    const shadowWidth = Math.max(10, 42 - step.y * 20);
    const shadowAlpha = Math.max(0.1, 0.45 - step.y * 0.28);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sx, groundY + 2, shadowWidth, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vertical altitude guide line
    if (!isGhost && step.y > 0.05) {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.15)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy + 18);
      ctx.lineTo(sx, groundY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Position & Rotate Craft
    ctx.translate(sx, sy);
    // In Box2D LunarLander, angle = 0 is upright, positive angle is counter-clockwise.
    // In Canvas 2D, positive rotation is clockwise. Thus rotation angle is -step.angle.
    ctx.rotate(-step.angle);

    if (isGhost) {
      ctx.globalAlpha = 0.55;
    }

    // 3. Thruster Plumes
    const action = step.action;
    const flicker = 0.85 + Math.random() * 0.3;

    // Main Engine Plume (action === 2)
    if (action === 2) {
      this.drawMainPlume(ctx, flicker);
    }

    // Left Thruster Plume (action === 1)
    if (action === 1) {
      this.drawSidePlume(ctx, "left", flicker);
    }

    // Right Thruster Plume (action === 3)
    if (action === 3) {
      this.drawSidePlume(ctx, "right", flicker);
    }

    // 4. Lander Craft Body
    // Fuselage Capsule
    ctx.fillStyle = isGhost ? "rgba(100, 116, 139, 0.8)" : "#1e293b";
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.8;

    // Main Body Box/Octagon
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.lineTo(12, -14);
    ctx.lineTo(16, 4);
    ctx.lineTo(10, 12);
    ctx.lineTo(-10, 12);
    ctx.lineTo(-16, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nose Cone / Cabin
    ctx.fillStyle = isGhost ? "rgba(71, 85, 105, 0.8)" : "#0f172a";
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(0, -22);
    ctx.lineTo(10, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit Viewport
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(0, -8, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Main Engine Nozzle Bell
    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(6, 12);
    ctx.lineTo(8, 16);
    ctx.lineTo(-8, 16);
    ctx.closePath();
    ctx.fill();

    // 5. Landing Legs & Contact Indicators
    // Left Leg
    this.drawLandingLeg(ctx, -1, step.left_leg_contact, accentColor);
    // Right Leg
    this.drawLandingLeg(ctx, 1, step.right_leg_contact, accentColor);

    // Pilot Tag
    if (label && !isGhost) {
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillStyle = accentColor;
      ctx.textAlign = "center";
      ctx.fillText(label, 0, -26);
    }

    ctx.restore();
  }

  /**
   * Draws landing leg with shock strut and contact foot pad.
   */
  drawLandingLeg(ctx, side, contact, accentColor) {
    const xBase = side * 10;
    const yBase = 8;
    const xFoot = side * 22;
    const yFoot = 20;

    // Strut
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xBase, yBase);
    ctx.lineTo(xFoot, yFoot);
    ctx.stroke();

    // Diagonal brace
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(side * 4, 12);
    ctx.lineTo(side * 16, 15);
    ctx.stroke();

    // Foot Pad
    const isContact = contact > 0.5;
    ctx.fillStyle = isContact ? "#34d399" : "#64748b";
    ctx.strokeStyle = isContact ? "#10b981" : "#475569";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.ellipse(xFoot, yFoot, 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Contact Glow
    if (isContact) {
      ctx.strokeStyle = "rgba(52, 211, 153, 0.7)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(xFoot, yFoot, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /**
   * Main Engine Plume animation.
   */
  drawMainPlume(ctx, flicker) {
    const flameLength = 22 * flicker;
    const grad = ctx.createLinearGradient(0, 16, 0, 16 + flameLength);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.25, "#38bdf8");
    grad.addColorStop(0.6, "#f59e0b");
    grad.addColorStop(1, "rgba(239, 68, 68, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.quadraticCurveTo(0, 16 + flameLength * 1.1, 6, 16);
    ctx.closePath();
    ctx.fill();

    // Outer flame core
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.moveTo(-2.5, 16);
    ctx.lineTo(2.5, 16);
    ctx.lineTo(0, 16 + flameLength * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Side RCS Thruster Plumes.
   */
  drawSidePlume(ctx, side, flicker) {
    const isLeft = side === "left";
    const xBase = isLeft ? -15 : 15;
    const yBase = -2;
    const dir = isLeft ? -1 : 1;
    const plumeLength = 12 * flicker * dir;

    const grad = ctx.createLinearGradient(xBase, yBase, xBase + plumeLength, yBase);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.4, "#38bdf8");
    grad.addColorStop(1, "rgba(56, 189, 248, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(xBase, yBase - 2.5);
    ctx.lineTo(xBase + plumeLength, yBase);
    ctx.lineTo(xBase, yBase + 2.5);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Heads-Up-Display grid overlay and altitude calibration markers.
   */
  drawHUD(ctx) {
    ctx.save();
    ctx.font = "9px 'DM Mono', monospace";
    ctx.fillStyle = "rgba(148, 163, 184, 0.35)";

    // Altitude lines at y = 0.5, 1.0, 1.4
    const altitudes = [0.5, 1.0, 1.4];
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.setLineDash([3, 6]);

    for (const alt of altitudes) {
      const sy = this.toScreenY(alt);
      ctx.beginPath();
      ctx.moveTo(20, sy);
      ctx.lineTo(this.width - 20, sy);
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillText(`ALT ${alt.toFixed(1)}`, 24, sy - 4);
    }

    ctx.restore();
  }

  /**
   * Cleanup
   */
  destroy() {
    this.pause();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }
}
