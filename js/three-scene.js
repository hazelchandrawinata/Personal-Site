(() => {
    const canvasId = "hz-3d-bg";
    const compactQuery = window.matchMedia("(max-width: 720px)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    document.documentElement.classList.toggle("is-ios", isIOS);
    const frameDuration = 1000 / (isIOS ? 30 : 60);
    let compactViewport = compactQuery.matches;
    let reducedMotion = reducedMotionQuery.matches;
    function createFrameScheduler(renderFrame) {
        let frameId = 0;
        let nextFrameTime = null;
        let previousFrameTime = null;

        function tick(timestamp) {
            if (nextFrameTime === null) nextFrameTime = timestamp;
            if (timestamp + 1 >= nextFrameTime) {
                const deltaSeconds = previousFrameTime === null
                    ? 1 / 60
                    : Math.min(Math.max((timestamp - previousFrameTime) / 1000, 0), 0.05);
                previousFrameTime = timestamp;
                renderFrame(timestamp, deltaSeconds);
                nextFrameTime += frameDuration;
                if (nextFrameTime <= timestamp) nextFrameTime = timestamp + frameDuration;
            }
            frameId = window.requestAnimationFrame(tick);
        }

        return {
            request() {
                frameId = window.requestAnimationFrame(tick);
                return frameId;
            },
            cancel() {
                window.cancelAnimationFrame(frameId);
                frameId = 0;
                nextFrameTime = null;
            }
        };
    }

    const stateFields = [
        "cameraX", "cameraY", "cameraZ", "lookX", "lookY", "cubeScale",
        "connectionCount", "lineOpacity", "glowOpacity", "particleSpeed",
        "particleOpacity", "floatAmplitude", "rotationSpeed", "rotationSpread",
        "lightIntensity"
    ];
    const animationStates = [
        {
            theme: "Digital Identity",
            nodes: [[0.19, 0.30, -0.25], [0.52, 0.20, 0.35], [0.82, 0.42, -0.5], [0.70, 0.75, 0.2], [0.30, 0.72, -0.1]],
            compactNodes: [[0.70, 0.19, -0.25], [0.83, 0.17, 0.35], [0.93, 0.19, -0.5], [0.89, 0.27, 0.2], [0.73, 0.27, -0.1]],
            cameraX: 0, cameraY: 0, cameraZ: 9.5, lookX: 0, lookY: 0,
            cubeScale: 1, connectionCount: 7, lineOpacity: 0.12, glowOpacity: 0.045,
            particleSpeed: 0.11, particleOpacity: 0.5, floatAmplitude: 0.075,
            rotationSpeed: 0.11, rotationSpread: 0.19, lightIntensity: 0.55,
            cubeColors: [0x00f5ff, 0x8b5cf6], connectionColor: 0x00f5ff, particleColor: 0x8b5cf6
        },
        {
            theme: "Neural Network",
            nodes: [[0.29, 0.34, -0.2], [0.50, 0.22, 0.25], [0.71, 0.34, -0.25], [0.65, 0.65, 0.3], [0.35, 0.65, -0.15]],
            compactNodes: [[0.72, 0.20, -0.2], [0.82, 0.17, 0.25], [0.92, 0.20, -0.25], [0.90, 0.27, 0.3], [0.75, 0.27, -0.15]],
            cameraX: 0, cameraY: 0, cameraZ: 8.9, lookX: 0, lookY: 0,
            cubeScale: 0.94, connectionCount: 10, lineOpacity: 0.16, glowOpacity: 0.06,
            particleSpeed: 0.2, particleOpacity: 0.62, floatAmplitude: 0.065,
            rotationSpeed: 0.15, rotationSpread: 0.045, lightIntensity: 0.7,
            cubeColors: [0x00f5ff, 0x8b5cf6], connectionColor: 0x00f5ff, particleColor: 0x00f5ff
        },
        {
            theme: "Education",
            nodes: [[0.50, 0.17, 0], [0.31, 0.38, -0.2], [0.69, 0.38, 0.2], [0.39, 0.67, -0.15], [0.61, 0.67, 0.15]],
            compactNodes: [[0.83, 0.16, 0], [0.73, 0.21, -0.2], [0.93, 0.21, 0.2], [0.76, 0.27, -0.15], [0.90, 0.27, 0.15]],
            cameraX: 0, cameraY: -0.08, cameraZ: 10.2, lookX: 0, lookY: 0.08,
            cubeScale: 0.9, connectionCount: 6, lineOpacity: 0.1, glowOpacity: 0.035,
            particleSpeed: 0.075, particleOpacity: 0.42, floatAmplitude: 0.035,
            rotationSpeed: 0.075, rotationSpread: 0.16, lightIntensity: 0.42,
            cubeColors: [0x8b5cf6, 0x00f5ff], connectionColor: 0x8b5cf6, particleColor: 0x00f5ff
        },
        {
            theme: "Research and Analysis",
            nodes: [[0.50, 0.18, 0.2], [0.81, 0.39, -0.2], [0.69, 0.74, 0.3], [0.31, 0.74, -0.3], [0.19, 0.39, 0.1]],
            compactNodes: [[0.83, 0.16, 0.2], [0.93, 0.20, -0.2], [0.91, 0.27, 0.3], [0.75, 0.27, -0.3], [0.70, 0.20, 0.1]],
            cameraX: 0, cameraY: 0, cameraZ: 10.5, lookX: 0, lookY: 0,
            cubeScale: 1.05, connectionCount: 10, lineOpacity: 0.16, glowOpacity: 0.065,
            particleSpeed: 0.19, particleOpacity: 0.62, floatAmplitude: 0.09,
            rotationSpeed: 0.16, rotationSpread: 0.25, lightIntensity: 0.72,
            cubeColors: [0x8b5cf6, 0x00f5ff], connectionColor: 0x8b5cf6, particleColor: 0x00f5ff
        },
        {
            theme: "Achievements",
            nodes: [[0.16, 0.78, -0.2], [0.34, 0.62, 0.2], [0.51, 0.48, -0.25], [0.68, 0.33, 0.25], [0.85, 0.18, -0.1]],
            compactNodes: [[0.68, 0.27, -0.2], [0.75, 0.25, 0.2], [0.83, 0.22, -0.25], [0.89, 0.19, 0.25], [0.93, 0.16, -0.1]],
            cameraX: 0.08, cameraY: -0.08, cameraZ: 9.2, lookX: 0, lookY: 0,
            cubeScale: 0.97, connectionCount: 8, lineOpacity: 0.15, glowOpacity: 0.06,
            particleSpeed: 0.14, particleOpacity: 0.58, floatAmplitude: 0.1,
            rotationSpeed: 0.13, rotationSpread: 0.2, lightIntensity: 0.78,
            cubeColors: [0x00f5ff, 0x8b5cf6], connectionColor: 0x00f5ff, particleColor: 0x8b5cf6
        },
        {
            theme: "Skills and Expertise",
            nodes: [[0.28, 0.28, 0.2], [0.72, 0.28, -0.2], [0.50, 0.50, 0.3], [0.28, 0.72, -0.25], [0.72, 0.72, 0.1]],
            compactNodes: [[0.72, 0.17, 0.2], [0.91, 0.17, -0.2], [0.82, 0.22, 0.3], [0.72, 0.27, -0.25], [0.91, 0.27, 0.1]],
            cameraX: 0, cameraY: 0, cameraZ: 10.1, lookX: 0, lookY: 0,
            cubeScale: 0.92, connectionCount: 8, lineOpacity: 0.13, glowOpacity: 0.045,
            particleSpeed: 0.1, particleOpacity: 0.5, floatAmplitude: 0.05,
            rotationSpeed: 0.09, rotationSpread: 0.14, lightIntensity: 0.48,
            cubeColors: [0x8b5cf6, 0x00f5ff], connectionColor: 0x8b5cf6, particleColor: 0x00f5ff
        },
        {
            theme: "Vision and Principles",
            nodes: [[0.15, 0.57, -0.2], [0.33, 0.43, 0.15], [0.50, 0.34, -0.25], [0.67, 0.43, 0.25], [0.85, 0.57, -0.1]],
            compactNodes: [[0.68, 0.24, -0.2], [0.75, 0.21, 0.15], [0.83, 0.19, -0.25], [0.89, 0.21, 0.25], [0.93, 0.24, -0.1]],
            cameraX: 0, cameraY: 0.08, cameraZ: 11, lookX: 0, lookY: 0,
            cubeScale: 1.02, connectionCount: 7, lineOpacity: 0.11, glowOpacity: 0.04,
            particleSpeed: 0.07, particleOpacity: 0.42, floatAmplitude: 0.04,
            rotationSpeed: 0.065, rotationSpread: 0.1, lightIntensity: 0.42,
            cubeColors: [0x00f5ff, 0x8b5cf6], connectionColor: 0x00f5ff, particleColor: 0x8b5cf6
        },
        {
            theme: "Closing",
            nodes: [[0.33, 0.34, -0.15], [0.67, 0.34, 0.2], [0.73, 0.57, -0.2], [0.50, 0.73, 0.25], [0.27, 0.57, -0.1]],
            compactNodes: [[0.74, 0.18, -0.15], [0.88, 0.18, 0.2], [0.93, 0.23, -0.2], [0.83, 0.27, 0.25], [0.72, 0.23, -0.1]],
            cameraX: 0, cameraY: 0, cameraZ: 9.8, lookX: 0, lookY: 0,
            cubeScale: 0.9, connectionCount: 7, lineOpacity: 0.1, glowOpacity: 0.035,
            particleSpeed: 0.055, particleOpacity: 0.4, floatAmplitude: 0.03,
            rotationSpeed: 0.055, rotationSpread: 0.12, lightIntensity: 0.36,
            cubeColors: [0x8b5cf6, 0x00f5ff], connectionColor: 0x8b5cf6, particleColor: 0x00f5ff
        }
    ];
    const currencyRoute = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]];
    const currencyColors = [0xc6a56b, 0x00f5ff, 0x8b5cf6];
    const initialActiveSlide = document.querySelector(".slide.is-active");
    const activeSlideNumber = initialActiveSlide ? Number(initialActiveSlide.id.replace("slide-", "")) : 1;
    const initialStateIndex = Number.isInteger(activeSlideNumber)
        && activeSlideNumber >= 1
        && activeSlideNumber <= animationStates.length
        ? activeSlideNumber - 1
        : 0;
    const initialState = animationStates[initialStateIndex];
    let activeStateIndex = initialStateIndex;
    const startNodes = [[0.04, 0.22, -0.2], [0.5, 0.04, 0.2], [0.96, 0.30, -0.2], [0.88, 0.96, 0.2], [0.06, 0.82, -0.1]];
    const compactStartNodes = [[0.66, 0.18, -0.2], [0.82, 0.16, 0.2], [0.94, 0.18, -0.2], [0.92, 0.29, 0.2], [0.67, 0.28, -0.1]];
    let targetDesktopNodes = initialState.nodes.map(node => node.slice());
    let targetCompactNodes = initialState.compactNodes.map(node => node.slice());

    function createRandomLayout(nodes, compact) {
        let minX = 1;
        let maxX = 0;
        let minY = 1;
        let maxY = 0;
        for (let index = 0; index < nodes.length; index++) {
            minX = Math.min(minX, nodes[index][0]);
            maxX = Math.max(maxX, nodes[index][0]);
            minY = Math.min(minY, nodes[index][1]);
            maxY = Math.max(maxY, nodes[index][1]);
        }
        const centerX = (minX + maxX) * 0.5;
        const centerY = (minY + maxY) * 0.5;
        const angle = (Math.random() - 0.5) * (compact ? 0.6 : 1.1);
        const scaleX = 0.9 + Math.random() * 0.2;
        const scaleY = 0.9 + Math.random() * 0.2;
        const offsetX = (Math.random() - 0.5) * (compact ? 0.05 : 0.1);
        const offsetY = (Math.random() - 0.5) * (compact ? 0.03 : 0.08);
        const jitterX = compact ? 0.012 : 0.045;
        const jitterY = compact ? 0.01 : 0.035;
        const cosine = Math.cos(angle);
        const sine = Math.sin(angle);

        return nodes.map(node => {
            const x = (node[0] - centerX) * scaleX;
            const y = (node[1] - centerY) * scaleY;
            const nextX = centerX + x * cosine - y * sine
                + offsetX + (Math.random() - 0.5) * jitterX;
            const nextY = centerY + x * sine + y * cosine
                + offsetY + (Math.random() - 0.5) * jitterY;
            return [
                Math.min(Math.max(nextX, compact ? 0.64 : 0.07), compact ? 0.94 : 0.93),
                Math.min(Math.max(nextY, compact ? 0.18 : 0.08), compact ? 0.29 : 0.92),
                node[2] + (Math.random() - 0.5) * (compact ? 0.12 : 0.24)
            ];
        });
    }

    function createCurrentState(state, positions) {
        return { ...state, nodes: positions.map(position => position.slice()) };
    }

    function transitionState(current, target, amount) {
        const targetNodes = compactViewport ? targetCompactNodes : targetDesktopNodes;
        for (let index = 0; index < stateFields.length; index++) {
            const field = stateFields[index];
            current[field] += (target[field] - current[field]) * amount;
        }
        for (let nodeIndex = 0; nodeIndex < current.nodes.length; nodeIndex++) {
            for (let axis = 0; axis < 3; axis++) {
                current.nodes[nodeIndex][axis] += (targetNodes[nodeIndex][axis] - current.nodes[nodeIndex][axis]) * amount;
            }
        }
    }

    function createCanvas() {
        const canvas = document.createElement("canvas");
        canvas.id = canvasId;
        canvas.setAttribute("aria-hidden", "true");
        return canvas;
    }

    function startCanvasFallback() {
        const canvas = createCanvas();
        const context = canvas.getContext("2d");
        if (!context) {
            console.error("Canvas 2D is unavailable; the animated background cannot start.");
            return;
        }

        document.body.prepend(canvas);

        const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [1, 3], [2, 4], [0, 3], [1, 4]];
        const fallbackInitialState = animationStates[activeStateIndex];
        const currentState = createCurrentState(
            fallbackInitialState,
            reducedMotion
                ? (compactViewport ? fallbackInitialState.compactNodes : fallbackInitialState.nodes)
                : (compactViewport ? compactStartNodes : startNodes)
        );
        let targetState = fallbackInitialState;
        let targetStateIndex = activeStateIndex;
        const cubeVertices = [
            [-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1],
            [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]
        ];
        const cubeEdges = [
            [0, 1], [0, 2], [1, 3], [2, 3], [4, 5], [4, 6],
            [5, 7], [6, 7], [0, 4], [1, 5], [2, 6], [3, 7]
        ];
        const projectedCubes = currentState.nodes.map(() => cubeVertices.map(() => [0, 0]));
        const particles = Array.from({ length: 18 }, (_, index) => ({
            edge: index % edges.length,
            offset: index / 18
        }));
        const currencyTokens = currencyColors.map((color, index) => ({
            color: `#${color.toString(16).padStart(6, "0")}`,
            offset: index / currencyColors.length
        }));
        const dustParticles = Array.from({ length: 32 }, () => ({
            x: 0,
            y: 0,
            driftX: 0,
            driftY: 0,
            radius: 0,
            opacity: 0
        }));
        const ambientMotes = Array.from({ length: 64 }, (_, index) => {
            const accent = index % 13 === 0 ? "#8b5cf6" : index % 7 === 0 ? "#00f5ff" : "#c6a56b";
            return {
                x: Math.random(),
                y: Math.random(),
                speed: 0.008 + Math.random() * 0.012,
                phase: Math.random() * Math.PI * 2,
                radius: 1 + Math.random() * 0.6,
                opacity: accent === "#c6a56b" ? 0.16 + Math.random() * 0.08 : 0.1 + Math.random() * 0.06,
                color: accent
            };
        });
        let width = 0;
        let height = 0;
        let pixelRatio = 1;
        let fallbackStopped = false;
        let dustBurstStartedAt = 0;
        let dustBurstCount = 0;

        function startDustBurst(index) {
            if (reducedMotion) {
                dustBurstCount = 0;
                return;
            }

            const nodes = compactViewport ? targetCompactNodes : targetDesktopNodes;
            const spread = Math.min(width, height) * 0.018;
            dustBurstCount = compactViewport ? 16 : dustParticles.length;
            for (let particleIndex = 0; particleIndex < dustBurstCount; particleIndex++) {
                const particle = dustParticles[particleIndex];
                const node = nodes[particleIndex % nodes.length];
                particle.x = node[0] * width + (Math.random() - 0.5) * spread;
                particle.y = node[1] * height + (Math.random() - 0.5) * spread;
                particle.driftX = (Math.random() - 0.5) * spread * 2;
                particle.driftY = -(0.3 + Math.random()) * spread;
                particle.radius = compactViewport ? 0.9 + Math.random() * 0.5 : 1.2 + Math.random() * 0.6;
                particle.opacity = 0.2 + Math.random() * 0.15;
            }
            dustBurstStartedAt = performance.now();
        }

        function resize() {
            compactViewport = compactQuery.matches;
            width = window.innerWidth;
            height = window.innerHeight;
            pixelRatio = Math.min(window.devicePixelRatio || 1, compactViewport ? 1 : 1.25);
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            if (compactViewport) dustBurstCount = Math.min(dustBurstCount, 16);
            if (reducedMotion && !document.hidden) draw(0);
        }

        function draw(timestamp, deltaSeconds = 1 / 60) {
            if (fallbackStopped) return;
            const stateEase = reducedMotion
                ? 1
                : 1 - Math.pow(1 - 0.04, deltaSeconds * 60);
            transitionState(currentState, targetState, stateEase);
            const time = reducedMotion ? 0 : timestamp * 0.001;
            const activeEdgeCount = Math.max(1, Math.round(currentState.connectionCount));
            const visualState = animationStates[targetStateIndex];
            context.clearRect(0, 0, width, height);
            context.lineWidth = 1;
            context.shadowBlur = compactViewport ? 3 : 6;

            const ambientCount = compactViewport ? 28 : ambientMotes.length;
            context.shadowBlur = 0;
            for (let index = 0; index < ambientCount; index++) {
                const mote = ambientMotes[index];
                const moteY = ((mote.y - time * mote.speed) % 1 + 1) % 1;
                context.globalAlpha = mote.opacity * (0.72 + Math.sin(time * 0.65 + mote.phase) * 0.28);
                context.fillStyle = mote.color;
                context.beginPath();
                context.arc(mote.x * width, moteY * height, mote.radius, 0, Math.PI * 2);
                context.fill();
            }
            context.globalAlpha = 1;
            context.shadowBlur = compactViewport ? 3 : 6;

            for (let index = 0; index < activeEdgeCount; index++) {
                const start = edges[index][0];
                const end = edges[index][1];
                const color = index % 2 ? "139, 92, 246" : "0, 245, 255";
                context.beginPath();
                context.moveTo(currentState.nodes[start][0] * width, currentState.nodes[start][1] * height);
                context.lineTo(currentState.nodes[end][0] * width, currentState.nodes[end][1] * height);
                context.strokeStyle = `rgba(${color}, ${currentState.lineOpacity})`;
                context.shadowColor = `rgba(${color}, ${currentState.glowOpacity * 8})`;
                context.stroke();
            }

            for (let index = 0; index < currentState.nodes.length; index++) {
                const node = currentState.nodes[index];
                const color = `#${visualState.cubeColors[index % 2].toString(16).padStart(6, "0")}`;
                const size = Math.min(width, height) * (compactViewport ? 0.025 : 0.032) * currentState.cubeScale;
                const angle = time * currentState.rotationSpeed * (index % 2 ? -1 : 1) + index * currentState.rotationSpread;
                const projected = projectedCubes[index];
                cubeVertices.forEach(([x, y, z], vertexIndex) => {
                    const rotatedX = x * Math.cos(angle) - z * Math.sin(angle);
                    const rotatedZ = x * Math.sin(angle) + z * Math.cos(angle);
                    const tiltY = y * Math.cos(angle * 0.7) - rotatedZ * Math.sin(angle * 0.7);
                    projected[vertexIndex][0] = node[0] * width + rotatedX * size;
                    projected[vertexIndex][1] = node[1] * height + tiltY * size
                        - Math.sin(time * 0.55 + index * 1.7) * currentState.floatAmplitude * Math.min(width, height);
                });

                context.beginPath();
                cubeEdges.forEach(([start, end]) => {
                    context.moveTo(projected[start][0], projected[start][1]);
                    context.lineTo(projected[end][0], projected[end][1]);
                });
                context.strokeStyle = color;
                context.globalAlpha = 0.4;
                context.shadowColor = color;
                context.stroke();
                context.globalAlpha = 1;
            }

            context.shadowBlur = 0;
            const activeParticleCount = compactViewport ? 8 : particles.length;
            for (let particleIndex = 0; particleIndex < activeParticleCount; particleIndex++) {
                const particle = particles[particleIndex];
                const edgeIndex = particle.edge % activeEdgeCount;
                const start = edges[edgeIndex][0];
                const end = edges[edgeIndex][1];
                const progress = reducedMotion ? particle.offset : (time * currentState.particleSpeed + particle.offset) % 1;
                const x = currentState.nodes[start][0]
                    + (currentState.nodes[end][0] - currentState.nodes[start][0]) * progress;
                const y = currentState.nodes[start][1]
                    + (currentState.nodes[end][1] - currentState.nodes[start][1]) * progress;
                context.beginPath();
                context.arc(x * width, y * height, compactViewport ? 1 : 1.35, 0, Math.PI * 2);
                context.fillStyle = `#${visualState.particleColor.toString(16).padStart(6, "0")}`;
                context.globalAlpha = currentState.particleOpacity;
                context.fill();
            }
            const activeCurrencyCount = compactViewport ? 2 : currencyTokens.length;
            for (let tokenIndex = 0; tokenIndex < activeCurrencyCount; tokenIndex++) {
                const token = currencyTokens[tokenIndex];
                const routePosition = ((time * 0.025 + token.offset) % 1) * currencyRoute.length;
                const routeIndex = Math.floor(routePosition);
                const progress = routePosition - routeIndex;
                const start = currencyRoute[routeIndex][0];
                const end = currencyRoute[routeIndex][1];
                const x = currentState.nodes[start][0]
                    + (currentState.nodes[end][0] - currentState.nodes[start][0]) * progress;
                const y = currentState.nodes[start][1]
                    + (currentState.nodes[end][1] - currentState.nodes[start][1]) * progress;
                const radius = compactViewport ? 3 : 4;
                context.globalAlpha = 0.52;
                context.strokeStyle = token.color;
                context.lineWidth = 1;
                context.beginPath();
                context.arc(x * width, y * height, radius, 0, Math.PI * 2);
                context.stroke();
                context.globalAlpha = 0.24;
                context.beginPath();
                context.arc(x * width, y * height, radius * 0.42, 0, Math.PI * 2);
                context.fillStyle = token.color;
                context.fill();
            }
            if (dustBurstCount > 0) {
                const progress = Math.min(Math.max((timestamp - dustBurstStartedAt) / 1300, 0), 1);
                const fade = (1 - progress) * (1 - progress);
                context.shadowBlur = compactViewport ? 1 : 2;
                context.fillStyle = "#c6a56b";
                for (let particleIndex = 0; particleIndex < dustBurstCount; particleIndex++) {
                    const particle = dustParticles[particleIndex];
                    context.globalAlpha = particle.opacity * fade;
                    context.beginPath();
                    context.arc(
                        particle.x + particle.driftX * progress,
                        particle.y + particle.driftY * progress,
                        particle.radius,
                        0,
                        Math.PI * 2
                    );
                    context.fill();
                }
                if (progress >= 1) dustBurstCount = 0;
            }
            context.globalAlpha = 1;
        }

        const frameScheduler = createFrameScheduler(draw);

        function stop() {
            fallbackStopped = true;
            frameScheduler.cancel();
            window.removeEventListener("resize", resize);
            window.removeEventListener("presentation:slidechange", handleSlideChange);
            document.removeEventListener("visibilitychange", handleVisibility);
            if (reducedMotionQuery.removeEventListener) {
                reducedMotionQuery.removeEventListener("change", handleMotionChange);
            } else if (reducedMotionQuery.removeListener) {
                reducedMotionQuery.removeListener(handleMotionChange);
            }
            canvas.remove();
        }

        function handleVisibility() {
            if (document.hidden) {
                frameScheduler.cancel();
            } else if (!reducedMotion) {
                frameScheduler.request();
            } else {
                draw(0);
            }
        }

        function handleSlideChange(event) {
            const index = event.detail && event.detail.index;
            if (!Number.isInteger(index) || !animationStates[index]) return;
            const changed = index !== activeStateIndex;
            activeStateIndex = index;
            targetState = animationStates[index];
            targetStateIndex = index;
            if (changed) {
                targetDesktopNodes = createRandomLayout(targetState.nodes, false);
                targetCompactNodes = createRandomLayout(targetState.compactNodes, true);
                startDustBurst(index);
            }
            if (reducedMotion && !document.hidden) draw(0);
        }

        function handleMotionChange(event) {
            reducedMotion = event.matches;
            frameScheduler.cancel();
            if (reducedMotion) dustBurstCount = 0;
            if (reducedMotion && !document.hidden) draw(0);
            else if (!document.hidden) frameScheduler.request();
        }

        window.addEventListener("presentation:slidechange", handleSlideChange);
        window.addEventListener("resize", resize, { passive: true });
        document.addEventListener("visibilitychange", handleVisibility);
        if (reducedMotionQuery.addEventListener) {
            reducedMotionQuery.addEventListener("change", handleMotionChange);
        } else if (reducedMotionQuery.addListener) {
            reducedMotionQuery.addListener(handleMotionChange);
        }
        resize();
        if (!reducedMotion && !document.hidden) frameScheduler.request();

        return stop;
    }

    if (!window.THREE) {
        console.warn("Three.js did not load; using the lightweight Canvas 2D background.");
        startCanvasFallback();
        return;
    }

    const THREE = window.THREE;
    const canvas = createCanvas();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 9.5;
    const referenceCameraZ = 9.5;
    const referenceVisibleHeight = 2 * referenceCameraZ * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: !compactViewport,
            powerPreference: "low-power"
        });
    } catch (error) {
        console.warn("WebGL could not start; using the lightweight Canvas 2D background.", error);
        startCanvasFallback();
        return;
    }

    document.body.prepend(canvas);
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.NoToneMapping;

    const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [1, 3], [2, 4], [0, 3], [1, 4]];
    const currentState = createCurrentState(
        initialState,
        reducedMotion
            ? (compactViewport ? initialState.compactNodes : initialState.nodes)
            : (compactViewport ? compactStartNodes : startNodes)
    );
    let targetState = initialState;
    let targetStateIndex = initialStateIndex;
    const statePalettes = animationStates.map(state => ({
        cubeColors: state.cubeColors.map(color => new THREE.Color(color)),
        connectionColor: new THREE.Color(state.connectionColor),
        particleColor: new THREE.Color(state.particleColor)
    }));
    const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
    const cubeMaterials = [
        new THREE.MeshStandardMaterial({
            color: 0x00f5ff,
            emissive: 0x00f5ff,
            emissiveIntensity: 0.18,
            metalness: 0.35,
            roughness: 0.48,
            wireframe: true,
            transparent: true,
            opacity: 0.4
        }),
        new THREE.MeshStandardMaterial({
            color: 0x8b5cf6,
            emissive: 0x8b5cf6,
            emissiveIntensity: 0.18,
            metalness: 0.35,
            roughness: 0.48,
            wireframe: true,
            transparent: true,
            opacity: 0.4
        })
    ];
    const cubeObjects = animationStates[0].nodes.map((_, index) => {
        const cube = new THREE.Mesh(cubeGeometry, cubeMaterials[index % cubeMaterials.length]);
        scene.add(cube);
        return cube;
    });
    const currencyCoinGeometry = new THREE.CylinderGeometry(0.11, 0.11, 0.022, 32);
    currencyCoinGeometry.rotateX(Math.PI / 2);
    const currencyRimGeometry = new THREE.TorusGeometry(0.092, 0.005, 5, 28);
    const currencyInnerRingGeometry = new THREE.TorusGeometry(0.057, 0.0025, 4, 24);
    const currencyMaterials = currencyColors.map(color => new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.06,
        metalness: 0.7,
        roughness: 0.32
    }));
    const currencyCoins = currencyColors.map((_, index) => {
        const coin = new THREE.Group();
        const body = new THREE.Mesh(currencyCoinGeometry, currencyMaterials[index]);
        const rim = new THREE.Mesh(currencyRimGeometry, currencyMaterials[index]);
        const innerRing = new THREE.Mesh(currencyInnerRingGeometry, currencyMaterials[index]);
        rim.position.z = 0.013;
        innerRing.position.z = 0.014;
        coin.add(body, rim, innerRing);
        scene.add(coin);
        return coin;
    });

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.18);
    const cyanLight = new THREE.PointLight(0x00f5ff, 0.4, 18);
    const purpleLight = new THREE.PointLight(0x8b5cf6, 0.36, 18);
    scene.add(ambientLight, cyanLight, purpleLight);

    const connectionPositions = new Float32Array(edges.length * 2 * 3);
    const connectionGeometry = new THREE.BufferGeometry();
    const connectionPositionAttribute = new THREE.BufferAttribute(connectionPositions, 3);
    connectionPositionAttribute.setUsage(THREE.DynamicDrawUsage);
    connectionGeometry.setAttribute("position", connectionPositionAttribute);
    const connectionGlow = new THREE.LineSegments(
        connectionGeometry,
        new THREE.LineBasicMaterial({
            color: initialState.connectionColor,
            transparent: true,
            opacity: initialState.glowOpacity,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false
        })
    );
    const connections = new THREE.LineSegments(
        connectionGeometry,
        new THREE.LineBasicMaterial({
            color: initialState.connectionColor,
            transparent: true,
            opacity: initialState.lineOpacity,
            depthWrite: false,
            toneMapped: false
        })
    );
    scene.add(connectionGlow, connections);

    const particleCount = 22;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositionAttribute = new THREE.BufferAttribute(particlePositions, 3);
    particlePositionAttribute.setUsage(THREE.DynamicDrawUsage);
    particleGeometry.setAttribute("position", particlePositionAttribute);
    const transactionParticles = new THREE.Points(
        particleGeometry,
        new THREE.PointsMaterial({
            color: initialState.particleColor,
            size: 0.055,
            transparent: true,
            opacity: initialState.particleOpacity,
            depthWrite: false,
            toneMapped: false
        })
    );
    scene.add(transactionParticles);

    const ambientParticleCount = 72;
    const ambientMobileParticleCount = 30;
    const ambientSeeds = new Float32Array(ambientParticleCount * 5);
    const ambientPositions = new Float32Array(ambientParticleCount * 3);
    const ambientColorBases = new Float32Array(ambientParticleCount * 3);
    const ambientColors = new Float32Array(ambientParticleCount * 3);
    for (let index = 0; index < ambientParticleCount; index++) {
        const seedOffset = index * 5;
        const colorOffset = index * 3;
        ambientSeeds[seedOffset] = Math.random();
        ambientSeeds[seedOffset + 1] = Math.random();
        ambientSeeds[seedOffset + 2] = (Math.random() - 0.5) * 0.8;
        ambientSeeds[seedOffset + 3] = 0.008 + Math.random() * 0.012;
        ambientSeeds[seedOffset + 4] = Math.random() * Math.PI * 2;
        if (index % 17 === 0) {
            ambientColorBases[colorOffset] = 0.68;
            ambientColorBases[colorOffset + 1] = 0.52;
            ambientColorBases[colorOffset + 2] = 0.9;
        } else if (index % 7 === 0) {
            ambientColorBases[colorOffset] = 0.4;
            ambientColorBases[colorOffset + 1] = 0.85;
            ambientColorBases[colorOffset + 2] = 0.9;
        } else {
            ambientColorBases[colorOffset] = 0.95;
            ambientColorBases[colorOffset + 1] = 0.82;
            ambientColorBases[colorOffset + 2] = 0.62;
        }
    }
    const ambientDustGeometry = new THREE.BufferGeometry();
    const ambientPositionAttribute = new THREE.BufferAttribute(ambientPositions, 3);
    const ambientColorAttribute = new THREE.BufferAttribute(ambientColors, 3);
    ambientPositionAttribute.setUsage(THREE.DynamicDrawUsage);
    ambientColorAttribute.setUsage(THREE.DynamicDrawUsage);
    ambientDustGeometry.setAttribute("position", ambientPositionAttribute);
    ambientDustGeometry.setAttribute("color", ambientColorAttribute);
    ambientDustGeometry.setDrawRange(0, compactViewport ? ambientMobileParticleCount : ambientParticleCount);
    const ambientDustPoints = new THREE.Points(
        ambientDustGeometry,
        new THREE.PointsMaterial({
            color: 0xffffff,
            size: compactViewport ? 0.06 : 0.07,
            transparent: true,
            opacity: 0.26,
            vertexColors: true,
            depthWrite: false,
            toneMapped: false
        })
    );
    scene.add(ambientDustPoints);

    const dustParticleCount = 36;
    const dustMobileParticleCount = 18;
    const dustPositions = new Float32Array(dustParticleCount * 3);
    const dustOrigins = new Float32Array(dustParticleCount * 3);
    const dustDrift = new Float32Array(dustParticleCount * 3);
    const dustGeometry = new THREE.BufferGeometry();
    const dustPositionAttribute = new THREE.BufferAttribute(dustPositions, 3);
    dustPositionAttribute.setUsage(THREE.DynamicDrawUsage);
    dustGeometry.setAttribute("position", dustPositionAttribute);
    dustGeometry.setDrawRange(0, 0);
    const dustParticles = new THREE.Points(
        dustGeometry,
        new THREE.PointsMaterial({
            color: 0xc6a56b,
            size: compactViewport ? 0.045 : 0.055,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            toneMapped: false
        })
    );
    scene.add(dustParticles);


// ==========================================
// LIVING_METROPOLITAN_PATCH_01
// Persistent procedural metropolitan city
// ==========================================

const metropolitanCity = new THREE.Group();
metropolitanCity.name = "LivingMetropolitan";

const metropolitanGeometries = [];
const metropolitanMaterials = [];

function createCityMaterial(color, roughness = 0.72, metalness = 0.18) {
    const material = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness
    });

    metropolitanMaterials.push(material);
    return material;
}

function trackCityGeometry(geometry) {
    metropolitanGeometries.push(geometry);
    return geometry;
}

const buildingGeometry = trackCityGeometry(
    new THREE.BoxGeometry(1, 1, 1)
);

const buildingMaterial = createCityMaterial(0x18202b, 0.58, 0.32);
const glassMaterial = createCityMaterial(0x243747, 0.3, 0.65);
const roadMaterial = createCityMaterial(0x11151b, 0.92, 0.05);
const groundMaterial = createCityMaterial(0x171c23, 0.95, 0.02);
const markingMaterial = createCityMaterial(0x9b835c, 0.7, 0.15);

const buildingData = [];

let buildingSeed = 417;

function cityRandom() {
    buildingSeed = (buildingSeed * 16807) % 2147483647;
    return (buildingSeed - 1) / 2147483646;
}

// Procedural metropolitan blocks
for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 13; column++) {

        const x = (column - 6) * 2.15 + (row % 2) * 0.65;
        const z = -3 - row * 2.7;

        const width = 1.15 + cityRandom() * 0.55;
        const depth = 1.15 + cityRandom() * 0.75;
        const height = 2.2 + cityRandom() * 5.2;

        buildingData.push({
            x,
            y: -3.45 + height / 2,
            z,
            width,
            height,
            depth
        });
    }
}

const buildings = new THREE.InstancedMesh(
    buildingGeometry,
    buildingMaterial,
    buildingData.length
);

const buildingDummy = new THREE.Object3D();

buildingData.forEach((building, index) => {
    buildingDummy.position.set(
        building.x,
        building.y,
        building.z
    );

    buildingDummy.scale.set(
        building.width,
        building.height,
        building.depth
    );

    buildingDummy.updateMatrix();
    buildings.setMatrixAt(index, buildingDummy.matrix);
});

buildings.instanceMatrix.needsUpdate = true;
metropolitanCity.add(buildings);

// Repeated illuminated architectural windows
const windowGeometry = trackCityGeometry(
    new THREE.PlaneGeometry(0.105, 0.075)
);

const windowMaterial = new THREE.MeshBasicMaterial({
    color: 0xc6a56b,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide
});

metropolitanMaterials.push(windowMaterial);

let windowCapacity = 0;

buildingData.forEach(building => {
    const columns = Math.max(2, Math.floor(building.width / 0.2));
    const rows = Math.max(2, Math.floor(building.height / 0.3));

    windowCapacity += columns * rows;
});

const windows = new THREE.InstancedMesh(
    windowGeometry,
    windowMaterial,
    windowCapacity
);

let windowIndex = 0;

buildingData.forEach(building => {
    const columns = Math.max(2, Math.floor(building.width / 0.2));
    const rows = Math.max(2, Math.floor(building.height / 0.3));

    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {

            // Keep some windows naturally unlit.
            if (cityRandom() > 0.68) continue;

            buildingDummy.position.set(
                building.x - building.width / 2 +
                    (column + 0.5) * building.width / columns,

                -3.45 + (row + 0.5) * building.height / rows,

                building.z + building.depth / 2 + 0.012
            );

            buildingDummy.rotation.set(0, 0, 0);

            buildingDummy.scale.set(1, 1, 1);
            buildingDummy.updateMatrix();

            windows.setMatrixAt(windowIndex++, buildingDummy.matrix);
        }
    }
});

windows.count = windowIndex;
windows.instanceMatrix.needsUpdate = true;
metropolitanCity.add(windows);

// Ground and road infrastructure
const ground = new THREE.Mesh(
    trackCityGeometry(new THREE.PlaneGeometry(60, 45)),
    groundMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -3.55, -9);
metropolitanCity.add(ground);

const road = new THREE.Mesh(
    trackCityGeometry(new THREE.PlaneGeometry(2.8, 42)),
    roadMaterial
);

road.rotation.x = -Math.PI / 2;
road.position.set(0, -3.525, -9);
metropolitanCity.add(road);

// Subtle road markings
const markingGeometry = trackCityGeometry(
    new THREE.PlaneGeometry(0.045, 0.75)
);

for (let i = 0; i < 24; i++) {
    const marking = new THREE.Mesh(
        markingGeometry,
        markingMaterial
    );

    marking.rotation.x = -Math.PI / 2;
    marking.position.set(
        0,
        -3.50,
        -19 + i * 0.9
    );

    metropolitanCity.add(marking);
}

// Architectural glass accents
const accentGeometry = trackCityGeometry(
    new THREE.BoxGeometry(1.02, 0.025, 0.025)
);

const accentMaterial = createCityMaterial(0x49677a, 0.35, 0.6);

buildingData.forEach((building, index) => {
    if (index % 4 !== 0) return;

    const accent = new THREE.Mesh(
        accentGeometry,
        accentMaterial
    );

    accent.position.set(
        building.x,
        -3.45 + building.height * 0.72,
        building.z + building.depth / 2 + 0.025
    );

    metropolitanCity.add(accent);
});

metropolitanCity.scale.set(0.84, 0.82, 1);
metropolitanCity.position.y = -0.65;

scene.add(metropolitanCity);

// City lighting
const cityAmbientLight = new THREE.AmbientLight(0x8291a3, 0.62);
const cityDirectionalLight = new THREE.DirectionalLight(0xc5d3e0, 0.68);

cityDirectionalLight.position.set(-5, 10, 8);

metropolitanCity.add(cityAmbientLight);
metropolitanCity.add(cityDirectionalLight);

// ==========================================
// LIVING_METROPOLITAN_PATCH_01B
// Suppress legacy background visuals
// ==========================================

function suppressLegacyVisual(object) {
    if (!object) return;

    if (Array.isArray(object)) {
        object.forEach(item => {
            if (item) item.visible = false;
        });
        return;
    }

    object.visible = false;
}

suppressLegacyVisual(cubeObjects);
suppressLegacyVisual(currencyCoins);
suppressLegacyVisual(connections);
suppressLegacyVisual(connectionGlow);
suppressLegacyVisual(transactionParticles);
console.info(
    "Living Metropolitan initialized:",
    buildingData.length,
    "buildings;",
    windowIndex,
    "window instances."
);

let rendererStopped = false;
    let fallbackStop = null;
    let dustBurstStartedAt = 0;
    let dustActiveCount = 0;
    const pointer = { x: 0, y: 0 };
    const pointerTarget = { x: 0, y: 0 };

    function stopDustBurst() {
        dustActiveCount = 0;
        dustParticles.material.opacity = 0;
        dustGeometry.setDrawRange(0, 0);
    }

    function startDustBurst(index) {
        if (reducedMotion) {
            stopDustBurst();
            return;
        }

        const nodes = compactViewport ? targetCompactNodes : targetDesktopNodes;
        const visibleWidth = referenceVisibleHeight * camera.aspect;
        const spread = compactViewport ? 0.2 : 0.36;
        dustActiveCount = compactViewport ? dustMobileParticleCount : dustParticleCount;
        for (let particleIndex = 0; particleIndex < dustActiveCount; particleIndex++) {
            const node = nodes[particleIndex % nodes.length];
            const offset = particleIndex * 3;
            dustOrigins[offset] = (node[0] - 0.5) * visibleWidth + (Math.random() - 0.5) * spread;
            dustOrigins[offset + 1] = (0.5 - node[1]) * referenceVisibleHeight
                + (Math.random() - 0.5) * spread;
            dustOrigins[offset + 2] = node[2] + (Math.random() - 0.5) * spread;
            dustDrift[offset] = (Math.random() - 0.5) * spread;
            dustDrift[offset + 1] = 0.1 + Math.random() * spread;
            dustDrift[offset + 2] = (Math.random() - 0.5) * spread * 0.35;
            dustPositions[offset] = dustOrigins[offset];
            dustPositions[offset + 1] = dustOrigins[offset + 1];
            dustPositions[offset + 2] = dustOrigins[offset + 2];
        }
        dustBurstStartedAt = performance.now();
        dustParticles.material.opacity = compactViewport ? 0.25 : 0.29;
        dustGeometry.setDrawRange(0, dustActiveCount);
        dustPositionAttribute.needsUpdate = true;
    }

    function resize() {
        compactViewport = compactQuery.matches;
        const width = window.innerWidth;
        const height = window.innerHeight;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, compactViewport ? 1 : 1.35);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height);

        particleGeometry.setDrawRange(0, compactViewport ? 10 : particleCount);
        transactionParticles.material.size = compactViewport ? 0.045 : 0.055;
        ambientDustGeometry.setDrawRange(
            0,
            compactViewport ? ambientMobileParticleCount : ambientParticleCount
        );
        ambientDustPoints.material.size = compactViewport ? 0.06 : 0.07;
        dustParticles.material.size = compactViewport ? 0.045 : 0.055;
        if (dustActiveCount > 0) {
            dustActiveCount = Math.min(dustActiveCount, compactViewport ? dustMobileParticleCount : dustParticleCount);
            dustGeometry.setDrawRange(0, dustActiveCount);
        }
        if (reducedMotion && !document.hidden) render(0);
    }

    function updatePointer(event) {
        if (reducedMotion) return;
        pointerTarget.x = (event.clientX / window.innerWidth - 0.5) * 2;
        pointerTarget.y = (event.clientY / window.innerHeight - 0.5) * 2;
    }

    function render(timestamp, deltaSeconds = 1 / 60) {
        if (rendererStopped || !renderer) return;
        const elapsed = reducedMotion ? 0 : timestamp * 0.001;
        const stateEase = reducedMotion
            ? 1
            : 1 - Math.pow(1 - 0.065, deltaSeconds * 60);
        transitionState(currentState, targetState, stateEase);
        pointer.x += (pointerTarget.x - pointer.x) * 0.045;
        pointer.y += (pointerTarget.y - pointer.y) * 0.045;
        camera.position.x = currentState.cameraX + pointer.x * 0.13;
        camera.position.y = currentState.cameraY - pointer.y * 0.1;
        camera.position.z += (currentState.cameraZ - camera.position.z) * stateEase;
        camera.lookAt(currentState.lookX + pointer.x * 0.1, currentState.lookY - pointer.y * 0.08, 0);

        const visibleWidth = referenceVisibleHeight * camera.aspect;
        const cubeSize = Math.min(referenceVisibleHeight * (compactViewport ? 0.055 : 0.068), 0.82)
            * currentState.cubeScale;
        for (let index = 0; index < cubeObjects.length; index++) {
            const cube = cubeObjects[index];
            const layout = currentState.nodes[index];
            cube.position.set(
                (layout[0] - 0.5) * visibleWidth,
                (0.5 - layout[1]) * referenceVisibleHeight
                    + Math.sin(elapsed * 0.55 + index * 1.7) * currentState.floatAmplitude,
                layout[2]
            );
            cube.scale.setScalar(cubeSize);
            cube.rotation.x = elapsed * currentState.rotationSpeed + index * currentState.rotationSpread;
            cube.rotation.y = elapsed * currentState.rotationSpeed * 1.25
                + index * currentState.rotationSpread * 1.6 + pointer.x * 0.025;
        }

        for (let index = 0; index < edges.length; index++) {
            const from = cubeObjects[edges[index][0]].position;
            const to = cubeObjects[edges[index][1]].position;
            const offset = index * 6;
            connectionPositions[offset] = from.x;
            connectionPositions[offset + 1] = from.y;
            connectionPositions[offset + 2] = from.z;
            connectionPositions[offset + 3] = to.x;
            connectionPositions[offset + 4] = to.y;
            connectionPositions[offset + 5] = to.z;
        }
        connectionPositionAttribute.needsUpdate = true;

        const activeEdgeCount = Math.max(1, Math.round(currentState.connectionCount));
        connectionGeometry.setDrawRange(0, activeEdgeCount * 2);
        const activeParticles = compactViewport ? 10 : particleCount;
        for (let index = 0; index < activeParticles; index++) {
            const edgeIndex = index % activeEdgeCount;
            const start = edges[edgeIndex][0];
            const end = edges[edgeIndex][1];
            const progress = reducedMotion
                ? index / activeParticles
                : (elapsed * currentState.particleSpeed + index / activeParticles) % 1;
            const from = cubeObjects[start].position;
            const to = cubeObjects[end].position;
            const offset = index * 3;
            particlePositions[offset] = from.x + (to.x - from.x) * progress;
            particlePositions[offset + 1] = from.y + (to.y - from.y) * progress;
            particlePositions[offset + 2] = from.z + (to.z - from.z) * progress;
        }
        particlePositionAttribute.needsUpdate = true;

        const visibleCurrencyCount = compactViewport ? 2 : currencyCoins.length;
        for (let index = 0; index < currencyCoins.length; index++) {
            const coin = currencyCoins[index];
            coin.visible = index < visibleCurrencyCount;
            if (!coin.visible) continue;

            const routePosition = ((elapsed * 0.025 + index / currencyCoins.length) % 1)
                * currencyRoute.length;
            const routeIndex = Math.floor(routePosition);
            const progress = routePosition - routeIndex;
            const from = cubeObjects[currencyRoute[routeIndex][0]].position;
            const to = cubeObjects[currencyRoute[routeIndex][1]].position;
            coin.position.set(
                from.x + (to.x - from.x) * progress,
                from.y + (to.y - from.y) * progress
                    + Math.sin(elapsed * 0.7 + index * 2) * 0.035,
                from.z + (to.z - from.z) * progress + 0.22
            );
            coin.rotation.set(
                Math.sin(elapsed * 0.38 + index) * 0.12,
                Math.sin(elapsed * 0.55 + index * 1.7) * 0.42,
                elapsed * 0.28 + index * 1.8
            );
            coin.scale.setScalar(compactViewport ? 0.76 : 1);
        }

        const activeAmbientCount = compactViewport ? ambientMobileParticleCount : ambientParticleCount;
        for (let index = 0; index < activeAmbientCount; index++) {
            const seedOffset = index * 5;
            const positionOffset = index * 3;
            const x = ambientSeeds[seedOffset];
            const phase = ambientSeeds[seedOffset + 4];
            const normalizedY = ((ambientSeeds[seedOffset + 1] - elapsed * ambientSeeds[seedOffset + 3]) % 1 + 1) % 1;
            const shimmer = 0.78 + Math.sin(elapsed * 0.7 + phase) * 0.22;
            ambientPositions[positionOffset] = (
                x + Math.sin(elapsed * 0.2 + phase) * 0.006 - 0.5
            ) * visibleWidth;
            ambientPositions[positionOffset + 1] = (0.5 - normalizedY) * referenceVisibleHeight;
            ambientPositions[positionOffset + 2] = ambientSeeds[seedOffset + 2];
            ambientColors[positionOffset] = ambientColorBases[positionOffset] * shimmer;
            ambientColors[positionOffset + 1] = ambientColorBases[positionOffset + 1] * shimmer;
            ambientColors[positionOffset + 2] = ambientColorBases[positionOffset + 2] * shimmer;
        }
        ambientPositionAttribute.needsUpdate = true;
        ambientColorAttribute.needsUpdate = true;

        if (dustActiveCount > 0) {
            const progress = Math.min(Math.max((timestamp - dustBurstStartedAt) / 1300, 0), 1);
            const fade = (1 - progress) * (1 - progress);
            dustParticles.material.opacity = (compactViewport ? 0.25 : 0.29) * fade;
            for (let index = 0; index < dustActiveCount; index++) {
                const offset = index * 3;
                dustPositions[offset] = dustOrigins[offset] + dustDrift[offset] * progress;
                dustPositions[offset + 1] = dustOrigins[offset + 1] + dustDrift[offset + 1] * progress;
                dustPositions[offset + 2] = dustOrigins[offset + 2] + dustDrift[offset + 2] * progress;
            }
            dustPositionAttribute.needsUpdate = true;
            if (progress >= 1) stopDustBurst();
        }

        const palette = statePalettes[targetStateIndex];
        for (let index = 0; index < cubeMaterials.length; index++) {
            cubeMaterials[index].color.lerp(palette.cubeColors[index], stateEase);
            cubeMaterials[index].emissive.copy(cubeMaterials[index].color);
        }
        connections.material.color.lerp(palette.connectionColor, stateEase);
        connectionGlow.material.color.copy(connections.material.color);
        transactionParticles.material.color.lerp(palette.particleColor, stateEase);
        connections.material.opacity = currentState.lineOpacity;
        connectionGlow.material.opacity = currentState.glowOpacity;
        transactionParticles.material.opacity = currentState.particleOpacity;

        cyanLight.position.set(
            cubeObjects[0].position.x + pointer.x * 0.55,
            cubeObjects[0].position.y - pointer.y * 0.4,
            cubeObjects[0].position.z + 0.3
        );
        purpleLight.position.set(
            cubeObjects[3].position.x - pointer.x * 0.45,
            cubeObjects[3].position.y + pointer.y * 0.35,
            cubeObjects[3].position.z + 0.3
        );
        const lightPulse = 0.92 + Math.sin(elapsed * 0.32) * 0.08;
        const pointerResponse = 1 + (Math.abs(pointer.x) + Math.abs(pointer.y)) * 0.045;
        cyanLight.intensity = currentState.lightIntensity * 0.72 * lightPulse * pointerResponse;
        purpleLight.intensity = currentState.lightIntensity * 0.64 * lightPulse * pointerResponse;
        renderer.render(scene, camera);
    }

    function animate(timestamp, deltaSeconds) {
        if (rendererStopped || document.hidden || reducedMotion) return;
        render(timestamp, deltaSeconds);
    }

    const frameScheduler = createFrameScheduler(animate);

    function start() {
        if (rendererStopped || document.hidden) return;
        if (reducedMotion) render(0);
        else frameScheduler.request();
    }

    function stopRenderer() {
        rendererStopped = true;
        frameScheduler.cancel();
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", updatePointer);
        window.removeEventListener("presentation:slidechange", handleSlideChange);
        if (reducedMotionQuery.removeEventListener) {
            reducedMotionQuery.removeEventListener("change", handleMotionChange);
        } else if (reducedMotionQuery.removeListener) {
            reducedMotionQuery.removeListener(handleMotionChange);
        }
        document.removeEventListener("visibilitychange", handleVisibility);
            metropolitanGeometries.forEach(geometry => geometry.dispose());
    metropolitanMaterials.forEach(material => material.dispose());
if (renderer) renderer.dispose();
        cubeGeometry.dispose();
        cubeMaterials.forEach(material => material.dispose());
        currencyCoinGeometry.dispose();
        currencyRimGeometry.dispose();
        currencyInnerRingGeometry.dispose();
        currencyMaterials.forEach(material => material.dispose());
        connectionGeometry.dispose();
        connections.material.dispose();
        connectionGlow.material.dispose();
        particleGeometry.dispose();
        transactionParticles.material.dispose();
        ambientDustGeometry.dispose();
        ambientDustPoints.material.dispose();
        dustGeometry.dispose();
        dustParticles.material.dispose();
    }

    function switchToFallback() {
        if (fallbackStop || rendererStopped) return;
        stopRenderer();
        canvas.remove();
        fallbackStop = startCanvasFallback();
    }

    function handleVisibility() {
        if (document.hidden) {
            frameScheduler.cancel();
        } else {
            start();
        }
    }

    function handleMotionChange(event) {
        reducedMotion = event.matches;
        frameScheduler.cancel();
        if (reducedMotion) stopDustBurst();
        if (reducedMotion && !document.hidden) render(0);
        else if (!document.hidden) frameScheduler.request();
    }

    function handleSlideChange(event) {
        const index = event.detail && event.detail.index;
        if (!Number.isInteger(index) || !animationStates[index]) return;
        const changed = index !== activeStateIndex;
        activeStateIndex = index;
        targetState = animationStates[index];
        targetStateIndex = index;
        if (changed) {
            targetDesktopNodes = createRandomLayout(targetState.nodes, false);
            targetCompactNodes = createRandomLayout(targetState.compactNodes, true);
            startDustBurst(index);
        }
        if (reducedMotion && !document.hidden) render(0);
    }

    window.addEventListener("presentation:slidechange", handleSlideChange);
    canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault();
        console.warn("WebGL context was lost; switching to the Canvas 2D background.");
        switchToFallback();
    }, { once: true });
    canvas.addEventListener("webglcontextrestored", () => {
        if (!fallbackStop) return;
        console.info("WebGL context restored; reloading the animated background.");
        window.location.reload();
    }, { once: true });

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", updatePointer, { passive: true });
    window.addEventListener("touchmove", event => {
        const touch = event.touches && event.touches[0];
        if (!touch) return;
        updatePointer({ clientX: touch.clientX, clientY: touch.clientY });
    }, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    if (reducedMotionQuery.addEventListener) {
        reducedMotionQuery.addEventListener("change", handleMotionChange);
    } else if (reducedMotionQuery.addListener) {
        reducedMotionQuery.addListener(handleMotionChange);
    }

    resize();
    start();
})();
