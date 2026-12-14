/**
 * Interactive 3D spine for the Method page (Pétros Biokinetics).
 *
 * The vertebrae are stacked along a curved centre line, so the model has the spine's natural
 * S-shape: the neck curves in, the upper back curves out, the lower back curves in and the
 * sacrum angles back. Each disc is shaped to fill the gap between its two vertebrae exactly,
 * so no pieces cut into each other. The camera is fitted to the whole spine (clear of the
 * "Drag to rotate" label), and choosing a region highlights it and eases the camera onto it.
 */

class SpineModel {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;
        if (!SpineModel.supported()) {
            this.container.closest('[data-spine]')?.classList.add('spine-unsupported');
            return;
        }
        this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.isVisible = true;
        this.selectedRegion = null;
        this.hint = document.querySelector('[data-spine-hint]');

        this.width = this.container.offsetWidth;
        this.height = this.container.offsetHeight;

        // Interaction state
        this.isDragging = false;
        this.dragDistance = 0;
        this.previousMousePosition = { x: 0, y: 0 };
        this.autoRotate = !this.reducedMotion;
        this.baseTilt = 0.06;                     // a slight look down onto the spine
        this.maxTilt = 0.22;                      // drag up/down tilts only a little
        this.startTurn = -0.75;                   // three-quarter view, so the curves show from the start
        this.targetRotation = { x: 0, y: this.startTurn };
        this.currentRotation = { x: 0, y: this.startTurn };
        this.lastFrame = 0;
        this.hoverPending = false;
        this.touchAxis = null;
        this.resumeTimer = null;

        // Camera framing (eased every frame towards the target)
        this.fov = 36;
        this.cam = { y: 0, z: 20 };
        this.camTarget = { y: 0, z: 20 };
        this.camReady = false;
        this.pad = { top: 68, bottom: 26, side: 14 };   // pixels kept clear: the label at the top, the floor shadow below

        // Hover state
        this.hoveredRegion = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        // Plain-language region details for the panel on the Method page (medical terms in brackets)
        this.regions = {
            cervical: {
                name: 'Neck (cervical spine)',
                vertebrae: 'C1 – C7',
                count: '7 vertebrae',
                description: 'The most mobile part of the spine. It holds up your head and lets you turn, nod and tilt it.',
                function: 'Supports your head and lets your neck move freely.',
                conditions: 'Neck pain and stiffness, whiplash, a pinched nerve that causes pain down the arm (radiculopathy), disc problems.',
                help: 'Posture work, neck and upper-back strengthening, and gentle mobility exercises to move with less pain.'
            },
            thoracic: {
                name: 'Upper back (thoracic spine)',
                vertebrae: 'T1 – T12',
                count: '12 vertebrae',
                description: 'The longest part of the spine. Your ribs attach here, protecting your heart and lungs.',
                function: 'Anchors the ribcage and keeps your posture upright and stable.',
                conditions: 'Stiffness from sitting, a forward-rounded upper back (kyphosis), pain between the shoulder blades.',
                help: 'Mobility and posture exercises, and strengthening for the shoulder blades and upper back.'
            },
            lumbar: {
                name: 'Lower back (lumbar spine)',
                vertebrae: 'L1 – L5',
                count: '5 vertebrae',
                description: 'The largest vertebrae, carrying most of your upper body\'s weight when you stand, bend and lift.',
                function: 'Carries your body weight and lets you bend and twist.',
                conditions: 'Lower back pain, pain down the leg (sciatica), narrowing of the spinal canal (stenosis), a slipped vertebra (spondylolisthesis).',
                help: 'Core and hip strengthening, movement retraining, and a gradual return to bending, lifting and activity.'
            },
            sacral: {
                name: 'Sacrum and tailbone',
                vertebrae: 'S1 – S5 and coccyx',
                count: '5 fused vertebrae + tailbone',
                description: 'The base of the spine. It connects your spine to your pelvis and passes your body weight to your hips.',
                function: 'Keeps the pelvis stable and spreads your weight to your hips and legs.',
                conditions: 'Pain at the back of the pelvis (sacroiliac joint), tailbone pain (coccydynia).',
                help: 'Pelvic and hip stability exercises, glute strengthening, and balanced movement patterns.'
            }
        };

        this.hitMeshes = [];
        this.init();
    }

    static supported() {
        if (typeof THREE === 'undefined') return false;
        try {
            const c = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
        } catch (e) {
            return false;
        }
    }

    init() {
        this.setupScene();
        this.setupLights();
        this.createMaterials();
        this.createSpine();
        this.setupInteraction();
        this.setupVisibility();
        this.fitCamera(true);
        this.animate();
        this.setupResize();
        this.container.closest('[data-spine]')?.classList.add('spine-ready');
    }

    // Only render while the model is on screen (saves battery on phones)
    setupVisibility() {
        if (!('IntersectionObserver' in window)) return;
        new IntersectionObserver((entries) => {
            this.isVisible = entries[0].isIntersecting;
        }).observe(this.container);
    }

    // "Drag to rotate" shows once, then fades after the first interaction
    dismissHint() {
        if (this.hint && !this.hint.classList.contains('is-hidden')) {
            this.hint.classList.add('is-hidden');
            try { sessionStorage.setItem('petros-spine-hint', '1'); } catch (e) { }
        }
    }

    setupScene() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(this.fov, this.width / this.height, 0.1, 1000);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 768 ? 1.5 : 2));
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.domElement.setAttribute('aria-hidden', 'true');
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 0.95;
        this.container.appendChild(this.renderer.domElement);

        // spineGroup turns; model sits inside it, moved so the turning axis runs through the middle of the spine
        this.spineGroup = new THREE.Group();
        this.model = new THREE.Group();
        this.spineGroup.add(this.model);
        this.scene.add(this.spineGroup);
    }

    setupLights() {
        // Soft sky and warm ground bounce
        this.scene.add(new THREE.HemisphereLight(0xEEF2F8, 0x4A3F33, 0.6));

        // Warm key light from the front right
        const keyLight = new THREE.DirectionalLight(0xFFF1DC, 1.0);
        keyLight.position.set(7, 9, 12);
        this.scene.add(keyLight);

        // Gentle fill from the left
        const fillLight = new THREE.DirectionalLight(0xF3E6D2, 0.35);
        fillLight.position.set(-9, 2, 7);
        this.scene.add(fillLight);

        // Cool brand-blue rim lights behind the spine: a luminous outline against the dark stage
        const rimLeft = new THREE.DirectionalLight(0x9DB2D0, 0.9);
        rimLeft.position.set(-8, 4, -10);
        this.scene.add(rimLeft);
        const rimRight = new THREE.DirectionalLight(0xC9D3A6, 0.5);
        rimRight.position.set(9, -3, -8);
        this.scene.add(rimRight);
    }

    // One set of materials per region, so a whole region can be highlighted at once
    createMaterials() {
        this.mats = {};
        Object.keys(this.regions).forEach((k) => {
            const bone = new THREE.MeshPhysicalMaterial({ color: 0xCDBFA6, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45 });
            const detail = new THREE.MeshPhysicalMaterial({ color: 0xB9AA90, roughness: 0.55, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.6 });
            const disc = new THREE.MeshPhysicalMaterial({ color: 0x6F84A6, roughness: 0.3, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.25, emissive: 0x23324A, emissiveIntensity: 0.3 });
            [bone, detail, disc].forEach((m) => {
                m.userData.base = m.color.clone();
                m.userData.baseEmissive = m.emissive.clone();
                m.userData.baseEmissiveIntensity = m.emissiveIntensity || 0;
            });
            this.mats[k] = { bone, detail, disc };
        });
        // Invisible hit areas: the raycaster still finds them, the renderer skips them
        this.hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
        this.highlightColor = new THREE.Color(0xE4ECC4);    // light brand mist
        this.highlightGlow = new THREE.Color(0x8FA35A);     // olive glow
        this.dimColor = new THREE.Color(0x5E5A52);
        this.glow = {};
        this.dim = 0;
        Object.keys(this.regions).forEach((k) => { this.glow[k] = 0; });
        this._c = new THREE.Color();
    }

    // A tapered rod from a point along a direction (spinous and transverse processes, pedicles)
    rod(r0, r1, length, from, dir, material, segments = 10) {
        const geo = new THREE.CylinderGeometry(r1, r0, length, segments, 1);
        geo.translate(0, length / 2, 0);
        const mesh = new THREE.Mesh(geo, material);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        mesh.position.copy(from);
        return mesh;
    }

    // Vertebral body: an upright, slightly waisted, kidney-ish cylinder (wider than it is deep)
    bodyGeometry(r, h, depth = 0.8) {
        const pts = [];
        for (let i = 0; i <= 12; i++) {
            const t = i / 12;
            const y = (t - 0.5) * h;
            const rim = Math.min(1, Math.min(t, 1 - t) * 10);          // rounded top and bottom edges
            const rr = r * (1 - 0.07 * Math.sin(t * Math.PI)) * (0.9 + 0.1 * Math.sqrt(rim));
            pts.push(new THREE.Vector2(rr, y));
        }
        pts[0] = new THREE.Vector2(0.001, -h / 2);
        pts[12] = new THREE.Vector2(0.001, h / 2);
        pts.splice(1, 0, new THREE.Vector2(r * 0.82, -h / 2));
        pts.splice(pts.length - 1, 0, new THREE.Vector2(r * 0.82, h / 2));
        const geo = new THREE.LatheGeometry(pts, 28);
        geo.scale(1, 1, depth);
        return geo;
    }

    // One vertebra in its own frame: +y up the spine, +z towards the front of the body
    createVertebra(kind, r, h, regionKey, spinTilt) {
        const g = new THREE.Group();
        g.userData.region = regionKey;
        const m = this.mats[regionKey];
        const V = (x, y, z) => new THREE.Vector3(x, y, z);

        // Body
        g.add(new THREE.Mesh(this.bodyGeometry(r, h), m.bone));

        // Pedicles: short struts from the back of the body
        const pedZ = -0.8 * r * 0.92, pedLen = 0.42 * r, pedX = 0.42 * r;
        [-1, 1].forEach((s) => g.add(this.rod(0.12 * r, 0.11 * r, pedLen, V(s * pedX, 0, pedZ + 0.05 * r), V(s * 0.12, 0, -1), m.bone, 8)));

        // Lamina: the bony arch behind the spinal canal
        const archR = pedX + 0.02 * r, archZ = pedZ - pedLen + 0.05 * r;
        const arch = new THREE.Mesh(new THREE.TorusGeometry(archR, 0.1 * r, 8, 18, Math.PI), m.bone);
        arch.rotation.x = -Math.PI / 2;
        arch.position.set(0, 0, archZ);
        arch.scale.set(1, 0.75, 1);
        g.add(arch);
        const archBack = archZ - archR * 0.75;

        // Facet joints: small knobs above and below where the arch meets the pedicles
        const facet = new THREE.SphereGeometry(0.1 * r, 10, 8);
        [-1, 1].forEach((s) => [1, -1].forEach((u) => {
            const f = new THREE.Mesh(facet, m.detail);
            f.position.set(s * archR * 0.95, u * (h / 2 - 0.02 * r), archZ - 0.05 * r);
            f.scale.set(1, 0.8, 1.2);
            g.add(f);
        }));

        // Spinous process (the bump you feel down your back) and transverse processes (side wings)
        let spinLen, spinAngle, spinFlat, transLen, transBack, transUp;
        if (kind === 'cervical') { spinLen = 0.95 * r; spinAngle = 0.35; spinFlat = 1; transLen = 0.75 * r; transBack = 0.15; transUp = 0; }
        else if (kind === 'thoracic') { spinLen = 1.55 * r; spinAngle = spinTilt == null ? 0.72 : spinTilt; spinFlat = 1; transLen = 1.0 * r; transBack = 0.6; transUp = 0.12; }
        else { spinLen = 1.15 * r; spinAngle = 0.12; spinFlat = 0.55; transLen = 1.25 * r; transBack = 0.25; transUp = 0; }

        const spin = this.rod(0.13 * r, 0.06 * r, spinLen, V(0, 0, archBack + 0.06 * r), V(0, -Math.sin(spinAngle), -Math.cos(spinAngle)), m.detail, 8);
        spin.scale.x = spinFlat;
        if (kind === 'lumbar') spin.scale.z = 1.45;   // lumbar processes are broad and hatchet-shaped
        g.add(spin);
        if (kind === 'cervical') {
            // Neck vertebrae have a split (bifid) tip
            const tipBase = V(0, -Math.sin(spinAngle) * spinLen, archBack - Math.cos(spinAngle) * spinLen);
            [-1, 1].forEach((s) => {
                const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07 * r, 8, 6), m.detail);
                tip.position.set(s * 0.06 * r, tipBase.y, tipBase.z);
                g.add(tip);
            });
        }
        [-1, 1].forEach((s) => {
            const dir = V(s * Math.cos(transBack), transUp, -Math.sin(transBack));
            g.add(this.rod(0.11 * r, 0.07 * r, transLen, V(s * archR * 0.9, 0, archZ - 0.02 * r), dir, m.bone, 8));
            const end = new THREE.Mesh(new THREE.SphereGeometry(0.075 * r, 8, 6), m.detail);
            end.position.set(s * archR * 0.9, 0, archZ - 0.02 * r).add(dir.clone().normalize().multiplyScalar(transLen));
            g.add(end);
        });

        this.addHit(g, r * 1.9, h, regionKey);
        return g;
    }

    // Fused sacral segment: wide at the top (the wings), narrowing to the tailbone; flatter front to back
    createSacralSegment(r, h, width, index) {
        const g = new THREE.Group();
        g.userData.region = 'sacral';
        const m = this.mats.sacral;
        const body = new THREE.Mesh(this.bodyGeometry(r, h, 0.62), m.bone);
        body.scale.x = width;
        g.add(body);
        // Median sacral crest: a row of knobs down the back
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16 * r, 10, 8), m.detail);
        knob.position.set(0, 0, -0.62 * r * 0.95);
        knob.scale.set(0.8, 1.1, 0.7);
        g.add(knob);
        // Wings (alae) on the top two segments, angled slightly back
        if (index < 2) {
            [-1, 1].forEach((s) => {
                const wing = new THREE.Mesh(new THREE.SphereGeometry(0.42 * r, 14, 10), m.bone);
                wing.position.set(s * r * width * 0.82, 0.05 * h, -0.12 * r);
                wing.scale.set(1.25 - index * 0.35, 0.75, 0.62);
                g.add(wing);
            });
        }
        this.addHit(g, r * width * 1.15, h, 'sacral');
        return g;
    }

    addHit(group, radius, height, regionKey) {
        const hit = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height * 1.6, 10, 1), this.hitMaterial);
        hit.position.z = -radius * 0.25;
        hit.userData.region = regionKey;
        hit.userData.isHit = true;
        group.add(hit);
        this.hitMeshes.push(hit);
    }

    // Disc shaped to fit the gap between two vertebrae exactly: its top follows the upper body's
    // bottom face and its bottom follows the lower body's top face, so it is wedge-shaped where the
    // spine curves and never cuts into either bone.
    createDisc(upper, lower, rUpper, rLower, regionKey, depth = 0.8) {
        const ring = 28, rows = 6;
        const gap = 0.004;
        const pts = [];
        for (let i = 0; i <= rows; i++) {
            const t = i / rows;                                   // 0 = bottom (lower vertebra), 1 = top
            const bulge = 1 + 0.05 * Math.sin(t * Math.PI);
            const r = (rLower + (rUpper - rLower) * t) * 0.9 * bulge;
            pts.push(new THREE.Vector2(r, t));
        }
        pts.unshift(new THREE.Vector2(0.001, 0));
        pts.push(new THREE.Vector2(0.001, 1));
        const geo = new THREE.LatheGeometry(pts, ring);
        const pos = geo.attributes.position;
        const a = new THREE.Vector3(), b = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), t = pos.getY(i), z = pos.getZ(i) * depth;
            a.set(x, lower.userData.h / 2 + gap, z).applyMatrix4(lower.matrix);
            b.set(x, -upper.userData.h / 2 - gap, z).applyMatrix4(upper.matrix);
            a.lerp(b, t);
            pos.setXYZ(i, a.x, a.y, a.z);
        }
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        const disc = new THREE.Mesh(geo, this.mats[regionKey].disc);
        disc.userData.region = regionKey;
        return disc;
    }

    createSpine() {
        // Top to bottom: kind, body radius, body height, and the disc below it
        const parts = [];
        for (let i = 0; i < 7; i++) parts.push({ kind: 'cervical', region: 'cervical', r: 0.3 + i * 0.012, h: 0.25 + i * 0.006, disc: 0.1 });
        // Thoracic spinous processes slope down most in the middle of the upper back, less at each end
        const thoracicTilt = [0.45, 0.6, 0.72, 0.75, 0.75, 0.75, 0.72, 0.7, 0.62, 0.5, 0.38, 0.22];
        for (let i = 0; i < 12; i++) parts.push({ kind: 'thoracic', region: 'thoracic', r: 0.39 + i * 0.012, h: 0.32 + i * 0.008, disc: 0.1 + i * 0.004, tilt: thoracicTilt[i] });
        for (let i = 0; i < 5; i++) parts.push({ kind: 'lumbar', region: 'lumbar', r: 0.56 + i * 0.012, h: 0.46 + i * 0.01, disc: 0.17 });
        const sacralW = [1.75, 1.45, 1.15, 0.9, 0.7];
        for (let i = 0; i < 5; i++) parts.push({ kind: 'sacral', region: 'sacral', r: 0.6 - i * 0.07, h: 0.34 - i * 0.03, disc: 0, w: sacralW[i], idx: i });
        for (let i = 0; i < 4; i++) parts.push({ kind: 'coccyx', region: 'sacral', r: 0.17 - i * 0.03, h: 0.14 - i * 0.02, disc: 0.035 });
        parts[parts.length - 1].disc = 0;

        // Where each part sits along the length of the spine
        let s = 0;
        parts.forEach((p) => { p.s0 = s; p.sMid = s + p.h / 2; s += p.h + p.disc; });
        const total = s;

        // The curve: angle of the spine as it runs downwards (positive = heading backwards).
        // Neck curves in (lordosis), upper back out (kyphosis), lower back in, sacrum angles back.
        const at = (idx) => parts[idx].sMid;
        const keys = [
            [0, -0.45], [at(3), 0.0], [at(6), 0.4],
            [at(7), 0.42], [at(13), 0.0], [at(18), -0.42],
            [at(19), -0.48], [at(21), 0.0], [at(23), 0.55],
            [at(24), 0.75], [at(28), 1.15], [at(29), 1.05], [total, 0.55]
        ];
        const angleAt = (sv) => {
            if (sv <= keys[0][0]) return keys[0][1];
            for (let k = 0; k < keys.length - 1; k++) {
                const [s0, a0] = keys[k], [s1, a1] = keys[k + 1];
                if (sv <= s1) {
                    const t = (sv - s0) / (s1 - s0);
                    return a0 + (a1 - a0) * (t * t * (3 - 2 * t));   // smooth between key points
                }
            }
            return keys[keys.length - 1][1];
        };

        // Walk down the curve in small steps to get each point's position
        const step = 0.01, path = [{ s: 0, y: 0, z: 0 }];
        let y = 0, z = 0;
        for (let sv = step; sv <= total + step; sv += step) {
            const a = angleAt(sv - step / 2);
            y -= Math.cos(a) * step;
            z -= Math.sin(a) * step;
            path.push({ s: sv, y, z });
        }
        const pointAt = (sv) => {
            const i = Math.min(path.length - 2, Math.max(0, Math.floor(sv / step)));
            const t = (sv - path[i].s) / step;
            return { y: path[i].y + (path[i + 1].y - path[i].y) * t, z: path[i].z + (path[i + 1].z - path[i].z) * t };
        };

        // Place the bones
        const placed = [];
        parts.forEach((p) => {
            let g;
            if (p.kind === 'sacral') g = this.createSacralSegment(p.r, p.h, p.w, p.idx);
            else if (p.kind === 'coccyx') {
                g = new THREE.Group();
                g.userData.region = 'sacral';
                const nub = new THREE.Mesh(this.bodyGeometry(p.r, p.h, 0.75), this.mats.sacral.bone);
                nub.scale.x = 1.3;
                g.add(nub);
                this.addHit(g, 0.45, p.h + p.disc, 'sacral');
            } else g = this.createVertebra(p.kind, p.r, p.h, p.region, p.tilt);
            const c = pointAt(p.sMid);
            g.position.set(0, c.y, c.z);
            g.rotation.x = angleAt(p.sMid);
            g.userData.h = p.h;
            g.updateMatrix();
            this.model.add(g);
            placed.push({ p, g });
        });

        // Discs between the moving vertebrae (the sacrum is one fused bone, the tailbone has small gaps)
        for (let i = 0; i < placed.length - 1; i++) {
            const up = placed[i], lo = placed[i + 1];
            if (!up.p.disc || up.p.kind === 'sacral' || up.p.kind === 'coccyx') continue;
            this.model.add(this.createDisc(up.g, lo.g, up.p.r, lo.p.r, up.p.region));
        }

        // Centre the model on the turning axis, and measure each region for the camera
        this.model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(this.model);
        const centre = box.getCenter(new THREE.Vector3());
        this.model.position.set(-centre.x, -centre.y, -centre.z);
        this.model.updateMatrixWorld(true);

        this.bounds = this.measure(null);
        this.regionBounds = {};
        Object.keys(this.regions).forEach((k) => { this.regionBounds[k] = this.measure(k); });
    }

    // Height range and the widest reach from the turning axis, for the whole spine or one region
    measure(regionKey) {
        let yMin = Infinity, yMax = -Infinity, reach = 0;
        const v = new THREE.Vector3();
        this.model.traverse((o) => {
            if (!o.isMesh || o.userData.isHit) return;
            let node = o, key = null;
            while (node && node !== this.model) { if (node.userData.region) { key = node.userData.region; break; } node = node.parent; }
            if (regionKey && key !== regionKey) return;
            const pos = o.geometry.attributes.position;
            for (let i = 0; i < pos.count; i += 3) {
                v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
                if (v.y < yMin) yMin = v.y;
                if (v.y > yMax) yMax = v.y;
                const d = Math.hypot(v.x, v.z);
                if (d > reach) reach = d;
            }
        });
        return { yMin, yMax, reach, yMid: (yMin + yMax) / 2 };
    }

    // Camera distance and height that fit the bounds inside the canvas, clear of the label and the floor shadow
    framing(b, extra = 1) {
        const tanH = Math.tan(THREE.MathUtils.degToRad(this.fov / 2));
        const aspect = this.width / this.height;
        const tilt = this.baseTilt + this.maxTilt;
        const halfH = ((b.yMax - b.yMin) / 2 + b.reach * Math.sin(tilt)) * extra;
        const usableH = Math.max(0.3, (this.height - this.pad.top - this.pad.bottom) / this.height);
        const usableW = Math.max(0.3, (this.width - 2 * this.pad.side) / this.width);
        const distH = b.reach + halfH / (usableH * tanH);
        const distW = b.reach + (b.reach * extra) / (usableW * tanH * aspect);
        const dist = Math.max(distH, distW);
        // Move the camera up so the model sits in the middle of the clear area, not the middle of the canvas
        const worldPerPx = (2 * (dist - b.reach) * tanH) / this.height;
        const shift = ((this.pad.top - this.pad.bottom) / 2) * worldPerPx;
        return { z: dist, y: b.yMid + shift };
    }

    fitCamera(snap = false) {
        const key = this.selectedRegion;
        let target;
        if (key) {
            const rb = this.regionBounds[key];
            // A short region (the neck) gets some room around it, so it isn't blown up too far
            const minHalf = (this.bounds.yMax - this.bounds.yMin) * 0.13;
            const half = Math.max((rb.yMax - rb.yMin) / 2, minHalf);
            target = this.framing({ yMin: rb.yMid - half, yMax: rb.yMid + half, yMid: rb.yMid, reach: Math.max(rb.reach, 0.9) }, 1.1);
        } else {
            target = this.framing(this.bounds, 1.02);
        }
        this.camTarget = target;
        if (snap || !this.camReady || this.reducedMotion) {
            this.cam = { y: target.y, z: target.z };
            this.camReady = true;
            this.applyCamera();
        }
    }

    applyCamera() {
        this.camera.position.set(0, this.cam.y, this.cam.z);
        this.camera.lookAt(0, this.cam.y, 0);
    }

    setupInteraction() {
        const canvas = this.renderer.domElement;

        canvas.addEventListener('mousedown', (e) => this.onPointerDown(e));
        canvas.addEventListener('mousemove', (e) => this.onPointerMove(e));
        canvas.addEventListener('mouseup', () => this.onPointerUp());
        canvas.addEventListener('mouseleave', () => { this.onPointerUp(); this.mouse.set(9, 9); this.hoverPending = true; });

        canvas.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: true });
        canvas.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: true });
        canvas.addEventListener('touchend', () => this.onPointerUp());

        canvas.addEventListener('click', (e) => this.onClick(e));
        canvas.style.cursor = 'grab';
    }

    onPointerDown(e) {
        this.dismissHint();
        this.isDragging = true;
        this.dragDistance = 0;
        this.autoRotate = false;
        this.previousMousePosition = { x: e.clientX, y: e.clientY };
        this.renderer.domElement.style.cursor = 'grabbing';
    }

    onPointerMove(e) {
        this.updateMouse(e);
        this.hoverPending = true;

        if (!this.isDragging) return;

        const deltaX = e.clientX - this.previousMousePosition.x;
        const deltaY = e.clientY - this.previousMousePosition.y;
        this.dragDistance += Math.abs(deltaX) + Math.abs(deltaY);

        this.targetRotation.y += deltaX * 0.008;
        this.targetRotation.x += deltaY * 0.003;
        this.targetRotation.x = Math.max(-this.maxTilt, Math.min(this.maxTilt, this.targetRotation.x));

        this.previousMousePosition = { x: e.clientX, y: e.clientY };
    }

    onPointerUp() {
        this.isDragging = false;
        this.renderer.domElement.style.cursor = 'grab';

        this.touchAxis = null;
        clearTimeout(this.resumeTimer);
        this.resumeTimer = setTimeout(() => {
            if (!this.isDragging && !this.reducedMotion && !this.selectedRegion) this.autoRotate = true;
        }, 3000);
    }

    onTouchStart(e) {
        if (e.touches.length === 1) {
            this.dismissHint();
            this.isDragging = true;
            this.dragDistance = 0;
            this.autoRotate = false;
            this.touchAxis = null;
            this.previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
    }

    onTouchMove(e) {
        if (!this.isDragging || e.touches.length !== 1) return;

        const touch = e.touches[0];
        const deltaX = touch.clientX - this.previousMousePosition.x;
        const deltaY = touch.clientY - this.previousMousePosition.y;
        this.dragDistance += Math.abs(deltaX) + Math.abs(deltaY);

        // Decide once per swipe: sideways turns the spine, up/down scrolls the page
        if (!this.touchAxis && this.dragDistance > 6) this.touchAxis = Math.abs(deltaX) >= Math.abs(deltaY) ? 'x' : 'y';
        if (this.touchAxis === 'x') this.targetRotation.y += deltaX * 0.008;

        this.previousMousePosition = { x: touch.clientX, y: touch.clientY };
    }

    updateMouse(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    pick() {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
        return hits.length ? hits[0].object.userData.region : null;
    }

    checkHover() {
        const region = this.pick();
        if (region) {
            if (this.hoveredRegion !== region) {
                this.hoveredRegion = region;
                this.highlightRegion(region);
                this.renderer.domElement.style.cursor = 'pointer';
            }
        } else if (this.hoveredRegion) {
            this.hoveredRegion = null;
            this.unhighlightRegion();
            this.renderer.domElement.style.cursor = this.isDragging ? 'grabbing' : 'grab';
        }
    }

    highlightRegion(regionKey) {
        this.activeRegion = regionKey;
        this.container.dispatchEvent(new CustomEvent('spineRegionPreview', { detail: { key: regionKey } }));
    }

    unhighlightRegion() {
        this.activeRegion = null;
        this.container.dispatchEvent(new CustomEvent('spineRegionPreview', { detail: { key: this.selectedRegion || null } }));
    }

    // Ease each region's highlight towards its target: the chosen region turns light and glows,
    // the others dim a little so it stands out
    updateGlow(ease) {
        const active = this.activeRegion || this.selectedRegion;
        this.dim += ((active ? 1 : 0) - this.dim) * ease;
        Object.keys(this.mats).forEach((k) => {
            this.glow[k] += ((k === active ? 1 : 0) - this.glow[k]) * ease;
            const g = this.glow[k];
            const d = this.dim * (1 - g) * 0.6;
            const set = this.mats[k];
            [set.bone, set.detail, set.disc].forEach((mat, i) => {
                mat.color.copy(mat.userData.base);
                if (d > 0.001) mat.color.lerp(this.dimColor, d);
                if (g > 0.001) mat.color.lerp(this.highlightColor, g * (i === 2 ? 0.45 : 0.85));
                mat.emissive.copy(mat.userData.baseEmissive).lerp(this.highlightGlow, g);
                mat.emissiveIntensity = mat.userData.baseEmissiveIntensity * (1 - g) + g * 0.38;
            });
        });
    }

    onClick(e) {
        if (this.dragDistance > 6) return; // that was a drag, not a click
        this.updateMouse(e);
        this.selectRegion(this.pick(), true);
    }

    // Also used by the region buttons under the model
    selectRegion(regionKey, fromModel = false) {
        this.dismissHint();
        const next = regionKey && regionKey !== this.selectedRegion ? regionKey : null;
        if (!next && !regionKey && !this.selectedRegion) return;
        this.selectedRegion = next;
        this.activeRegion = null;
        this.hoveredRegion = fromModel ? this.selectedRegion : null;
        // Hold still while a region is shown; turning starts again a few seconds after it is closed
        clearTimeout(this.resumeTimer);
        if (this.selectedRegion) this.autoRotate = false;
        else if (!this.reducedMotion) this.resumeTimer = setTimeout(() => { if (!this.isDragging && !this.selectedRegion) this.autoRotate = true; }, 2500);
        this.fitCamera();
        this.container.dispatchEvent(new CustomEvent('spineRegionChange', { detail: { key: this.selectedRegion } }));
    }

    animate(now) {
        requestAnimationFrame((t) => this.animate(t));
        now = now || performance.now();
        if (!this.isVisible) { this.lastFrame = 0; return; }

        // Same speed on 60 Hz and 120 Hz screens, and no lurch after a slow frame
        const dt = this.lastFrame ? Math.min((now - this.lastFrame) / 16.667, 3) : 1;
        this.lastFrame = now;

        if (this.hoverPending) { this.hoverPending = false; this.checkHover(); }

        if (this.autoRotate && !this.reducedMotion) this.targetRotation.y += 0.0025 * dt;

        const ease = this.reducedMotion ? 1 : 1 - Math.pow(1 - 0.08, dt);
        this.currentRotation.x += (this.targetRotation.x - this.currentRotation.x) * ease;
        this.currentRotation.y += (this.targetRotation.y - this.currentRotation.y) * ease;
        this.spineGroup.rotation.x = this.baseTilt + this.currentRotation.x;
        this.spineGroup.rotation.y = this.currentRotation.y;

        // Camera glides to the chosen framing; stops exactly on it, so nothing creeps
        const camEase = this.reducedMotion ? 1 : 1 - Math.pow(1 - 0.07, dt);
        this.cam.y += (this.camTarget.y - this.cam.y) * camEase;
        this.cam.z += (this.camTarget.z - this.cam.z) * camEase;
        if (Math.abs(this.camTarget.y - this.cam.y) < 1e-4) this.cam.y = this.camTarget.y;
        if (Math.abs(this.camTarget.z - this.cam.z) < 1e-4) this.cam.z = this.camTarget.z;
        this.applyCamera();

        this.updateGlow(this.reducedMotion ? 1 : 1 - Math.pow(1 - 0.12, dt));

        this.renderer.render(this.scene, this.camera);
    }

    setupResize() {
        const resizeObserver = new ResizeObserver(() => {
            const w = this.container.offsetWidth, h = this.container.offsetHeight;
            if (!w || !h || (w === this.width && h === this.height)) return;
            this.width = w;
            this.height = h;

            this.camera.aspect = this.width / this.height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(this.width, this.height);
            this.fitCamera(true);
        });

        resizeObserver.observe(this.container);
    }

    destroy() {
        if (this.renderer) {
            this.renderer.dispose();
            this.container.removeChild(this.renderer.domElement);
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const spineContainer = document.getElementById('spine-model');
    if (!spineContainer) return;
    const hint = document.querySelector('[data-spine-hint]');
    try { if (hint && sessionStorage.getItem('petros-spine-hint')) hint.classList.add('is-hidden'); } catch (e) { }
    window.spineModel = new SpineModel('spine-model');
    const buttons = document.querySelectorAll('[data-spine-region]');
    buttons.forEach((btn) => btn.addEventListener('click', () => {
        if (window.spineModel && window.spineModel.renderer) window.spineModel.selectRegion(btn.dataset.spineRegion);
    }));
    spineContainer.addEventListener('spineRegionChange', (e) => {
        buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.spineRegion === e.detail.key)));
        showPanel(e.detail.key);
    });

    // Glass details panel next to the model (Method page)
    const panel = document.querySelector('[data-spine-panel]');
    let shown = null;
    function showPanel(key) {
        if (!panel || !window.spineModel || !window.spineModel.regions) return;
        if (key === shown) return;
        shown = key;
        const intro = panel.querySelector('[data-panel-intro]');
        const detail = panel.querySelector('[data-panel-detail]');
        if (!key) { intro.hidden = false; detail.hidden = true; return; }
        const r = window.spineModel.regions[key];
        panel.querySelector('[data-panel-count]').textContent = r.count + ' · ' + r.vertebrae;
        panel.querySelector('[data-panel-name]').textContent = r.name;
        panel.querySelector('[data-panel-desc]').textContent = r.description;
        panel.querySelector('[data-panel-function]').textContent = r.function;
        panel.querySelector('[data-panel-conditions]').textContent = r.conditions;
        const help = panel.querySelector('[data-panel-help]');
        if (help) help.textContent = r.help;
        intro.hidden = true;
        detail.hidden = false;
    }
    spineContainer.addEventListener('spineRegionPreview', (e) => showPanel(e.detail.key));
});
