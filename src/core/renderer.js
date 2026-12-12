import * as THREE from "three";

export function createRenderer(canvas, capabilities, quality) {
    const attributes = {
        alpha: true,
        antialias: quality.active === "HIGH" && !capabilities.isMobile,
        powerPreference: capabilities.isMobile ? "default" : "high-performance",
        premultipliedAlpha: false,
        preserveDrawingBuffer: false
    };
    let context = null;
    let contextType = "";
    try {
        context = canvas.getContext("webgl2", attributes);
        if (context) contextType = "webgl2";
    } catch {
        context = null;
    }

    function build(targetCanvas, targetContext, targetType) {
        if (!targetContext) return null;
        const supportsInstancing = targetType === "webgl2"
            || Boolean(targetContext.getExtension("ANGLE_instanced_arrays"));
        const renderer = new THREE.WebGLRenderer({
            canvas: targetCanvas,
            context: targetContext,
            ...attributes
        });
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1;
        const realShadows = !capabilities.isMobile;
        renderer.shadowMap.enabled = realShadows;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.setClearColor(0x03050a, 1);
        renderer.info.autoReset = true;
        renderer.domElement.id = "hz-3d-bg";
        renderer.domElement.setAttribute("aria-hidden", "true");
        renderer.domElement.dataset.webgl = targetType;
        renderer.domElement.style.touchAction = "pan-y";
        return { renderer, context: targetContext, contextType: targetType, supportsInstancing, realShadows };
    }

    try {
        const renderer = build(canvas, context, contextType);
        if (renderer) return renderer;
    } catch {
        // A fresh canvas is required after a WebGL2 context has been claimed.
    }

    let webgl1Canvas = canvas;
    if (context) {
        webgl1Canvas = document.createElement("canvas");
        webgl1Canvas.id = "hz-3d-bg";
        webgl1Canvas.setAttribute("aria-hidden", "true");
        webgl1Canvas.className = "scene-canvas";
    }
    try {
        const webgl1 = webgl1Canvas.getContext("webgl", attributes)
            || webgl1Canvas.getContext("experimental-webgl", attributes);
        return build(webgl1Canvas, webgl1, "webgl1");
    } catch {
        return null;
    }
}

export function resizeRenderer(renderer, quality) {
    const viewport = window.visualViewport;
    const width = Math.max(1, Math.round(viewport ? viewport.width : window.innerWidth));
    const height = Math.max(1, Math.round(viewport ? viewport.height : window.innerHeight));
    const deviceRatio = Math.max(1, window.devicePixelRatio || 1);
    const ratio = Math.min(deviceRatio, quality.pixelRatioCap) * quality.resolutionScale;
    renderer.setPixelRatio(Math.max(0.65, ratio));
    renderer.setSize(width, height, false);
    return { width, height, pixelRatio: renderer.getPixelRatio() };
}

export function showStaticFallback(previousCanvas) {
    if (previousCanvas) previousCanvas.remove();
    const canvas = document.createElement("canvas");
    canvas.id = "hz-3d-bg";
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "scene-fallback";
    document.body.prepend(canvas);

    const draw = () => {
        const viewport = window.visualViewport;
        const width = Math.max(1, Math.round(viewport ? viewport.width : window.innerWidth));
        const height = Math.max(1, Math.round(viewport ? viewport.height : window.innerHeight));
        const ratio = Math.min(window.devicePixelRatio || 1, 1);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        const context = canvas.getContext("2d");
        if (!context) return;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.fillStyle = "#03050a";
        context.fillRect(0, 0, width, height);
        const horizon = height * 0.62;
        context.strokeStyle = "rgba(0,245,255,.15)";
        context.lineWidth = 1;
        for (let index = 0; index < 18; index++) {
            const x = width * (index / 17);
            const buildingWidth = Math.max(8, width / 42);
            const buildingHeight = height * (0.08 + ((index * 17) % 29) / 100);
            context.fillStyle = index % 3 === 0 ? "#101725" : "#0a111d";
            context.fillRect(x - buildingWidth / 2, horizon - buildingHeight, buildingWidth, buildingHeight);
        }
        context.beginPath();
        context.moveTo(0, horizon);
        context.lineTo(width, horizon);
        context.stroke();
        context.strokeStyle = "rgba(139,92,246,.13)";
        for (let index = 1; index < 10; index++) {
            const y = horizon + index * index * (height / 140);
            context.beginPath();
            context.moveTo(0, y);
            context.lineTo(width, y);
            context.stroke();
        }
    };
    draw();
    return { canvas, draw };
}
