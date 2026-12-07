(() => {
    if (!window.THREE) {
        console.warn("Three.js belum berhasil dimuat.");
        return;
    }

    const THREE = window.THREE;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let compactViewport = window.innerWidth <= 720;

    const canvas = document.createElement("canvas");
    canvas.id = "hz-3d-bg";
    document.body.prepend(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080808, 0.035);

    const camera = new THREE.PerspectiveCamera(
        55,
        window.innerWidth / window.innerHeight,
        0.1,
        100
    );

    camera.position.z = 9;

    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);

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

    for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 24;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3)
    );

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
        particleMaterial.size = compactViewport ? 0.08 : 0.035;
        hypercubeMaterial.opacity = compactViewport ? 0.72 : 0.3;
        hypercubeVerticesGlow.material.size = compactViewport ? 0.12 : 0.065;
    }

    updateResponsiveLayout();

    // Mouse interaction
    const mouse = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const motionScale = reducedMotion ? 0.2 : 1;
    const slidePoses = [
        { objectX: 3.3, objectY: 0, objectZ: -1, cameraX: 0, cameraY: 0, cameraZ: 9, lookX: 0, lookY: 0, rotation: 0, particleRotation: 0 },
        { objectX: -2.9, objectY: -0.3, objectZ: -1.5, cameraX: -0.18, cameraY: -0.08, cameraZ: 8.7, lookX: -0.1, lookY: -0.05, rotation: 0.35, particleRotation: 0.08 },
        { objectX: 3.1, objectY: 0.45, objectZ: -1.3, cameraX: 0.2, cameraY: 0.12, cameraZ: 9.3, lookX: 0.1, lookY: 0.05, rotation: -0.25, particleRotation: -0.06 },
        { objectX: -3.2, objectY: 0.15, objectZ: -0.8, cameraX: -0.22, cameraY: 0.08, cameraZ: 8.65, lookX: -0.12, lookY: 0.04, rotation: 0.55, particleRotation: 0.1 },
        { objectX: 3.5, objectY: -0.4, objectZ: -1.5, cameraX: 0.25, cameraY: -0.1, cameraZ: 9.2, lookX: 0.14, lookY: -0.04, rotation: -0.45, particleRotation: -0.1 },
        { objectX: -2.8, objectY: -0.25, objectZ: -1.2, cameraX: -0.16, cameraY: -0.06, cameraZ: 8.8, lookX: -0.08, lookY: -0.03, rotation: 0.2, particleRotation: 0.06 },
        { objectX: 3.2, objectY: 0.35, objectZ: -0.9, cameraX: 0.18, cameraY: 0.1, cameraZ: 9.25, lookX: 0.1, lookY: 0.05, rotation: -0.35, particleRotation: -0.08 },
        { objectX: -3.15, objectY: 0.35, objectZ: -1.5, cameraX: -0.2, cameraY: 0.1, cameraZ: 8.6, lookX: -0.12, lookY: 0.05, rotation: 0.45, particleRotation: 0.09 },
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

    if (!reducedMotion) {
        window.addEventListener("pointermove", event => {
            target.x = (event.clientX / window.innerWidth - 0.5) * 2;
            target.y = (event.clientY / window.innerHeight - 0.5) * 2;
        });
    }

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

    function animate() {
        requestAnimationFrame(animate);

        const horizontalScale = compactViewport ? 0.1 : 1;
        const cameraDistanceScale = compactViewport ? 1.25 : 1;
        const elapsed = clock.getElapsedTime();
        const poseEase = reducedMotion ? 0.025 : 0.055;

        mouse.x += (target.x - mouse.x) * 0.035;
        mouse.y += (target.y - mouse.y) * 0.035;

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
        particles.rotation.y = elapsed * 0.012 * motionScale + currentPose.particleRotation;
        goldLight.position.set(currentPose.objectX * horizontalScale + mouse.x * 0.35, 3 + currentPose.objectY, 5);

        updateHypercube(elapsed);

        camera.position.x += (currentPose.cameraX * horizontalScale + mouse.x * 0.35 - camera.position.x) * poseEase;
        camera.position.y += (currentPose.cameraY - mouse.y * 0.25 - camera.position.y) * poseEase;
        camera.position.z += (
            currentPose.cameraZ * cameraDistanceScale + Math.sin(elapsed * 0.18) * 0.12 * motionScale - camera.position.z
        ) * poseEase;

        camera.lookAt(currentPose.lookX * horizontalScale, currentPose.lookY, 0);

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
