import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { detectCapabilities } from "./core/capabilities.js";
import { createCameraRig } from "./core/camera-rig.js";
import { attachLifecycle } from "./core/lifecycle.js";
import { createRenderLoop } from "./core/loop.js";
import { createRenderer, resizeRenderer, showStaticFallback } from "./core/renderer.js";
import { createQualityController } from "./core/quality.js";
import { attachDayNightToggle } from "./scene/day-night-toggle.js";
import { createMetropolitanCity } from "./scene/metropolitan-city.js";

const canvas = document.createElement("canvas");
canvas.id = "hz-3d-bg";
canvas.setAttribute("aria-hidden", "true");
canvas.className = "scene-canvas";

const capabilities = detectCapabilities();
let activeRenderer = null;
let lifecycle = null;
let city = null;
let dayNight = null;
let rig = null;
let loop = null;
let fallback = null;
let resourcesDisposed = false;
let resizeScene = null;

function applyQuality(level, resolutionScale = quality.resolutionScale) {
    if (city) city.setQuality(level, resolutionScale);
    if (!activeRenderer) return;
    if (resizeScene) resizeScene();
    else resizeRenderer(activeRenderer, quality);
}

function switchToFallback() {
    if (fallback) return;
    lifecycle && lifecycle.dispose();
    loop && loop.dispose();
    dayNight && dayNight.dispose();
    disposeScene();
    fallback = showStaticFallback(activeRenderer ? activeRenderer.domElement : canvas);
    const message = document.createElement("div");
    message.className = "scene-fallback-message";
    message.textContent = "Pratinjau 3D tidak tersedia di perangkat ini. Tampilan statis ditampilkan.";
    message.setAttribute("role", "status");
    document.body.append(message);
    const removeFallbackListeners = () => {
        window.removeEventListener("resize", fallback.draw);
        window.removeEventListener("orientationchange", fallback.draw);
        window.visualViewport && window.visualViewport.removeEventListener("resize", fallback.draw);
        window.removeEventListener("pagehide", removeFallbackListeners);
    };
    window.addEventListener("resize", fallback.draw, { passive: true });
    window.addEventListener("orientationchange", fallback.draw, { passive: true });
    window.visualViewport && window.visualViewport.addEventListener("resize", fallback.draw, { passive: true });
    window.addEventListener("pagehide", removeFallbackListeners, { once: true });
}

function disposeScene() {
    if (resourcesDisposed) return;
    resourcesDisposed = true;
    rig && rig.dispose();
    city && city.dispose();
    activeRenderer && activeRenderer.dispose();
}

const quality = createQualityController(applyQuality, switchToFallback);
let contextType = "";

function initialize() {
    const setup = createRenderer(canvas, capabilities, quality);
    if (!setup) {
        switchToFallback();
        return;
    }
    ({ renderer: activeRenderer, contextType } = setup);
    document.body.prepend(activeRenderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, 1, 0.5, 260);
    city = createMetropolitanCity(scene, setup.supportsInstancing, setup.realShadows);
    // Soft studio reflections so glass towers and wet asphalt pick up real-looking highlights.
    try {
        const pmrem = new THREE.PMREMGenerator(activeRenderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
        scene.traverse(object => {
            const materials = object.material ? [].concat(object.material) : [];
            materials.forEach(material => {
                if (material.isMeshStandardMaterial && material.envMapIntensity === 1) material.envMapIntensity = 0.12;
            });
        });
    } catch { /* reflections are optional */ }
    dayNight = attachDayNightToggle(city, capabilities.reducedMotion);
    const activeSlide = document.querySelector(".slide.is-active");
    const initialIndex = activeSlide ? Math.max(0, Number(activeSlide.id.replace("slide-", "")) - 1) : 0;
    rig = createCameraRig(camera, initialIndex, capabilities);
    city.setQuality(quality.active, quality.resolutionScale);

    const resize = () => {
        if (!activeRenderer || fallback) return;
        const dimensions = resizeRenderer(activeRenderer, quality);
        camera.aspect = dimensions.width / dimensions.height;
        camera.updateProjectionMatrix();
        // Resizing wipes the canvas; draw right away so no black frame is shown.
        try { activeRenderer.render(scene, camera); } catch { /* context may be lost */ }
    };
    resizeScene = resize;

    loop = createRenderLoop({
        update(deltaSeconds, elapsed) {
            rig.update(deltaSeconds, elapsed);
            city.update(elapsed, capabilities.reducedMotion, camera);
        },
        render() {
            if (activeRenderer && !fallback) activeRenderer.render(scene, camera);
        },
        quality,
        isTransitioning: () => Boolean(rig && rig.isTransitioning)
    });
    try { activeRenderer.compile(scene, camera); } catch { /* shaders compile on first draw instead */ }
    resize();
    lifecycle = attachLifecycle({
        canvas: activeRenderer.domElement,
        renderer: activeRenderer,
        loop,
        resize,
        onFallback: switchToFallback,
        onDispose: disposeScene
    });

    activeRenderer.domElement.dataset.context = contextType;
}

try {
    initialize();
} catch {
    switchToFallback();
}
