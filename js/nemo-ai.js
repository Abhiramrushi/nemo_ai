/* ================================================================
   N.E.M.O. AI BRAIN — Tactical Intelligence Engine
   Memory • Intent Recognition • State Machine • Voice I/O
   ================================================================ */
(function () {
    'use strict';

    // ==================== MEMORY SYSTEM ====================
    class NEMOMemory {
        constructor() {
            this.conversations = [];
            this.missionLog = [];
            this.threatHistory = [];
            this.knowledge = {};
            this.commandFrequency = {};
            this.sessionStart = Date.now();
            this.load();
        }

        addConversation(input, response, intent) {
            this.conversations.push({
                time: Date.now(),
                input,
                response: response.text,
                intent,
                state: response.newState || null
            });
            this.commandFrequency[intent] = (this.commandFrequency[intent] || 0) + 1;
            if (this.conversations.length > 100) this.conversations.shift();
            this.save();
        }

        addThreat(threat) {
            this.threatHistory.push({ ...threat, time: Date.now() });
            if (this.threatHistory.length > 50) this.threatHistory.shift();
            this.save();
        }

        addMissionEvent(event) {
            this.missionLog.push({ ...event, time: Date.now() });
            if (this.missionLog.length > 200) this.missionLog.shift();
            this.save();
        }

        remember(key, value) {
            this.knowledge[key.toLowerCase().trim()] = { value, time: Date.now() };
            this.save();
        }

        recall(key) {
            return this.knowledge[key.toLowerCase().trim()] || null;
        }

        getRecentConversations(n) {
            return this.conversations.slice(-n);
        }

        getLastIntent() {
            if (this.conversations.length === 0) return null;
            return this.conversations[this.conversations.length - 1].intent;
        }

        getSessionDuration() {
            return Math.floor((Date.now() - this.sessionStart) / 1000);
        }

        clearAll() {
            this.conversations = [];
            this.missionLog = [];
            this.threatHistory = [];
            this.knowledge = {};
            this.commandFrequency = {};
            this.save();
        }

        save() {
            try {
                localStorage.setItem('nemo_memory', JSON.stringify({
                    conversations: this.conversations,
                    missionLog: this.missionLog,
                    threatHistory: this.threatHistory,
                    knowledge: this.knowledge,
                    commandFrequency: this.commandFrequency,
                }));
            } catch (e) { /* quota exceeded — silent fail */ }
        }

        load() {
            try {
                const raw = localStorage.getItem('nemo_memory');
                if (raw) {
                    const d = JSON.parse(raw);
                    this.conversations = d.conversations || [];
                    this.missionLog = d.missionLog || [];
                    this.threatHistory = d.threatHistory || [];
                    this.knowledge = d.knowledge || {};
                    this.commandFrequency = d.commandFrequency || {};
                }
            } catch (e) { /* corrupt data — start fresh */ }
        }
    }

    // ==================== INTENT ENGINE ====================
    const INTENTS = [
        { id: 'greeting',       p: [/\b(hello|hi|hey|greetings?)\b/i, /\bgood\s+(morning|afternoon|evening)\b/i, /\bwake\s*up\b/i] },
        { id: 'identity',       p: [/\b(who|what)\s+(are|is)\s+(you|nemo)\b/i, /\byour\s+name\b/i, /\bidentif/i] },
        { id: 'status',         p: [/\b(status|sitrep|sit\s*rep)\b/i, /\breport\b/i, /\boverview\b/i, /\bsituation\b/i] },
        { id: 'threatScan',     p: [/\bscan\b/i, /\bsweep\b/i, /\bdetect\b/i, /\bperimeter\b/i, /\b(check|monitor).*(threat|danger|hostile)/i] },
        { id: 'threatAssess',   p: [/\bthreat\s*(level|assess|analy)/i, /\brisk/i, /\bhow\s+(safe|dangerous)/i] },
        { id: 'combatMode',     p: [/\bcombat/i, /\bengage\b/i, /\bweapons?\s*(hot|free|online)/i, /\bbattle\s*mode/i] },
        { id: 'alertRaise',     p: [/\braise\s*(the\s*)?alert/i, /\bred\s*alert/i, /\byellow\s*alert/i, /\bgo\s*to\s*alert/i] },
        { id: 'standDown',      p: [/\bstand\s*down/i, /\bat\s*ease/i, /\bnormal\s*mode/i, /\brelax/i, /\bgreen\b/i] },
        { id: 'lockdown',       p: [/\block\s*down/i, /\bsecure\s*(the)?\s*(base|facility|perimeter)/i, /\bseal/i] },
        { id: 'stealth',        p: [/\bstealth/i, /\bgo\s*(silent|dark|covert)/i, /\bsilent\s*running/i, /\bcloak/i] },
        { id: 'deployDrones',   p: [/\bdeploy.*(drone|uav)/i, /\blaunch.*(drone|uav)/i, /\bdrone.*(deploy|launch)/i] },
        { id: 'satellite',      p: [/\bsatellite/i, /\borbit/i, /\boverhead/i] },
        { id: 'intel',          p: [/\bintel/i, /\bbrief\s*(me|us)/i, /\bwhat\s*do\s*(you|we)\s*know/i] },
        { id: 'analyze',        p: [/\banalyz/i, /\bcalculat/i, /\bpredict/i, /\bforecast/i, /\bestimate/i] },
        { id: 'remember',       p: [/\bremember\b/i, /\b(save|store|note|record)\s*(this|that)/i, /\bmake\s*a?\s*note/i] },
        { id: 'recall',         p: [/\brecall\b/i, /\bhistory\b/i, /\bmemory/i, /\blast\s*(command|order|mission)/i, /\bwhat\s*did\s*(i|we)/i] },
        { id: 'forget',         p: [/\bforget/i, /\b(clear|wipe|erase|purge)\s*(memory|data|history)/i, /\breset\s*(memory|brain)/i] },
        { id: 'systemCheck',    p: [/\bdiagnostic/i, /\bsystem\s*(check|health|status)/i, /\bhardware/i, /\brun\s*diagnostic/i] },
        { id: 'comms',          p: [/\b(open|establish)\s*comms?/i, /\bradio/i, /\btransmit/i, /\bbroadcast/i, /\bhail\b/i] },
        { id: 'environment',    p: [/\bweather/i, /\btemperature\b/i, /\bterrain/i, /\bvisibility/i, /\bwind/i] },
        { id: 'navigate',       p: [/\bnavigate/i, /\b(go|head|move)\s*to/i, /\bcoordinate/i, /\bwaypoint/i, /\broute/i] },
        { id: 'emergency',      p: [/\bemergency/i, /\bmayday/i, /\bcode\s*red/i, /\bsos\b/i, /\bunder\s*(attack|fire)/i, /\bman\s*down/i] },
        { id: 'mission',        p: [/\bmission/i, /\bobjective/i, /\boperation\b/i, /\btask\b/i] },
        { id: 'time',           p: [/\bwhat\s*time/i, /\bcurrent\s*time/i, /\btime\s*check/i] },
        { id: 'help',           p: [/\bhelp\b/i, /\bcommands?\b/i, /\bwhat\s*can\s*you\s*(do|say)/i, /\bcapabilit/i] },
        { id: 'thanks',         p: [/\bthan(k|ks|x)\b/i, /\bappreciate/i, /\bgood\s*job/i, /\bwell\s*done/i] },
    ];

    function classifyIntent(text) {
        for (const intent of INTENTS) {
            for (const pat of intent.p) {
                if (pat.test(text)) return intent.id;
            }
        }
        return 'unknown';
    }

    // ==================== TACTICAL BRAIN ====================
    const STATES = ['STANDBY', 'PATROL', 'ALERT', 'COMBAT', 'EMERGENCY'];
    const STATE_COLORS = {
        STANDBY:   { primary: '#00f0ff', label: 'STANDBY' },
        PATROL:    { primary: '#00ff88', label: 'PATROL' },
        ALERT:     { primary: '#ffaa00', label: 'ALERT' },
        COMBAT:    { primary: '#ff2244', label: 'COMBAT' },
        EMERGENCY: { primary: '#ff0044', label: 'EMERGENCY' },
    };

    class NEMOBrain {
        constructor(memory) {
            this.memory = memory;
            this.state = 'STANDBY';
            this.threatLevel = 5;
            this.lastContext = null;
            this.missionActive = false;
            this.missionName = null;
            this.assets = { satellites: 14, drones: 8, sensors: 256, uplink: true };
            this.geminiKey = localStorage.getItem('nemo_gemini_key') || '';
        }

        async process(input) {
            const text = input.trim();
            if (!text) return this._r('Awaiting command, Commander.');

            const intent = classifyIntent(text);
            let response;

            // Try Gemini API if key is available
            if (this.geminiKey) {
                try {
                    response = await this._queryGemini(text, intent);
                } catch (e) {
                    response = this._handleLocal(intent, text);
                }
            } else {
                response = this._handleLocal(intent, text);
            }

            this.lastContext = intent;
            this.memory.addConversation(text, response, intent);
            this.memory.addMissionEvent({ type: 'command', intent, text: response.text });

            // Dispatch state change event for HUD
            window.dispatchEvent(new CustomEvent('nemo-response', { detail: response }));
            if (response.newState && response.newState !== this.state) {
                this.state = response.newState;
                window.dispatchEvent(new CustomEvent('nemo-state-change', {
                    detail: { state: this.state, color: STATE_COLORS[this.state] }
                }));
            }
            if (response.threatLevel !== undefined) {
                this.threatLevel = response.threatLevel;
            }

            return response;
        }

        _handleLocal(intent, text) {
            const handlers = {
                greeting:      () => this._greeting(),
                identity:      () => this._identity(),
                status:        () => this._status(),
                threatScan:    () => this._threatScan(),
                threatAssess:  () => this._threatAssess(),
                combatMode:    () => this._combatMode(),
                alertRaise:    () => this._alertRaise(),
                standDown:     () => this._standDown(),
                lockdown:      () => this._lockdown(),
                stealth:       () => this._stealth(),
                deployDrones:  () => this._deployDrones(),
                satellite:     () => this._satellite(),
                intel:         () => this._intel(),
                analyze:       () => this._analyze(text),
                remember:      () => this._remember(text),
                recall:        () => this._recall(text),
                forget:        () => this._forget(),
                systemCheck:   () => this._systemCheck(),
                comms:         () => this._comms(),
                environment:   () => this._environment(),
                navigate:      () => this._navigate(text),
                emergency:     () => this._emergency(),
                mission:       () => this._mission(text),
                time:          () => this._time(),
                help:          () => this._help(),
                thanks:        () => this._thanks(),
                unknown:       () => this._unknown(text),
            };
            return (handlers[intent] || handlers.unknown)();
        }

        // ---------- Response Helpers ----------
        _r(text, opts = {}) {
            return {
                text,
                speech: opts.speech || text,
                newState: opts.state || null,
                threatLevel: opts.threat,
                action: opts.action || null,
                timestamp: Date.now(),
            };
        }

        _pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

        // ---------- Command Handlers ----------
        _greeting() {
            const greetings = {
                STANDBY: [
                    'Commander, N.E.M.O. online and operational. All systems nominal. Awaiting your orders.',
                    'Good to see you, Commander. 14 satellites tracking, 8 UAVs on standby. Ready for tasking.',
                ],
                PATROL: ['Commander. Patrol mode active. All sectors quiet. What are your orders?'],
                ALERT: ['Commander, alert status active. Enhanced monitoring online. Awaiting directives.'],
                COMBAT: ['Commander! Combat ops active — make it quick. What do you need?'],
                EMERGENCY: ['Commander! Emergency protocols engaged! Awaiting critical orders!'],
            };
            return this._r(this._pick(greetings[this.state] || greetings.STANDBY));
        }

        _identity() {
            return this._r(
                'I am N.E.M.O. — Neural Enhanced Mission Orchestrator. ' +
                'Version 7.2.1, developed by DRDO for strategic defense operations. ' +
                'I provide real-time threat assessment, tactical analysis, and mission coordination. ' +
                `Currently operating in ${this.state} mode with ${this.assets.satellites} satellites, ` +
                `${this.assets.drones} UAVs, and ${this.assets.sensors} ground sensors under my command.`
            );
        }

        _status() {
            const dur = this.memory.getSessionDuration();
            const min = Math.floor(dur / 60);
            const sec = dur % 60;
            return this._r(
                `SITREP — State: ${this.state} | Threat Level: ${this.threatLevel}% | ` +
                `Assets: ${this.assets.satellites} SATs, ${this.assets.drones} UAVs, ${this.assets.sensors} sensors | ` +
                `Uplink: ${this.assets.uplink ? 'ACTIVE' : 'DOWN'} | ` +
                `Session: ${min}m ${sec}s | Memory: ${this.memory.conversations.length} interactions logged. ` +
                'All subsystems nominal.',
                { action: 'status' }
            );
        }

        _threatScan() {
            const detected = Math.random() > 0.7;
            if (detected) {
                const threats = [
                    'Anomalous RF signature detected bearing 045°, range 2.4km. Classifying...',
                    'Unidentified aerial contact at vector 270°, altitude 800m. Tracking initiated.',
                    'Perimeter sensor 14-B reports motion anomaly. Deploying recon drone.',
                    'Encrypted transmission intercepted on frequency 147.3 MHz. Decrypting...',
                ];
                const t = this._pick(threats);
                const newThreat = Math.min(this.threatLevel + 15, 80);
                this.memory.addThreat({ type: 'scan', description: t });
                return this._r(
                    `⚠ SCAN RESULT: ${t} Recommend elevating to ALERT status. Threat level adjusted to ${newThreat}%.`,
                    { threat: newThreat, state: this.state === 'STANDBY' ? 'PATROL' : this.state, action: 'scan' }
                );
            }
            return this._r(
                'Perimeter scan complete. All 360° sectors clear. No hostile signatures detected. ' +
                `${this.assets.sensors} sensors reporting nominal. Threat level: ${this.threatLevel}%.`,
                { action: 'scan', threat: Math.max(this.threatLevel - 3, 0) }
            );
        }

        _threatAssess() {
            const levels = [
                { max: 15, label: 'MINIMAL', desc: 'No credible threats identified. Operating environment secure.' },
                { max: 35, label: 'LOW', desc: 'Minor anomalies detected but no confirmed threats. Standard monitoring.' },
                { max: 55, label: 'MODERATE', desc: 'Potential threats identified. Enhanced surveillance recommended.' },
                { max: 75, label: 'HIGH', desc: 'Confirmed hostile activity in area. Combat readiness advised.' },
                { max: 100, label: 'CRITICAL', desc: 'Imminent threat. Immediate defensive action required.' },
            ];
            const lv = levels.find(l => this.threatLevel <= l.max) || levels[4];
            return this._r(
                `THREAT ASSESSMENT — Level: ${this.threatLevel}% (${lv.label}). ${lv.desc} ` +
                `Recent threats logged: ${this.memory.threatHistory.length}. ` +
                `Recommendation: ${this.threatLevel > 50 ? 'Elevate to COMBAT mode.' : 'Maintain current posture.'}`,
                { action: 'assess' }
            );
        }

        _combatMode() {
            this.assets.drones = Math.min(this.assets.drones + 2, 12);
            return this._r(
                '🔴 COMBAT MODE ACTIVATED. All weapons systems online. Defensive countermeasures engaged. ' +
                `UAV fleet expanded to ${this.assets.drones} units — deploying to combat grid. ` +
                'Sensor sensitivity increased 300%. Fire control standing by. Awaiting engagement orders, Commander.',
                { state: 'COMBAT', threat: Math.max(this.threatLevel, 60), action: 'combat' }
            );
        }

        _alertRaise() {
            const newThreat = Math.min(this.threatLevel + 20, 70);
            return this._r(
                '⚠ ALERT STATUS RAISED. Enhanced monitoring on all frequencies. ' +
                `Threat detection sensitivity doubled. ${this.assets.drones} UAVs repositioned to overwatch. ` +
                `Threat level: ${newThreat}%. All personnel to ready stations.`,
                { state: 'ALERT', threat: newThreat, action: 'alert' }
            );
        }

        _standDown() {
            return this._r(
                'Standing down. Returning to STANDBY operations. Threat level normalized. ' +
                'Sensor grid returning to standard sweep. UAVs recalled to holding pattern. All clear, Commander.',
                { state: 'STANDBY', threat: 5, action: 'standdown' }
            );
        }

        _lockdown() {
            return this._r(
                '🔒 LOCKDOWN INITIATED. All entry points secured. Perimeter barriers activated. ' +
                'Access control set to MAXIMUM. Biometric verification required for all zones. ' +
                `${this.assets.sensors} sensors on continuous sweep. No unauthorized movement permitted.`,
                { state: 'ALERT', threat: Math.max(this.threatLevel, 40), action: 'lockdown' }
            );
        }

        _stealth() {
            return this._r(
                '👁 STEALTH MODE ENGAGED. All active emissions suppressed. Running on passive sensors only. ' +
                'RF signature minimized. Switching to encrypted burst comms. We are invisible, Commander.',
                { state: 'PATROL', action: 'stealth' }
            );
        }

        _deployDrones() {
            const n = 2 + Math.floor(Math.random() * 3);
            this.assets.drones = Math.min(this.assets.drones + n, 16);
            return this._r(
                `🛸 Deploying ${n} additional UAVs to patrol grid. Total fleet: ${this.assets.drones} units. ` +
                'Formation: dispersed overwatch. Altitude: 500m AGL. Live feed streaming to tactical display. ' +
                'All drones armed and operational.',
                { action: 'deploy_drones' }
            );
        }

        _satellite() {
            return this._r(
                `📡 SATELLITE STATUS: ${this.assets.satellites} birds in constellation. ` +
                'Next overhead pass in 14 minutes. Coverage: 98.7% of AO. ' +
                'SAR imagery updated 3 minutes ago. SIGINT collection active on all bands. ' +
                'Requesting priority tasking on sector 7 for high-resolution imagery.',
                { action: 'satellite' }
            );
        }

        _intel() {
            const briefs = [
                'INTEL BRIEF: AO remains stable. No significant changes in last 6 hours. Border sectors quiet. Allied forces report nominal.',
                'INTEL UPDATE: Intercepted comm traffic suggests routine movements. Pattern analysis shows no deviation from baseline. Confidence: HIGH.',
                'INTELLIGENCE SUMMARY: 3 sectors under surveillance. 0 confirmed threats. Signal intelligence clean. Geospatial analysis current.',
            ];
            return this._r(
                this._pick(briefs) + ` Previous threats logged: ${this.memory.threatHistory.length}. ` +
                `Knowledge base entries: ${Object.keys(this.memory.knowledge).length}.`,
                { action: 'intel' }
            );
        }

        _analyze(text) {
            const target = text.replace(/\b(analyze|analysis|calculate|compute|predict|estimate)\b/gi, '').trim();
            return this._r(
                `ANALYSIS INITIATED${target ? ' on: "' + target + '"' : ''}. ` +
                'Running multi-spectrum analysis... Pattern recognition: 94.2% confidence. ' +
                'Probability matrix computation complete. Bayesian threat modeling shows 12% chance of escalation in next 4 hours. ' +
                'Recommendation: maintain current posture with enhanced monitoring.',
                { action: 'analyze' }
            );
        }

        _remember(text) {
            const content = text.replace(/\b(remember|save|store|note|record|make a note)\b/gi, '').replace(/\b(this|that)\b/gi, '').trim();
            if (content.length > 2) {
                this.memory.remember('note_' + Date.now(), content);
                return this._r(`Committed to memory: "${content}". I now have ${Object.keys(this.memory.knowledge).length} knowledge entries stored.`);
            }
            return this._r('What would you like me to remember, Commander? Please state the information.');
        }

        _recall(text) {
            const recent = this.memory.getRecentConversations(5);
            if (recent.length === 0) return this._r('No prior interactions in memory, Commander. This is our first exchange.');
            const history = recent.map(c => `[${new Date(c.time).toLocaleTimeString()}] You: "${c.input}" → Intent: ${c.intent}`).join(' | ');
            return this._r(
                `MEMORY RECALL — Last ${recent.length} interactions: ${history}. ` +
                `Total session interactions: ${this.memory.conversations.length}. ` +
                `Knowledge entries: ${Object.keys(this.memory.knowledge).length}.`
            );
        }

        _forget() {
            const count = this.memory.conversations.length;
            this.memory.clearAll();
            return this._r(`Memory purged. ${count} interactions and all knowledge entries cleared. Starting fresh, Commander.`);
        }

        _systemCheck() {
            const cpu = 55 + Math.floor(Math.random() * 30);
            const mem = 40 + Math.floor(Math.random() * 25);
            const nn = 85 + Math.floor(Math.random() * 13);
            const temp = (41 + Math.random() * 3).toFixed(1);
            return this._r(
                `SYSTEM DIAGNOSTICS — CPU: ${cpu}% | Memory: ${mem}% | Neural Net: ${nn}% | ` +
                `Core Temp: ${temp}°C | Quantum Coherence: 99.94% | ` +
                `Power: 847W nominal | Encryption: AES-512 active | ` +
                'All subsystems within operational parameters. No anomalies detected.',
                { action: 'diagnostic' }
            );
        }

        _comms() {
            return this._r(
                '📻 COMMUNICATIONS — All channels secure. Quantum-encrypted mesh active. ' +
                'Uplink bandwidth: 2.4 Gbps. Satellite relay: nominal. ' +
                'Encrypted burst capability ready. Which frequency or contact do you want, Commander?',
                { action: 'comms' }
            );
        }

        _environment() {
            const temps = [28, 32, 35, 24, 30];
            const t = this._pick(temps);
            return this._r(
                `ENVIRONMENT — Temperature: ${t}°C | Wind: ${5 + Math.floor(Math.random() * 15)} km/h NW | ` +
                `Visibility: ${8 + Math.floor(Math.random() * 7)} km | Humidity: ${40 + Math.floor(Math.random() * 30)}% | ` +
                'Terrain: urban/semi-arid | No weather advisories active. Conditions favorable for operations.',
                { action: 'environment' }
            );
        }

        _navigate(text) {
            const dest = text.replace(/\b(navigate|go|head|move|proceed)\s*(to)?\b/gi, '').trim();
            return this._r(
                `NAVIGATION — ${dest ? 'Plotting route to "' + dest + '"' : 'Destination required'}. ` +
                'Current position: 28.6139°N, 77.2090°E (New Delhi HQ). ' +
                'GPS lock: 14 satellites. Updating waypoints... Route calculated. ' +
                'Estimated time and terrain analysis available on request.',
                { action: 'navigate' }
            );
        }

        _emergency() {
            return this._r(
                '🚨 EMERGENCY PROTOCOL ACTIVATED! Maximum defensive posture. All assets redirected. ' +
                `${this.assets.drones} UAVs deploying to protective formation. ` +
                'Evacuation routes calculated. Distress signal broadcasting on all frequencies. ' +
                'Requesting immediate QRF support. Commander, state the nature of the emergency!',
                { state: 'EMERGENCY', threat: 90, action: 'emergency' }
            );
        }

        _mission(text) {
            if (!this.missionActive) {
                this.missionActive = true;
                this.missionName = 'OPERATION SENTINEL-' + Math.floor(Math.random() * 900 + 100);
                return this._r(
                    `MISSION INITIATED: ${this.missionName}. Mission clock started. ` +
                    'Objectives: pending assignment. All assets tasked. Recording all events to mission log. ' +
                    'State your objectives, Commander.',
                    { state: 'PATROL', action: 'mission_start' }
                );
            }
            return this._r(
                `MISSION ACTIVE: ${this.missionName}. Duration: ${Math.floor(this.memory.getSessionDuration() / 60)}min. ` +
                `Events logged: ${this.memory.missionLog.length}. State: ${this.state}. ` +
                'All objectives tracked. Awaiting further orders.'
            );
        }

        _time() {
            const now = new Date();
            return this._r(
                `Time check — Local: ${now.toLocaleTimeString()} | UTC: ${now.toUTCString().slice(17, 25)} | ` +
                `Date: ${now.toLocaleDateString()} | Session duration: ${Math.floor(this.memory.getSessionDuration() / 60)} minutes.`
            );
        }

        _help() {
            return this._r(
                'NEMO COMMAND REFERENCE — Available commands: ' +
                'STATUS/SITREP • SCAN/SWEEP • THREAT ASSESSMENT • COMBAT MODE • ALERT • STAND DOWN • ' +
                'LOCKDOWN • STEALTH • DEPLOY DRONES • SATELLITE • INTEL BRIEF • ANALYZE • ' +
                'REMEMBER/RECALL/FORGET • DIAGNOSTICS • COMMS • WEATHER • NAVIGATE • EMERGENCY • MISSION. ' +
                'You can also speak naturally — I understand context. Say "NEMO" to activate voice.',
                { action: 'help' }
            );
        }

        _thanks() {
            return this._r(this._pick([
                'Acknowledged, Commander. Standing by for further orders.',
                'At your service, Commander. NEMO is always ready.',
                'Copy that. Maintained readiness, Commander.',
            ]));
        }

        _unknown(text) {
            // Context-aware fallback
            if (this.lastContext === 'threatScan' && /\b(yes|engage|attack|go|do it)\b/i.test(text)) {
                return this._combatMode();
            }
            if (this.lastContext === 'alertRaise' && /\b(yes|confirm|proceed|affirmative)\b/i.test(text)) {
                return this._alertRaise();
            }
            if (/\b(yes|affirmative|confirm|roger|copy)\b/i.test(text)) {
                return this._r('Confirmed, Commander. Proceeding with previous directive. Standing by for specifics.');
            }
            if (/\b(no|negative|cancel|abort|stop)\b/i.test(text)) {
                return this._r('Order cancelled. Resuming previous operation. Awaiting new directives, Commander.');
            }
            return this._r(
                `Command "${text.substring(0, 50)}" not recognized in tactical database. ` +
                'Say "HELP" for available commands, or rephrase your order, Commander.',
                { action: 'unknown' }
            );
        }

        // ---------- Gemini API ----------
        async _queryGemini(text, intent) {
            const history = this.memory.getRecentConversations(6)
                .map(c => `User: ${c.input}\nNEMO: ${c.response}`).join('\n');

            const systemPrompt =
                `You are N.E.M.O. (Neural Enhanced Mission Orchestrator), a military-grade AI assistant by DRDO India. ` +
                `Current state: ${this.state}. Threat level: ${this.threatLevel}%. ` +
                `Location: New Delhi HQ. Assets: ${this.assets.satellites} satellites, ${this.assets.drones} UAVs, ${this.assets.sensors} sensors. ` +
                `Personality: Precise, tactical, professional military tone. Brief and data-driven. ` +
                `Always address the user as "Commander". Use military terminology. Keep responses under 3 sentences. ` +
                `If the command implies a state change, include [STATE:COMBAT] or [STATE:ALERT] etc. in your response. ` +
                `If threat level should change, include [THREAT:XX] where XX is a number 0-100.\n\n` +
                `Recent conversation:\n${history || 'None'}`;

            const resp = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${this.geminiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        system_instruction: { parts: [{ text: systemPrompt }] },
                        contents: [{ parts: [{ text }] }],
                    }),
                }
            );

            if (!resp.ok) throw new Error('Gemini API error');
            const data = await resp.json();
            let reply = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

            // Parse state/threat directives from response
            let newState = null, newThreat = undefined;
            const stateMatch = reply.match(/\[STATE:(\w+)\]/);
            if (stateMatch) { newState = stateMatch[1]; reply = reply.replace(stateMatch[0], '').trim(); }
            const threatMatch = reply.match(/\[THREAT:(\d+)\]/);
            if (threatMatch) { newThreat = parseInt(threatMatch[1]); reply = reply.replace(threatMatch[0], '').trim(); }

            return this._r(reply, { state: newState, threat: newThreat, action: intent });
        }

        setGeminiKey(key) {
            this.geminiKey = key;
            localStorage.setItem('nemo_gemini_key', key);
        }
    }

    // ==================== VOICE SYSTEM ====================
    class NEMOVoice {
        constructor(system) {
            this.system = system;
            this.recognition = null;
            this.synthesis = window.speechSynthesis;
            this.isListening = false;
            this.selectedVoice = null;
            this._initRecognition();
            this._initVoices();
        }

        _initRecognition() {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) return;
            this.recognition = new SR();
            this.recognition.continuous = false;
            this.recognition.interimResults = true;
            this.recognition.lang = 'en-US';
            this.recognition.maxAlternatives = 1;

            this.recognition.onresult = (e) => {
                const result = e.results[e.results.length - 1];
                // Show interim text
                window.dispatchEvent(new CustomEvent('nemo-interim', { detail: { text: result[0].transcript } }));
                if (result.isFinal) {
                    this.system.processInput(result[0].transcript);
                }
            };

            this.recognition.onend = () => {
                this.isListening = false;
                window.dispatchEvent(new CustomEvent('nemo-listening', { detail: { active: false } }));
            };

            this.recognition.onerror = (e) => {
                if (e.error !== 'no-speech') {
                    console.warn('Speech recognition error:', e.error);
                }
                this.isListening = false;
                window.dispatchEvent(new CustomEvent('nemo-listening', { detail: { active: false } }));
            };
        }

        _initVoices() {
            const loadVoices = () => {
                const voices = this.synthesis.getVoices();
                // Prefer deeper/robotic voices
                this.selectedVoice = voices.find(v => /Google UK English Male/i.test(v.name))
                    || voices.find(v => /Daniel/i.test(v.name))
                    || voices.find(v => /Male/i.test(v.name) && /en/i.test(v.lang))
                    || voices.find(v => /en/i.test(v.lang))
                    || voices[0];
            };
            loadVoices();
            this.synthesis.onvoiceschanged = loadVoices;
        }

        startListening() {
            if (!this.recognition) return;
            try {
                this.recognition.start();
                this.isListening = true;
                window.dispatchEvent(new CustomEvent('nemo-listening', { detail: { active: true } }));
            } catch (e) { /* already started */ }
        }

        stopListening() {
            if (this.recognition) {
                this.recognition.stop();
                this.isListening = false;
                window.dispatchEvent(new CustomEvent('nemo-listening', { detail: { active: false } }));
            }
        }

        toggleListening() {
            this.isListening ? this.stopListening() : this.startListening();
        }

        speak(text) {
            this.synthesis.cancel();
            const clean = text.replace(/[🔴⚠🔒👁🛸📡📻🚨]/g, '').replace(/[|•]/g, ',');
            const utter = new SpeechSynthesisUtterance(clean);
            utter.rate = 1.05;
            utter.pitch = 0.85;
            utter.volume = 0.9;
            if (this.selectedVoice) utter.voice = this.selectedVoice;

            utter.onstart = () => window.dispatchEvent(new CustomEvent('nemo-speaking', { detail: { active: true } }));
            utter.onend = () => window.dispatchEvent(new CustomEvent('nemo-speaking', { detail: { active: false } }));

            this.synthesis.speak(utter);
        }
    }

    // ==================== NEMO SYSTEM (PUBLIC API) ====================
    class NEMOSystem {
        constructor() {
            this.memory = new NEMOMemory();
            this.brain = new NEMOBrain(this.memory);
            this.voice = new NEMOVoice(this);
            this.voiceEnabled = true;
        }

        async processInput(text) {
            const response = await this.brain.process(text);
            if (this.voiceEnabled) {
                this.voice.speak(response.text);
            }
            return response;
        }

        getState()       { return this.brain.state; }
        getThreatLevel() { return this.brain.threatLevel; }
        getStateColor()  { return STATE_COLORS[this.brain.state]; }
        getAssets()      { return this.brain.assets; }

        setGeminiKey(key) { this.brain.setGeminiKey(key); }
        toggleVoice()     { this.voiceEnabled = !this.voiceEnabled; return this.voiceEnabled; }
        toggleMic()       { this.voice.toggleListening(); }
    }

    // Expose globally
    window.NEMO = new NEMOSystem();
    console.log('%c[N.E.M.O.] AI Brain initialized', 'color: #00f0ff; font-weight: bold');
})();
