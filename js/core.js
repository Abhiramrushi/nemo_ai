/* ================================================================
   N.E.M.O. AI — Core Engine
   Three.js 3D Holographic Core + HUD Animation System
   ================================================================ */

(function () {
    'use strict';

    // ===================== CONFIGURATION =====================
    const CONFIG = {
        PARTICLE_COUNT: 1800,
        STAR_COUNT: 2500,
        RING_COUNT: 4,
        BOOT_DURATION: 5000,
        LOG_INTERVAL: 3000,
        METRIC_UPDATE: 2000,
        DATA_STREAM_SPEED: 80,
    };

    // ===================== STATE =====================
    const state = {
        mouse: { x: 0, y: 0, targetX: 0, targetY: 0 },
        clock: new THREE.Clock(),
        scene: null,
        camera: null,
        renderer: null,
        coreGroup: null,
        innerSphere: null,
        icoMain: null,
        icoOuter: null,
        rings: [],
        particles: null,
        stars: null,
        gridHelper: null,
        originalIcoPositions: null,
        originalOuterPositions: null,
        frameCount: 0,
        fpsTime: 0,
        fps: 60,
        booted: false,
    };

    // ===================== BOOT SEQUENCE =====================
    const BOOT_MESSAGES = [
        { msg: 'INITIALIZING QUANTUM CORE PROCESSOR...', pct: 5 },
        { msg: 'LOADING NEURAL NETWORK WEIGHTS v7.2.1...', pct: 12 },
        { msg: 'ESTABLISHING QUANTUM ENTANGLEMENT CHANNELS...', pct: 20 },
        { msg: 'CALIBRATING MULTI-SPECTRUM SENSOR ARRAY...', pct: 28 },
        { msg: 'CONNECTING TO ISRO SATELLITE CONSTELLATION...', pct: 35 },
        { msg: 'INITIALIZING THREAT ASSESSMENT ENGINE...', pct: 42 },
        { msg: 'LOADING GEOSPATIAL INTELLIGENCE DATABASE...', pct: 50 },
        { msg: 'DEPLOYING ENCRYPTION LAYER: AES-512-QUANTUM...', pct: 58 },
        { msg: 'SYNCHRONIZING UAV FLEET COMMAND LINKS...', pct: 65 },
        { msg: 'ACTIVATING BIOMETRIC AUTHENTICATION MODULE...', pct: 72 },
        { msg: 'INITIALIZING HOLOGRAPHIC DISPLAY MATRIX...', pct: 80 },
        { msg: 'RUNNING SYSTEM INTEGRITY VERIFICATION...', pct: 88 },
        { msg: 'ALL SUBSYSTEMS NOMINAL. CORE ONLINE.', pct: 95 },
        { msg: 'N.E.M.O. OPERATIONAL — AWAITING COMMAND', pct: 100 },
    ];

    const LOG_MESSAGES = [
        { tag: 'INFO', cls: 'tag-info', msg: 'Satellite uplink refresh cycle completed' },
        { tag: 'SYS', cls: 'tag-sys', msg: 'Neural inference latency: 0.34ms' },
        { tag: 'OK', cls: 'tag-ok', msg: 'Perimeter sensor grid check: ALL CLEAR' },
        { tag: 'INFO', cls: 'tag-info', msg: 'Quantum random seed regenerated' },
        { tag: 'SYS', cls: 'tag-sys', msg: 'Memory defrag cycle #4721 complete' },
        { tag: 'WARN', cls: 'tag-warn', msg: 'Minor signal latency on node 12-B' },
        { tag: 'OK', cls: 'tag-ok', msg: 'Encrypted comm channel verified' },
        { tag: 'INFO', cls: 'tag-info', msg: 'UAV-07 telemetry sync: nominal' },
        { tag: 'SYS', cls: 'tag-sys', msg: 'Threat model retrained — accuracy 99.7%' },
        { tag: 'OK', cls: 'tag-ok', msg: 'Biometric scan: authorized user confirmed' },
        { tag: 'INFO', cls: 'tag-info', msg: 'RADAR sweep cycle 8842 complete' },
        { tag: 'SYS', cls: 'tag-sys', msg: 'Core temperature stable at 42.3°C' },
        { tag: 'OK', cls: 'tag-ok', msg: 'Firewall intrusion test: PASSED' },
        { tag: 'WARN', cls: 'tag-warn', msg: 'Solar flare advisory: monitoring' },
        { tag: 'INFO', cls: 'tag-info', msg: 'Geospatial index rebuilt (1.2M nodes)' },
        { tag: 'SYS', cls: 'tag-sys', msg: 'Quantum coherence: 99.94%' },
        { tag: 'OK', cls: 'tag-ok', msg: 'All 14 satellites responding' },
        { tag: 'INFO', cls: 'tag-info', msg: 'Drone swarm formation recalculated' },
        { tag: 'SYS', cls: 'tag-sys', msg: 'Power grid draw: 847W nominal' },
        { tag: 'OK', cls: 'tag-ok', msg: 'Data integrity hash verified: SHA-512' },
    ];

    function runBootSequence() {
        const overlay = document.getElementById('boot-overlay');
        const bar = document.getElementById('boot-bar');
        const pct = document.getElementById('boot-percent');
        const log = document.getElementById('boot-log');

        let idx = 0;
        const stepTime = CONFIG.BOOT_DURATION / BOOT_MESSAGES.length;

        const interval = setInterval(() => {
            if (idx >= BOOT_MESSAGES.length) {
                clearInterval(interval);
                setTimeout(() => {
                    overlay.classList.add('fade-out');
                    showMainInterface();
                }, 600);
                return;
            }

            const step = BOOT_MESSAGES[idx];
            bar.style.width = step.pct + '%';
            pct.textContent = step.pct + '%';
            log.textContent = step.msg;

            if (step.pct === 100) {
                log.style.color = '#00ff88';
            }

            idx++;
        }, stepTime);
    }

    function showMainInterface() {
        const main = document.getElementById('main-container');
        main.classList.remove('hidden');
        main.classList.add('visible');

        // Stagger panel reveals
        const panels = document.querySelectorAll('.panel-animate');
        panels.forEach((panel, i) => {
            setTimeout(() => panel.classList.add('visible'), 200 + i * 200);
        });

        // Show reticle
        setTimeout(() => {
            document.getElementById('center-reticle').classList.add('visible');
        }, 800);

        // Show data streams
        setTimeout(() => {
            document.querySelectorAll('.data-stream').forEach(el => el.classList.add('visible'));
        }, 1200);

        state.booted = true;
    }

    // ===================== THREE.JS SCENE =====================
    function initScene() {
        const container = document.getElementById('canvas-container');
        const w = window.innerWidth;
        const h = window.innerHeight;

        // Scene
        state.scene = new THREE.Scene();
        state.scene.fog = new THREE.FogExp2(0x020810, 0.04);

        // Camera
        state.camera = new THREE.PerspectiveCamera(55, w / h, 0.1, 1000);
        state.camera.position.set(0, 0.5, 5.5);

        // Renderer
        state.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
        });
        state.renderer.setSize(w, h);
        state.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        state.renderer.setClearColor(0x020810, 1);
        container.appendChild(state.renderer.domElement);

        // Lights (subtle)
        const ambientLight = new THREE.AmbientLight(0x112244, 0.5);
        state.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0x00f0ff, 1.5, 20);
        pointLight.position.set(0, 0, 0);
        state.scene.add(pointLight);

        createAICore();
        createParticles();
        createStars();
        createGrid();

        // Events
        window.addEventListener('resize', onResize);
        window.addEventListener('mousemove', onMouseMove);
    }

    function createAICore() {
        state.coreGroup = new THREE.Group();

        // Layer 1: Inner glowing sphere
        const innerGeo = new THREE.SphereGeometry(0.28, 32, 32);
        const innerMat = new THREE.MeshBasicMaterial({
            color: 0x00f0ff,
            transparent: true,
            opacity: 0.7,
        });
        state.innerSphere = new THREE.Mesh(innerGeo, innerMat);
        state.coreGroup.add(state.innerSphere);

        // Inner glow shell
        const glowGeo = new THREE.SphereGeometry(0.45, 32, 32);
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0x00aaff,
            transparent: true,
            opacity: 0.12,
            side: THREE.BackSide,
        });
        const glowSphere = new THREE.Mesh(glowGeo, glowMat);
        state.coreGroup.add(glowSphere);

        // Layer 2: Primary wireframe icosahedron
        const icoGeo = new THREE.IcosahedronGeometry(1.0, 2);
        const icoMat = new THREE.MeshBasicMaterial({
            color: 0x00f0ff,
            wireframe: true,
            transparent: true,
            opacity: 0.5,
        });
        state.icoMain = new THREE.Mesh(icoGeo, icoMat);
        state.originalIcoPositions = new Float32Array(icoGeo.attributes.position.array);
        state.coreGroup.add(state.icoMain);

        // Layer 3: Outer wireframe icosahedron
        const outerGeo = new THREE.IcosahedronGeometry(1.6, 1);
        const outerMat = new THREE.MeshBasicMaterial({
            color: 0x0066ff,
            wireframe: true,
            transparent: true,
            opacity: 0.15,
        });
        state.icoOuter = new THREE.Mesh(outerGeo, outerMat);
        state.originalOuterPositions = new Float32Array(outerGeo.attributes.position.array);
        state.coreGroup.add(state.icoOuter);

        // Layer 4: Orbital rings
        for (let i = 0; i < CONFIG.RING_COUNT; i++) {
            const radius = 1.8 + i * 0.35;
            const ringGeo = new THREE.TorusGeometry(radius, 0.008, 6, 128);
            const ringMat = new THREE.MeshBasicMaterial({
                color: i < 2 ? 0x00f0ff : 0x0066ff,
                transparent: true,
                opacity: 0.35 - i * 0.06,
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);

            // Tilted at different angles
            ring.rotation.x = (Math.PI / 4) * i + Math.PI / 6;
            ring.rotation.y = (Math.PI / 5) * i;
            state.rings.push(ring);
            state.coreGroup.add(ring);
        }

        // Layer 5: Edge-glow lines (energy arcs)
        for (let i = 0; i < 6; i++) {
            const curve = new THREE.EllipseCurve(
                0, 0,
                1.3 + Math.random() * 0.5,
                1.3 + Math.random() * 0.5,
                0, Math.PI * 2, false, 0
            );
            const points = curve.getPoints(64);
            const lineGeo = new THREE.BufferGeometry().setFromPoints(
                points.map(p => new THREE.Vector3(p.x, p.y, 0))
            );
            const lineMat = new THREE.LineBasicMaterial({
                color: 0x00f0ff,
                transparent: true,
                opacity: 0.06,
            });
            const line = new THREE.Line(lineGeo, lineMat);
            line.rotation.x = Math.random() * Math.PI;
            line.rotation.y = Math.random() * Math.PI;
            line.rotation.z = Math.random() * Math.PI;
            state.coreGroup.add(line);
        }

        state.scene.add(state.coreGroup);
    }

    function createParticles() {
        const count = CONFIG.PARTICLE_COUNT;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);

        const colorPrime = new THREE.Color(0x00f0ff);
        const colorSec = new THREE.Color(0x0066ff);
        const colorDim = new THREE.Color(0x003355);

        for (let i = 0; i < count; i++) {
            // Distribute in a shell-like sphere
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(Math.random() * 2 - 1);
            const r = 2.5 + Math.random() * 5;

            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);

            // Color variation
            const t = Math.random();
            const col = t < 0.3 ? colorPrime : t < 0.6 ? colorSec : colorDim;
            colors[i * 3] = col.r;
            colors[i * 3 + 1] = col.g;
            colors[i * 3 + 2] = col.b;

            sizes[i] = 0.5 + Math.random() * 2;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const mat = new THREE.PointsMaterial({
            size: 0.025,
            vertexColors: true,
            transparent: true,
            opacity: 0.7,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            sizeAttenuation: true,
        });

        state.particles = new THREE.Points(geo, mat);
        state.scene.add(state.particles);
    }

    function createStars() {
        const count = CONFIG.STAR_COUNT;
        const positions = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 120;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 120;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 120;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            color: 0x445566,
            size: 0.08,
            transparent: true,
            opacity: 0.5,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        state.stars = new THREE.Points(geo, mat);
        state.scene.add(state.stars);
    }

    function createGrid() {
        state.gridHelper = new THREE.GridHelper(60, 60, 0x003344, 0x001118);
        state.gridHelper.position.y = -3.5;
        state.gridHelper.material.transparent = true;
        state.gridHelper.material.opacity = 0.3;
        state.scene.add(state.gridHelper);
    }

    // ===================== ANIMATE =====================
    function animate() {
        requestAnimationFrame(animate);
        if (!state.booted) {
            state.renderer.render(state.scene, state.camera);
            return;
        }

        const time = state.clock.getElapsedTime();
        const delta = state.clock.getDelta();

        // FPS counter
        state.frameCount++;
        if (time - state.fpsTime >= 1) {
            state.fps = state.frameCount;
            state.frameCount = 0;
            state.fpsTime = time;
            const fpsEl = document.getElementById('fps-counter');
            if (fpsEl) fpsEl.textContent = state.fps;
        }

        // ---- Core Animations ----

        // Inner sphere pulse
        const pulseScale = 1 + Math.sin(time * 3) * 0.15;
        state.innerSphere.scale.set(pulseScale, pulseScale, pulseScale);
        state.innerSphere.material.opacity = 0.5 + Math.sin(time * 4) * 0.25;

        // Primary icosahedron rotation + vertex displacement
        state.icoMain.rotation.x += 0.004;
        state.icoMain.rotation.y += 0.006;

        const posArr = state.icoMain.geometry.attributes.position.array;
        const origArr = state.originalIcoPositions;
        for (let i = 0; i < posArr.length; i += 3) {
            const ox = origArr[i], oy = origArr[i + 1], oz = origArr[i + 2];
            const noise = Math.sin(time * 2.5 + ox * 4) *
                Math.cos(time * 1.8 + oy * 4) *
                Math.sin(time * 1.2 + oz * 4) * 0.06;
            const scale = 1 + noise;
            posArr[i] = ox * scale;
            posArr[i + 1] = oy * scale;
            posArr[i + 2] = oz * scale;
        }
        state.icoMain.geometry.attributes.position.needsUpdate = true;

        // Outer icosahedron counter-rotation + subtle morph
        state.icoOuter.rotation.x -= 0.002;
        state.icoOuter.rotation.y -= 0.003;

        const outerArr = state.icoOuter.geometry.attributes.position.array;
        const origOuterArr = state.originalOuterPositions;
        for (let i = 0; i < outerArr.length; i += 3) {
            const ox = origOuterArr[i], oy = origOuterArr[i + 1], oz = origOuterArr[i + 2];
            const noise = Math.sin(time * 1.5 + ox * 3) * 0.03;
            outerArr[i] = ox * (1 + noise);
            outerArr[i + 1] = oy * (1 + noise);
            outerArr[i + 2] = oz * (1 + noise);
        }
        state.icoOuter.geometry.attributes.position.needsUpdate = true;

        // Ring rotation
        state.rings.forEach((ring, i) => {
            const speed = 0.008 * (i + 1);
            const dir = i % 2 === 0 ? 1 : -1;
            ring.rotation.z += speed * dir;
            ring.material.opacity = (0.3 - i * 0.05) + Math.sin(time * 2 + i) * 0.08;
        });

        // Core group gentle sway
        state.coreGroup.rotation.y += 0.001;

        // Particle rotation
        state.particles.rotation.y += 0.0005;
        state.particles.rotation.x += 0.0002;

        // Star twinkle
        state.stars.rotation.y += 0.0001;

        // Camera follow mouse with smooth damping
        state.mouse.x += (state.mouse.targetX - state.mouse.x) * 0.03;
        state.mouse.y += (state.mouse.targetY - state.mouse.y) * 0.03;
        state.camera.position.x = state.mouse.x * 0.8;
        state.camera.position.y = 0.5 + state.mouse.y * 0.4;
        state.camera.lookAt(0, 0, 0);

        state.renderer.render(state.scene, state.camera);
    }

    // ===================== HUD CANVAS SYSTEMS =====================

    // --- RADAR ---
    let radarAngle = 0;
    const radarBlips = [];

    function initRadarBlips() {
        for (let i = 0; i < 6; i++) {
            radarBlips.push({
                angle: Math.random() * Math.PI * 2,
                dist: 0.3 + Math.random() * 0.6,
                alpha: 0.5 + Math.random() * 0.5,
                blinkSpeed: 0.5 + Math.random() * 2,
            });
        }
    }

    function updateRadar() {
        const canvas = document.getElementById('radar-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        const cx = w / 2, cy = h / 2;
        const r = Math.min(cx, cy) - 8;

        ctx.clearRect(0, 0, w, h);

        // Background circles
        for (let i = 1; i <= 4; i++) {
            ctx.beginPath();
            ctx.arc(cx, cy, (r / 4) * i, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0, 240, 255, ${0.06 + i * 0.02})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }

        // Cross lines
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
        ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
        ctx.stroke();

        // Diagonal lines
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.7, cy - r * 0.7); ctx.lineTo(cx + r * 0.7, cy + r * 0.7);
        ctx.moveTo(cx + r * 0.7, cy - r * 0.7); ctx.lineTo(cx - r * 0.7, cy + r * 0.7);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.04)';
        ctx.stroke();

        // Sweep
        radarAngle += 0.025;
        const sweepGrad = ctx.createConicGradient(radarAngle, cx, cy);
        sweepGrad.addColorStop(0, 'rgba(0, 240, 255, 0.25)');
        sweepGrad.addColorStop(0.08, 'rgba(0, 240, 255, 0.05)');
        sweepGrad.addColorStop(0.12, 'transparent');
        sweepGrad.addColorStop(1, 'transparent');

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = sweepGrad;
        ctx.fill();

        // Sweep line
        const sx = cx + Math.cos(radarAngle) * r;
        const sy = cy + Math.sin(radarAngle) * r;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(sx, sy);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Center dot
        ctx.beginPath();
        ctx.arc(cx, cy, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fill();

        // Blips
        const now = performance.now() / 1000;
        radarBlips.forEach(blip => {
            const bx = cx + Math.cos(blip.angle) * blip.dist * r;
            const by = cy + Math.sin(blip.angle) * blip.dist * r;
            const alpha = blip.alpha * (0.5 + Math.sin(now * blip.blinkSpeed) * 0.5);

            ctx.beginPath();
            ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0, 255, 136, ${alpha})`;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(bx, by, 5, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0, 255, 136, ${alpha * 0.3})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
        });

        // Outer ring
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    // --- SPECTRUM ---
    const spectrumBars = 48;
    const spectrumData = new Array(spectrumBars).fill(0);

    function updateSpectrum() {
        const canvas = document.getElementById('spectrum-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;

        ctx.clearRect(0, 0, w, h);

        const barW = (w - spectrumBars) / spectrumBars;
        const now = performance.now() / 1000;

        for (let i = 0; i < spectrumBars; i++) {
            // Generate smooth random target
            const target = (
                Math.sin(now * 2.5 + i * 0.5) * 0.3 +
                Math.sin(now * 4.2 + i * 0.8) * 0.2 +
                Math.sin(now * 1.1 + i * 0.3) * 0.15 +
                0.35
            ) * h;

            spectrumData[i] += (target - spectrumData[i]) * 0.15;

            const barH = Math.max(2, spectrumData[i]);
            const x = i * (barW + 1);

            const grad = ctx.createLinearGradient(0, h, 0, h - barH);
            grad.addColorStop(0, 'rgba(0, 119, 255, 0.8)');
            grad.addColorStop(0.5, 'rgba(0, 240, 255, 0.6)');
            grad.addColorStop(1, 'rgba(0, 240, 255, 0.2)');

            ctx.fillStyle = grad;
            ctx.fillRect(x, h - barH, barW, barH);

            // Top cap
            ctx.fillStyle = '#00f0ff';
            ctx.fillRect(x, h - barH - 1, barW, 1);
        }
    }

    // --- NETWORK GRAPH ---
    const networkData = new Array(120).fill(0.5);

    function updateNetworkGraph() {
        const canvas = document.getElementById('network-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;

        ctx.clearRect(0, 0, w, h);

        // Push new data point
        const now = performance.now() / 1000;
        const newVal = 0.5 +
            Math.sin(now * 1.5) * 0.2 +
            Math.sin(now * 3.7) * 0.1 +
            Math.sin(now * 7.1) * 0.05 +
            (Math.random() - 0.5) * 0.08;

        networkData.push(Math.max(0, Math.min(1, newVal)));
        if (networkData.length > 120) networkData.shift();

        // Grid
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 5; i++) {
            const y = (h / 4) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        // Line
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(0, 240, 255, 0.05)');
        grad.addColorStop(0.5, 'rgba(0, 240, 255, 0.5)');
        grad.addColorStop(1, 'rgba(0, 240, 255, 0.9)');

        ctx.beginPath();
        const step = w / (networkData.length - 1);
        networkData.forEach((val, i) => {
            const x = i * step;
            const y = h - val * h;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Fill under the line
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        const fillGrad = ctx.createLinearGradient(0, 0, 0, h);
        fillGrad.addColorStop(0, 'rgba(0, 240, 255, 0.08)');
        fillGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
        ctx.fillStyle = fillGrad;
        ctx.fill();
    }

    // --- WAVEFORM ---
    function updateWaveform() {
        const canvas = document.getElementById('waveform-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        const cy = h / 2;

        ctx.clearRect(0, 0, w, h);

        // Center line
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(w, cy);
        ctx.stroke();

        const now = performance.now() / 1000;

        ctx.beginPath();
        for (let x = 0; x < w; x++) {
            const t = x / w;
            const val = Math.sin(now * 3 + t * 12) * 0.3 +
                Math.sin(now * 5.5 + t * 20) * 0.15 +
                Math.sin(now * 8 + t * 35) * 0.08 +
                Math.sin(now * 1.2 + t * 6) * 0.2;

            const y = cy + val * (h * 0.4);

            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }

        const waveGrad = ctx.createLinearGradient(0, 0, w, 0);
        waveGrad.addColorStop(0, 'rgba(0, 119, 255, 0.3)');
        waveGrad.addColorStop(0.5, 'rgba(0, 240, 255, 0.7)');
        waveGrad.addColorStop(1, 'rgba(0, 119, 255, 0.3)');
        ctx.strokeStyle = waveGrad;
        ctx.lineWidth = 1.2;
        ctx.stroke();
    }

    // ===================== HUD DATA UPDATES =====================
    function updateTime() {
        const now = new Date();
        const h = String(now.getUTCHours()).padStart(2, '0');
        const m = String(now.getUTCMinutes()).padStart(2, '0');
        const s = String(now.getUTCSeconds()).padStart(2, '0');
        const el = document.getElementById('sys-time');
        if (el) el.textContent = `${h}:${m}:${s}`;
    }

    function updateMetrics() {
        const metrics = [
            { bar: 'cpu-bar', val: 'cpu-val', min: 55, max: 85, suffix: '%' },
            { bar: 'nn-bar', val: 'nn-val', min: 82, max: 98, suffix: '%' },
            { bar: 'mem-bar', val: 'mem-val', min: 40, max: 68, suffix: '%' },
            { bar: 'q-bar', val: 'q-val', min: 90, max: 99, suffix: '%' },
        ];

        metrics.forEach(m => {
            const value = m.min + Math.random() * (m.max - m.min);
            const barEl = document.getElementById(m.bar);
            const valEl = document.getElementById(m.val);
            if (barEl) barEl.style.width = value + '%';
            if (valEl) valEl.textContent = Math.round(value) + m.suffix;
        });

        // Threat level
        const threatVal = Math.random() * 25;
        const threatBar = document.getElementById('threat-bar');
        const threatText = document.getElementById('threat-val');
        if (threatBar) threatBar.style.width = threatVal + '%';
        if (threatText) {
            if (threatVal < 10) { threatText.textContent = 'NONE'; threatText.style.color = '#00ff88'; }
            else if (threatVal < 18) { threatText.textContent = 'LOW'; threatText.style.color = '#00ff88'; }
            else { threatText.textContent = 'MODERATE'; threatText.style.color = '#ffaa00'; }
        }

        // Core temp
        const temp = (41 + Math.random() * 3).toFixed(1);
        const tempEl = document.getElementById('core-temp');
        if (tempEl) tempEl.textContent = `TEMP: ${temp}°C`;
    }

    let logIndex = 0;
    function addLogEntry() {
        const feed = document.getElementById('data-feed');
        if (!feed) return;

        const entry = LOG_MESSAGES[logIndex % LOG_MESSAGES.length];
        logIndex++;

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

        const div = document.createElement('div');
        div.className = 'log-entry';
        div.innerHTML = `<span class="log-time">${timeStr}</span><span class="log-tag ${entry.cls}">${entry.tag}</span>${entry.msg}`;

        feed.appendChild(div);

        // Keep max 50 entries
        while (feed.children.length > 50) {
            feed.removeChild(feed.firstChild);
        }

        feed.scrollTop = feed.scrollHeight;
    }

    // --- DATA STREAMS ---
    function generateStreamData() {
        const chars = '0123456789ABCDEF';
        let str = '';
        for (let i = 0; i < 8; i++) {
            str += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return str;
    }

    function updateDataStreams() {
        const leftStream = document.getElementById('left-stream');
        const rightStream = document.getElementById('right-stream');

        if (leftStream) {
            leftStream.textContent += ' ' + generateStreamData();
            if (leftStream.textContent.length > 2000) {
                leftStream.textContent = leftStream.textContent.substring(1000);
            }
        }

        if (rightStream) {
            rightStream.textContent += ' ' + generateStreamData();
            if (rightStream.textContent.length > 2000) {
                rightStream.textContent = rightStream.textContent.substring(1000);
            }
        }
    }

    // --- Intel value flicker ---
    function updateIntelValues() {
        const satEl = document.getElementById('sat-count');
        const droneEl = document.getElementById('drone-count');
        const sensorEl = document.getElementById('sensor-count');

        if (satEl) satEl.textContent = 12 + Math.floor(Math.random() * 5);
        if (droneEl) droneEl.textContent = 6 + Math.floor(Math.random() * 6);
        if (sensorEl) sensorEl.textContent = 248 + Math.floor(Math.random() * 16);
    }

    // ===================== EVENT HANDLERS =====================
    function onResize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        state.camera.aspect = w / h;
        state.camera.updateProjectionMatrix();
        state.renderer.setSize(w, h);
    }

    function onMouseMove(e) {
        state.mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
        state.mouse.targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
    }

    // ===================== HUD ANIMATION LOOP =====================
    function hudLoop() {
        requestAnimationFrame(hudLoop);
        if (!state.booted) return;

        updateRadar();
        updateSpectrum();
        updateNetworkGraph();
        updateWaveform();
    }

    // ===================== AI INTEGRATION =====================
    let responseTimer = null;

    function showAIResponse(response) {
        const el = document.getElementById('ai-response');
        const textEl = document.getElementById('ai-text');
        const stateLabel = document.getElementById('ai-state-label');
        if (!el || !textEl) return;

        textEl.textContent = response.text;
        if (stateLabel && window.NEMO) {
            stateLabel.textContent = window.NEMO.getState();
        }
        el.classList.add('visible');

        // Auto-hide after duration based on text length
        clearTimeout(responseTimer);
        const duration = Math.max(5000, response.text.length * 50);
        responseTimer = setTimeout(() => el.classList.remove('visible'), duration);
    }

    function addAILogEntry(text) {
        const feed = document.getElementById('data-feed');
        if (!feed) return;
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        const div = document.createElement('div');
        div.className = 'log-entry';
        div.innerHTML = `<span class="log-time">${timeStr}</span><span class="log-tag tag-sys">AI</span>${text.substring(0, 80)}${text.length > 80 ? '...' : ''}`;
        feed.appendChild(div);
        while (feed.children.length > 50) feed.removeChild(feed.firstChild);
        feed.scrollTop = feed.scrollHeight;
    }

    function updateCoreColor(hexColor) {
        const color = new THREE.Color(hexColor);
        if (state.innerSphere) state.innerSphere.material.color.copy(color);
        if (state.icoMain) state.icoMain.material.color.copy(color);
        // Point light
        state.scene.traverse(obj => {
            if (obj.isPointLight) obj.color.copy(color);
        });
    }

    function syncThreatToHUD(level) {
        const bar = document.getElementById('threat-bar');
        const text = document.getElementById('threat-val');
        if (bar) bar.style.width = level + '%';
        if (text) {
            if (level < 10) { text.textContent = 'NONE'; text.style.color = '#00ff88'; }
            else if (level < 30) { text.textContent = 'LOW'; text.style.color = '#00ff88'; }
            else if (level < 55) { text.textContent = 'MODERATE'; text.style.color = '#ffaa00'; }
            else if (level < 75) { text.textContent = 'HIGH'; text.style.color = '#ff6600'; }
            else { text.textContent = 'CRITICAL'; text.style.color = '#ff2244'; }
        }
    }

    function initAIListeners() {
        // Command input
        const input = document.getElementById('cmd-input');
        if (input) {
            input.addEventListener('keydown', async (e) => {
                if (e.key === 'Enter' && input.value.trim()) {
                    const cmd = input.value.trim();
                    input.value = '';
                    if (window.NEMO) {
                        const resp = await window.NEMO.processInput(cmd);
                        showAIResponse(resp);
                        addAILogEntry(resp.text);
                    }
                }
            });
        }

        // Mic button
        const micBtn = document.getElementById('mic-btn');
        if (micBtn) {
            micBtn.addEventListener('click', () => {
                if (window.NEMO) window.NEMO.toggleMic();
            });
        }

        // Settings button
        const settingsBtn = document.getElementById('settings-btn');
        const settingsOverlay = document.getElementById('settings-overlay');
        const settingsClose = document.getElementById('settings-close');
        const settingsSave = document.getElementById('settings-save');

        if (settingsBtn && settingsOverlay) {
            settingsBtn.addEventListener('click', () => {
                settingsOverlay.classList.add('visible');
                // Populate values
                const keyInput = document.getElementById('gemini-key-input');
                if (keyInput && window.NEMO) keyInput.value = window.NEMO.brain.geminiKey || '';
                const memInfo = document.getElementById('memory-info');
                if (memInfo && window.NEMO) memInfo.textContent = `${window.NEMO.memory.conversations.length} interactions stored`;
                const voiceToggle = document.getElementById('voice-toggle');
                if (voiceToggle && window.NEMO) voiceToggle.textContent = window.NEMO.voiceEnabled ? 'ON' : 'OFF';
            });
        }

        if (settingsClose) settingsClose.addEventListener('click', () => settingsOverlay.classList.remove('visible'));
        if (settingsSave) {
            settingsSave.addEventListener('click', () => {
                const keyInput = document.getElementById('gemini-key-input');
                if (keyInput && window.NEMO) window.NEMO.setGeminiKey(keyInput.value.trim());
                settingsOverlay.classList.remove('visible');
            });
        }

        // Voice toggle
        const voiceToggle = document.getElementById('voice-toggle');
        if (voiceToggle) {
            voiceToggle.addEventListener('click', () => {
                if (window.NEMO) {
                    const on = window.NEMO.toggleVoice();
                    voiceToggle.textContent = on ? 'ON' : 'OFF';
                }
            });
        }

        // Memory clear
        const memoryClear = document.getElementById('memory-clear');
        if (memoryClear) {
            memoryClear.addEventListener('click', () => {
                if (window.NEMO) {
                    window.NEMO.memory.clearAll();
                    const memInfo = document.getElementById('memory-info');
                    if (memInfo) memInfo.textContent = '0 interactions stored';
                }
            });
        }

        // Listen for AI events
        window.addEventListener('nemo-state-change', (e) => {
            const { state: aiState, color } = e.detail;
            // Update body class for CSS theme
            document.body.className = document.body.className.replace(/state-\w+/g, '');
            if (aiState !== 'STANDBY') document.body.classList.add('state-' + aiState);
            // Update 3D core color
            updateCoreColor(color.primary);
            // Update command bar state
            const stateText = document.getElementById('cmd-state-text');
            if (stateText) stateText.textContent = aiState;
            // Update sys status
            const sysStatus = document.getElementById('sys-status');
            if (sysStatus) sysStatus.textContent = aiState === 'STANDBY' ? 'OPERATIONAL' : aiState;
        });

        window.addEventListener('nemo-response', (e) => {
            const resp = e.detail;
            if (resp.threatLevel !== undefined) syncThreatToHUD(resp.threatLevel);
            // Update intel values from AI assets
            if (window.NEMO) {
                const assets = window.NEMO.getAssets();
                const sat = document.getElementById('sat-count');
                const drone = document.getElementById('drone-count');
                const sensor = document.getElementById('sensor-count');
                if (sat) sat.textContent = assets.satellites;
                if (drone) drone.textContent = assets.drones;
                if (sensor) sensor.textContent = assets.sensors;
            }
        });

        window.addEventListener('nemo-listening', (e) => {
            const micBtn = document.getElementById('mic-btn');
            if (micBtn) {
                if (e.detail.active) micBtn.classList.add('listening');
                else micBtn.classList.remove('listening');
            }
        });

        window.addEventListener('nemo-interim', (e) => {
            const input = document.getElementById('cmd-input');
            if (input) input.value = e.detail.text;
        });

        window.addEventListener('nemo-speaking', (e) => {
            // Pulse the core faster when AI is speaking
            state.speakingPulse = e.detail.active;
        });
    }

    // ===================== INITIALIZATION =====================
    function init() {
        // Start Three.js scene immediately (renders behind boot overlay)
        initScene();
        initRadarBlips();

        // Start animation loops
        animate();
        hudLoop();

        // Start boot sequence
        runBootSequence();

        // Periodic updates
        setInterval(updateTime, 1000);
        setInterval(updateMetrics, CONFIG.METRIC_UPDATE);
        setInterval(addLogEntry, CONFIG.LOG_INTERVAL);
        setInterval(updateDataStreams, CONFIG.DATA_STREAM_SPEED);
        setInterval(updateIntelValues, 5000);

        // Initial call
        updateTime();

        // Add initial log entries
        setTimeout(() => {
            for (let i = 0; i < 5; i++) {
                setTimeout(() => addLogEntry(), i * 300);
            }
        }, CONFIG.BOOT_DURATION + 1000);

        // Initialize AI integration
        setTimeout(() => initAIListeners(), CONFIG.BOOT_DURATION + 500);
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

