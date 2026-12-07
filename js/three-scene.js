(() => {
    function startCanvasFallback() {
        const canvas = document.createElement("canvas");
        canvas.id = "hz-3d-bg";
        canvas.setAttribute("aria-hidden", "true");

        const context = canvas.getContext("2d");
        if (!context) {
            console.error("Canvas 2D is unavailable; the animated background cannot start.");
            return;
        }

        document.body.prepend(canvas);

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const motionScale = reducedMotion ? 0.2 : 1;
        const vertices = Array.from({ length: 16 }, (_, index) => [
            index & 1 ? 1 : -1,
            index & 2 ? 1 : -1,
            index & 4 ? 1 : -1,
            index & 8 ? 1 : -1
        ]);
        const edges = [];

        for (let vertex = 0; vertex < vertices.length; vertex++) {
            for (let axis = 0; axis < 4; axis++) {
                const neighbor = vertex ^ (1 << axis);
                if (vertex < neighbor) edges.push([vertex, neighbor]);
            }
        }

        const phi = (1 + Math.sqrt(5)) / 2;
        const baseObjectVertices = [
            [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
            [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
            [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
        ].map(([x, y, z]) => {
            const length = Math.sqrt(x * x + y * y + z * z);
            return [x / length, y / length, z / length];
        });
        const objectFaces = [
            [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
            [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
            [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
            [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
        ];
        const objectVertices = baseObjectVertices.slice();
        const midpointCache = new Map();

        function getMidpoint(start, end) {
            const key = `${Math.min(start, end)}:${Math.max(start, end)}`;
            if (midpointCache.has(key)) return midpointCache.get(key);

            const startVertex = objectVertices[start];
            const endVertex = objectVertices[end];
            const midpoint = [
                (startVertex[0] + endVertex[0]) / 2,
                (startVertex[1] + endVertex[1]) / 2,
                (startVertex[2] + endVertex[2]) / 2
            ];
            const length = Math.sqrt(midpoint[0] ** 2 + midpoint[1] ** 2 + midpoint[2] ** 2);
            const index = objectVertices.push(midpoint.map(value => value / length)) - 1;
            midpointCache.set(key, index);
            return index;
        }

        const subdividedFaces = [];
        objectFaces.forEach(([a, b, c]) => {
            const ab = getMidpoint(a, b);
            const bc = getMidpoint(b, c);
            const ca = getMidpoint(c, a);
            subdividedFaces.push(
                [a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]
            );
        });
        const objectEdges = [];
        const objectEdgeKeys = new Set();

        subdividedFaces.forEach(face => {
            for (let side = 0; side < 3; side++) {
                const start = face[side];
                const end = face[(side + 1) % 3];
                const key = `${Math.min(start, end)}:${Math.max(start, end)}`;
                if (objectEdgeKeys.has(key)) continue;
                objectEdgeKeys.add(key);
                objectEdges.push([start, end]);
            }
        });

        const particles = Array.from({ length: 450 }, () => ({
            x: Math.random(),
            y: Math.random(),
            size: Math.random() * 1.8 + 1,
            phase: Math.random() * Math.PI * 2
        }));
        let width = 0;
        let height = 0;
        let pixelRatio = 1;
        let currentSlide = 0;
        let targetSlide = 0;
        let pointerActivity = 0;
        const pointer = { x: 0, y: 0 };
        const pointerTarget = { x: 0, y: 0 };

        function updatePointer(event) {
            const interactionScale = reducedMotion ? 0.55 : 1;
            pointerTarget.x = (event.clientX / window.innerWidth - 0.5) * 2 * interactionScale;
            pointerTarget.y = (event.clientY / window.innerHeight - 0.5) * 2 * interactionScale;
            pointerActivity = 1;
        }

        window.addEventListener("presentation:slidechange", event => {
            const index = event.detail && event.detail.index;
            if (Number.isInteger(index) && index >= 0) targetSlide = index;
        });
        window.addEventListener("pointermove", updatePointer, { passive: true });
        window.addEventListener("pointerdown", updatePointer, { passive: true });

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        }

        function draw(timestamp) {
            const elapsed = timestamp * 0.001 * motionScale;
            const particleElapsed = timestamp * 0.001 * (reducedMotion ? 0.65 : 1);
            const compactViewport = width <= 720;
            const slideEase = reducedMotion ? 0.035 : 0.075;
            const pointerEase = reducedMotion ? 0.08 : 0.14;
            currentSlide += (targetSlide - currentSlide) * slideEase;
            pointer.x += (pointerTarget.x - pointer.x) * pointerEase;
            pointer.y += (pointerTarget.y - pointer.y) * pointerEase;
            pointerActivity = Math.max(0, pointerActivity - 0.015);
            const slideOffsetX = Math.sin(currentSlide * 0.65) * width * 0.02;
            const slideOffsetY = Math.cos(currentSlide * 0.65) * height * 0.008;
            const centerX = width * (compactViewport ? 0.58 : 0.72) + slideOffsetX + pointer.x * width * 0.025;
            const centerY = height * 0.46 + slideOffsetY + pointer.y * height * 0.015;
            const touchX = (pointer.x * 0.5 + 0.5) * width;
            const touchY = (pointer.y * 0.5 + 0.5) * height;
            const touchRadius = Math.min(width * 0.42, compactViewport ? 180 : 260);
            const sceneScale = Math.min(width, height) * (compactViewport ? 0.15 : 0.21);
            const xwAngle = elapsed * 0.19 + currentSlide * 0.035 + pointer.x * 0.06;
            const ywAngle = elapsed * 0.13;
            const zwAngle = elapsed * 0.09;
            const xyAngle = elapsed * 0.08 + pointer.y * 0.05;
            const projected = vertices.map(vertex => {
                let [x, y, z, w] = vertex;
                let rotated = x * Math.cos(xwAngle) - w * Math.sin(xwAngle);
                w = x * Math.sin(xwAngle) + w * Math.cos(xwAngle);
                x = rotated;
                rotated = y * Math.cos(ywAngle) - w * Math.sin(ywAngle);
                w = y * Math.sin(ywAngle) + w * Math.cos(ywAngle);
                y = rotated;
                rotated = z * Math.cos(zwAngle) - w * Math.sin(zwAngle);
                w = z * Math.sin(zwAngle) + w * Math.cos(zwAngle);
                z = rotated;
                rotated = x * Math.cos(xyAngle) - y * Math.sin(xyAngle);
                y = x * Math.sin(xyAngle) + y * Math.cos(xyAngle);
                x = rotated;

                const perspective = 3.8 / (3.8 - w);
                const depth = 5 / (5 - z * perspective * 0.25);
                return {
                    x: centerX + x * perspective * sceneScale * depth,
                    y: centerY - y * perspective * sceneScale * depth
                };
            });

            context.clearRect(0, 0, width, height);
            context.fillStyle = "#d6b36a";
            particles.forEach(particle => {
                context.globalAlpha = 0.32 + (Math.sin(particleElapsed * 1.4 + particle.phase) + 1) * 0.22;
                let particleX = (particle.x * width + slideOffsetX + pointer.x * width * 0.018
                    + Math.sin(particleElapsed * 1.05 + particle.phase) * 8 + width) % width;
                let particleY = (particle.y * height + slideOffsetY + pointer.y * height * 0.012
                    + Math.cos(particleElapsed * 0.8 + particle.phase) * 10 + height) % height;
                const dx = particleX - touchX;
                const dy = particleY - touchY;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (pointerActivity > 0 && distance > 0 && distance < touchRadius) {
                    const falloff = 1 - distance / touchRadius;
                    const ripple = 0.65 + Math.sin(particleElapsed * 5 - distance * 0.04) * 0.35;
                    const force = falloff * pointerActivity * (compactViewport ? 32 : 48) * ripple;
                    particleX += dx / distance * force;
                    particleY += dy / distance * force;
                }

                context.beginPath();
                context.arc(particleX, particleY, particle.size, 0, Math.PI * 2);
                context.fill();
            });

            context.globalAlpha = 1;
            if (pointerActivity > 0.02) {
                context.beginPath();
                context.arc(touchX, touchY, touchRadius * (1 - pointerActivity * 0.65), 0, Math.PI * 2);
                context.strokeStyle = `rgba(255, 223, 154, ${pointerActivity * 0.38})`;
                context.lineWidth = 1.5;
                context.stroke();
            }

            const ringRadius = sceneScale * 2.8;
            const ringTilt = 1.1;
            const ringRotation = elapsed * 0.08 + currentSlide * 0.035;
            context.beginPath();
            for (let index = 0; index <= 90; index++) {
                const angle = index / 90 * Math.PI * 2 + ringRotation;
                const x = Math.cos(angle) * ringRadius;
                const y = Math.sin(angle) * ringRadius * Math.cos(ringTilt);
                const z = Math.sin(angle) * ringRadius * Math.sin(ringTilt);
                const perspective = 4 / (4 - z * 0.04);
                const pointX = centerX + x * perspective;
                const pointY = centerY - y * perspective;
                if (index === 0) context.moveTo(pointX, pointY);
                else context.lineTo(pointX, pointY);
            }
            context.closePath();
            context.strokeStyle = "rgba(214, 179, 106, 0.5)";
            context.lineWidth = compactViewport ? 1.2 : 1;
            context.shadowColor = "rgba(214, 179, 106, 0.35)";
            context.shadowBlur = 7;
            context.stroke();
            context.shadowBlur = 0;

            const objectScale = sceneScale * (compactViewport ? 1.9 : 1.05);
            const objectRotation = elapsed * 0.16 + currentSlide * 0.2 + pointer.x * 0.12;
            const objectTilt = elapsed * 0.12 + pointer.y * 0.1;
            const projectedObject = objectVertices.map(([x, y, z]) => {
                const rotatedX = x * Math.cos(objectRotation) - z * Math.sin(objectRotation);
                const rotatedZ = x * Math.sin(objectRotation) + z * Math.cos(objectRotation);
                const rotatedY = y * Math.cos(objectTilt) - rotatedZ * Math.sin(objectTilt);
                const tiltedZ = y * Math.sin(objectTilt) + rotatedZ * Math.cos(objectTilt);
                const perspective = 4.2 / (4.2 - tiltedZ * 0.2);
                return {
                    x: centerX + rotatedX * objectScale * perspective,
                    y: centerY - rotatedY * objectScale * perspective
                };
            });

            context.beginPath();
            objectEdges.forEach(([start, end]) => {
                context.moveTo(projectedObject[start].x, projectedObject[start].y);
                context.lineTo(projectedObject[end].x, projectedObject[end].y);
            });
            context.strokeStyle = "rgba(214, 179, 106, 0.42)";
            context.lineWidth = compactViewport ? 1.1 : 0.9;
            context.stroke();

            context.beginPath();
            edges.forEach(([start, end]) => {
                context.moveTo(projected[start].x, projected[start].y);
                context.lineTo(projected[end].x, projected[end].y);
            });
            context.strokeStyle = "rgba(231, 199, 135, 0.68)";
            context.lineWidth = compactViewport ? 1.2 : 1;
            context.shadowColor = "rgba(231, 199, 135, 0.55)";
            context.shadowBlur = 6;
            context.stroke();
            context.shadowBlur = 0;

            context.fillStyle = "#ffdf9a";
            projected.forEach(point => {
                context.beginPath();
                context.arc(point.x, point.y, compactViewport ? 2 : 1.6, 0, Math.PI * 2);
                context.fill();
            });

            context.globalAlpha = 1;
            window.requestAnimationFrame(draw);
        }

        window.addEventListener("resize", resize);
        resize();
        window.requestAnimationFrame(draw);
    }

    if (!window.THREE) {
        console.warn("Three.js did not load; using the Canvas 2D background.");
        startCanvasFallback();
        return;
    }

    const THREE = window.THREE;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let compactViewport = window.innerWidth <= 720;

    const canvas = document.createElement("canvas");
    canvas.id = "hz-3d-bg";

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080808, 0.035);

    const camera = new THREE.PerspectiveCamera(
        55,
        window.innerWidth / window.innerHeight,
        0.1,
        100
    );

    camera.position.z = 9;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true
        });
    } catch (error) {
        console.warn("WebGL could not start; using the Canvas 2D background.", error);
        startCanvasFallback();
        return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    document.body.prepend(canvas);
    let webglAvailable = true;
    canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault();
        webglAvailable = false;
        console.warn("WebGL context was lost; using the Canvas 2D background.");
        renderer.dispose();
        canvas.remove();
        startCanvasFallback();
    }, { once: true });

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 1.2));

    const goldLight = new THREE.PointLight(0xd6b36a, 3, 30);
    goldLight.position.set(3, 3, 5);
    scene.add(goldLight);

    // Main geometric object
    const geometry = new THREE.IcosahedronGeometry(2.1, 1);

    const material = new THREE.MeshStandardMaterial({
        color: 0xb99a5b,
        metalness: 0.85,
        roughness: 0.25,
        wireframe: true,
        transparent: true,
        opacity: 0.35
    });

    const mainObject = new THREE.Mesh(geometry, material);
    mainObject.position.set(3.3, 0, -1);
    scene.add(mainObject);

    // Secondary ring
    const ringGeometry = new THREE.TorusGeometry(2.8, 0.008, 8, 180);

    const ringMaterial = new THREE.MeshBasicMaterial({
        color: 0xd6b36a,
        transparent: true,
        opacity: 0.55
    });

    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.set(3.3, 0, -1);
    ring.rotation.x = 1.1;
    scene.add(ring);

    // Particle field
    const particleCount = 450;
    const positions = new Float32Array(particleCount * 3);
    const basePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = basePositions[i * 3] = (Math.random() - 0.5) * 24;
        positions[i * 3 + 1] = basePositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
        positions[i * 3 + 2] = basePositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }

    const particleGeometry = new THREE.BufferGeometry();
    const particlePositionAttribute = new THREE.BufferAttribute(positions, 3);
    particlePositionAttribute.setUsage(THREE.DynamicDrawUsage);
    particleGeometry.setAttribute("position", particlePositionAttribute);

    const particleMaterial = new THREE.PointsMaterial({
        color: 0xd6b36a,
        size: 0.035,
        transparent: true,
        opacity: 0.7
    });

    const particles = new THREE.Points(
        particleGeometry,
        particleMaterial
    );

    scene.add(particles);

    const hypercubeVertices = Array.from({ length: 16 }, (_, index) => [
        index & 1 ? 1 : -1,
        index & 2 ? 1 : -1,
        index & 4 ? 1 : -1,
        index & 8 ? 1 : -1
    ]);
    const hypercubeEdges = [];

    for (let vertex = 0; vertex < hypercubeVertices.length; vertex++) {
        for (let axis = 0; axis < 4; axis++) {
            const neighbor = vertex ^ (1 << axis);
            if (vertex < neighbor) hypercubeEdges.push([vertex, neighbor]);
        }
    }

    const projectedVertices = new Float32Array(hypercubeVertices.length * 3);
    const hypercubePositions = new Float32Array(hypercubeEdges.length * 6);
    const hypercubeGeometry = new THREE.BufferGeometry();
    const hypercubePositionAttribute = new THREE.BufferAttribute(hypercubePositions, 3);
    hypercubePositionAttribute.setUsage(THREE.DynamicDrawUsage);
    hypercubeGeometry.setAttribute("position", hypercubePositionAttribute);

    const hypercubeMaterial = new THREE.LineBasicMaterial({
        color: 0xe7c787,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
    });
    const hypercube = new THREE.LineSegments(hypercubeGeometry, hypercubeMaterial);
    hypercube.position.copy(mainObject.position);
    hypercube.frustumCulled = false;
    scene.add(hypercube);

    const vertexGeometry = new THREE.BufferGeometry();
    const vertexPositionAttribute = new THREE.BufferAttribute(projectedVertices, 3);
    vertexPositionAttribute.setUsage(THREE.DynamicDrawUsage);
    vertexGeometry.setAttribute("position", vertexPositionAttribute);

    const hypercubeVerticesGlow = new THREE.Points(
        vertexGeometry,
        new THREE.PointsMaterial({
            color: 0xffdf9a,
            size: 0.065,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false
        })
    );
    hypercubeVerticesGlow.position.copy(mainObject.position);
    hypercubeVerticesGlow.frustumCulled = false;
    scene.add(hypercubeVerticesGlow);

    function updateResponsiveLayout() {
        compactViewport = window.innerWidth <= 720;
        const sceneScale = compactViewport ? 0.8 : 1;
        mainObject.scale.setScalar(sceneScale);
        ring.scale.setScalar(sceneScale);
        hypercube.scale.setScalar(sceneScale);
        hypercubeVerticesGlow.scale.setScalar(sceneScale);
        particleMaterial.size = compactViewport ? 0.11 : 0.035;
        particleMaterial.opacity = compactViewport ? 0.9 : 0.7;
        hypercubeMaterial.opacity = compactViewport ? 0.72 : 0.3;
        hypercubeVerticesGlow.material.size = compactViewport ? 0.12 : 0.065;
    }

    updateResponsiveLayout();

    // Mouse interaction
    const mouse = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let pointerActivity = 0;
    const motionScale = reducedMotion ? 0.2 : 1;
    const slidePoses = [
        { objectX: 3.3, objectY: 0, objectZ: -1, cameraX: 0, cameraY: 0, cameraZ: 9, lookX: 0, lookY: 0, rotation: 0, particleRotation: 0 },
        { objectX: -2.9, objectY: -0.3, objectZ: -1.5, cameraX: -0.18, cameraY: -0.08, cameraZ: 8.7, lookX: -0.1, lookY: -0.05, rotation: 0.35, particleRotation: 0.35 },
        { objectX: 3.1, objectY: 0.45, objectZ: -1.3, cameraX: 0.2, cameraY: 0.12, cameraZ: 9.3, lookX: 0.1, lookY: 0.05, rotation: -0.25, particleRotation: -0.25 },
        { objectX: -3.2, objectY: 0.15, objectZ: -0.8, cameraX: -0.22, cameraY: 0.08, cameraZ: 8.65, lookX: -0.12, lookY: 0.04, rotation: 0.55, particleRotation: 0.45 },
        { objectX: 3.5, objectY: -0.4, objectZ: -1.5, cameraX: 0.25, cameraY: -0.1, cameraZ: 9.2, lookX: 0.14, lookY: -0.04, rotation: -0.45, particleRotation: -0.35 },
        { objectX: -2.8, objectY: -0.25, objectZ: -1.2, cameraX: -0.16, cameraY: -0.06, cameraZ: 8.8, lookX: -0.08, lookY: -0.03, rotation: 0.2, particleRotation: 0.25 },
        { objectX: 3.2, objectY: 0.35, objectZ: -0.9, cameraX: 0.18, cameraY: 0.1, cameraZ: 9.25, lookX: 0.1, lookY: 0.05, rotation: -0.35, particleRotation: -0.3 },
        { objectX: -3.15, objectY: 0.35, objectZ: -1.5, cameraX: -0.2, cameraY: 0.1, cameraZ: 8.6, lookX: -0.12, lookY: 0.05, rotation: 0.45, particleRotation: 0.4 },
        { objectX: 3.25, objectY: -0.1, objectZ: -1, cameraX: 0, cameraY: 0, cameraZ: 9, lookX: 0, lookY: 0, rotation: 0, particleRotation: 0 }
    ];
    const currentPose = { ...slidePoses[0] };
    let targetPose = slidePoses[0];

    window.addEventListener("presentation:slidechange", event => {
        const index = event.detail && event.detail.index;
        if (Number.isInteger(index) && slidePoses[index]) {
            targetPose = slidePoses[index];
        }
    });

    function updatePointer(event) {
        const interactionScale = reducedMotion ? 0.55 : 1;
        target.x = (event.clientX / window.innerWidth - 0.5) * 2 * interactionScale;
        target.y = (event.clientY / window.innerHeight - 0.5) * 2 * interactionScale;
        pointerActivity = 1;
    }

    window.addEventListener("pointermove", updatePointer, { passive: true });
    window.addEventListener("pointerdown", updatePointer, { passive: true });

    // Animation
    const clock = new THREE.Clock();

    function updateHypercube(elapsed) {
        const xwAngle = elapsed * 0.19 * motionScale;
        const ywAngle = elapsed * 0.13 * motionScale;
        const zwAngle = elapsed * 0.09 * motionScale;
        const xyAngle = elapsed * 0.08 * motionScale + mouse.x * 0.12;
        const xwCos = Math.cos(xwAngle);
        const xwSin = Math.sin(xwAngle);
        const ywCos = Math.cos(ywAngle);
        const ywSin = Math.sin(ywAngle);
        const zwCos = Math.cos(zwAngle);
        const zwSin = Math.sin(zwAngle);
        const xyCos = Math.cos(xyAngle);
        const xySin = Math.sin(xyAngle);

        hypercubeVertices.forEach((vertex, index) => {
            let x = vertex[0];
            let y = vertex[1];
            let z = vertex[2];
            let w = vertex[3];
            let rotated = x * xwCos - w * xwSin;
            w = x * xwSin + w * xwCos;
            x = rotated;

            rotated = y * ywCos - w * ywSin;
            w = y * ywSin + w * ywCos;
            y = rotated;

            rotated = z * zwCos - w * zwSin;
            w = z * zwSin + w * zwCos;
            z = rotated;

            rotated = x * xyCos - y * xySin;
            y = x * xySin + y * xyCos;
            x = rotated;

            const perspective = 3.8 / (3.8 - w);
            projectedVertices[index * 3] = x * perspective * 1.25;
            projectedVertices[index * 3 + 1] = y * perspective * 1.25;
            projectedVertices[index * 3 + 2] = z * perspective * 1.25;
        });

        hypercubeEdges.forEach((edge, index) => {
            const start = edge[0] * 3;
            const end = edge[1] * 3;
            const offset = index * 6;
            hypercubePositions[offset] = projectedVertices[start];
            hypercubePositions[offset + 1] = projectedVertices[start + 1];
            hypercubePositions[offset + 2] = projectedVertices[start + 2];
            hypercubePositions[offset + 3] = projectedVertices[end];
            hypercubePositions[offset + 4] = projectedVertices[end + 1];
            hypercubePositions[offset + 5] = projectedVertices[end + 2];
        });

        hypercubePositionAttribute.needsUpdate = true;
        vertexPositionAttribute.needsUpdate = true;
    }

    function updateInteractiveParticles(elapsed) {
        pointerActivity = Math.max(0, pointerActivity - 0.015);
        const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
        const cursorX = camera.position.x + mouse.x * halfHeight * camera.aspect;
        const cursorY = camera.position.y - mouse.y * halfHeight;
        const radius = compactViewport ? 2.4 : 3.8;
        const radiusSquared = radius * radius;
        const strength = pointerActivity * (compactViewport ? 1.8 : 2.2);

        for (let i = 0; i < particleCount; i++) {
            const offset = i * 3;
            const baseX = basePositions[offset];
            const baseY = basePositions[offset + 1];
            const baseZ = basePositions[offset + 2];
            const dx = baseX - cursorX;
            const dy = baseY - cursorY;
            const distanceSquared = dx * dx + dy * dy;

            if (distanceSquared < radiusSquared && pointerActivity > 0) {
                const distance = Math.max(Math.sqrt(distanceSquared), 0.001);
                const falloff = 1 - distance / radius;
                const ripple = 0.65 + Math.sin(elapsed * 5 - distance * 2.2) * 0.35;
                const displacement = falloff * strength * ripple;
                positions[offset] = baseX + dx / distance * displacement;
                positions[offset + 1] = baseY + dy / distance * displacement;
                positions[offset + 2] = baseZ + Math.sin(elapsed * 4 - distance * 2) * falloff * strength * 0.4;
            } else {
                positions[offset] = baseX;
                positions[offset + 1] = baseY;
                positions[offset + 2] = baseZ;
            }
        }

        particlePositionAttribute.needsUpdate = true;
    }

    function animate() {
        if (!webglAvailable) return;
        requestAnimationFrame(animate);

        const horizontalScale = compactViewport ? 0.1 : 1;
        const cameraDistanceScale = compactViewport ? 1.25 : 1;
        const elapsed = clock.getElapsedTime();
        const poseEase = reducedMotion ? 0.025 : 0.055;

        const pointerEase = reducedMotion ? 0.12 : 0.18;
        mouse.x += (target.x - mouse.x) * pointerEase;
        mouse.y += (target.y - mouse.y) * pointerEase;

        Object.keys(currentPose).forEach(key => {
            currentPose[key] += (targetPose[key] - currentPose[key]) * poseEase;
        });

        const floatOffset = Math.sin(elapsed * 0.24) * 0.08 * motionScale;
        mainObject.position.set(currentPose.objectX * horizontalScale, currentPose.objectY + floatOffset, currentPose.objectZ);
        ring.position.copy(mainObject.position);
        hypercube.position.copy(mainObject.position);
        hypercubeVerticesGlow.position.copy(mainObject.position);
        mainObject.rotation.x = elapsed * 0.12 * motionScale + mouse.y * 0.18 + currentPose.rotation * 0.2;
        mainObject.rotation.y = elapsed * 0.16 * motionScale + mouse.x * 0.22 + currentPose.rotation;

        ring.rotation.z = elapsed * 0.08 * motionScale + currentPose.rotation * 0.35;
        const particleMotionScale = reducedMotion ? 0.65 : 1;
        particles.rotation.set(
            mouse.y * 0.08,
            elapsed * 0.12 * particleMotionScale + currentPose.particleRotation + mouse.x * 0.12,
            mouse.x * 0.06
        );
        goldLight.position.set(currentPose.objectX * horizontalScale + mouse.x * 0.35, 3 + currentPose.objectY, 5);

        updateHypercube(elapsed);

        camera.position.x += (currentPose.cameraX * horizontalScale + mouse.x * 0.35 - camera.position.x) * poseEase;
        camera.position.y += (currentPose.cameraY - mouse.y * 0.25 - camera.position.y) * poseEase;
        camera.position.z += (
            currentPose.cameraZ * cameraDistanceScale + Math.sin(elapsed * 0.18) * 0.12 * motionScale - camera.position.z
        ) * poseEase;

        camera.lookAt(currentPose.lookX * horizontalScale, currentPose.lookY, 0);

        updateInteractiveParticles(elapsed);
        renderer.render(scene, camera);
    }

    animate();

    // Responsive
    window.addEventListener("resize", () => {
        updateResponsiveLayout();
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();

        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    });
})();
