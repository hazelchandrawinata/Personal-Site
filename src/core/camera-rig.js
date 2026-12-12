import * as THREE from "three";

const WAYPOINT_COUNT = 8;
const TRANSITION_SECONDS = 2.15;
const VIEWPOINTS = [
    { radius: 27, height: 6.2, targetHeight: 1.1, targetRadius: 2.1 },
    { radius: 28, height: 9.4, targetHeight: 2.4, targetRadius: 1.6 },
    { radius: 30, height: 13.2, targetHeight: 4.2, targetRadius: 2.3 },
    { radius: 32, height: 18.5, targetHeight: -0.5, targetRadius: 0.8 },
    { radius: 27, height: 7.2, targetHeight: 1.4, targetRadius: 3.2 },
    { radius: 28, height: 5.8, targetHeight: 0.6, targetRadius: 2.4 },
    { radius: 30, height: 11.6, targetHeight: 3.5, targetRadius: 1.4 },
    { radius: 32, height: 17.2, targetHeight: -0.7, targetRadius: 0.8 }
];

function easeInOutCubic(value) {
    return value < 0.5
        ? 4 * value * value * value
        : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

// Eight orbital viewpoints keep the camera moving around one persistent scene.
export function createCameraRig(camera, initialIndex, capabilities) {
    const center = new THREE.Vector3(0, 0.5, -8);
    const waypoints = Array.from({ length: WAYPOINT_COUNT }, (_, index) => {
        const angle = -Math.PI / 2 + (index / WAYPOINT_COUNT) * Math.PI * 2;
        const view = VIEWPOINTS[index];
        return {
            position: new THREE.Vector3(
                Math.cos(angle) * view.radius,
                view.height,
                center.z + Math.sin(angle) * view.radius
            ),
            target: new THREE.Vector3(
                Math.cos(angle) * view.targetRadius,
                view.targetHeight,
                center.z + Math.sin(angle) * view.targetRadius
            )
        };
    });

    let activeIndex = Math.min(Math.max(initialIndex, 0), WAYPOINT_COUNT - 1);
    let startPosition = waypoints[activeIndex].position.clone();
    let endPosition = startPosition.clone();
    let startTarget = waypoints[activeIndex].target.clone();
    let endTarget = startTarget.clone();
    let elapsed = TRANSITION_SECONDS;
    let transitioning = false;
    let idleTime = 0;
    let motionTime = 0;
    const orbitCenter = center.clone();
    const offset = new THREE.Vector3();
    const lookOffset = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0);
    const pointer = new THREE.Vector2();
    const pointerTarget = new THREE.Vector2();
    const interpolatedTarget = new THREE.Vector3();
    camera.position.copy(startPosition);
    camera.lookAt(startTarget);

    function onSlideChange(event) {
        const index = event.detail && event.detail.index;
        if (!Number.isInteger(index) || index < 0 || index >= WAYPOINT_COUNT || index === activeIndex) return;
        startPosition.copy(camera.position);
        startTarget.copy(endTarget);
        endPosition.copy(waypoints[index].position);
        endTarget.copy(waypoints[index].target);
        activeIndex = index;
        elapsed = 0;
        transitioning = !capabilities.reducedMotion;
        if (!transitioning) {
            camera.position.copy(endPosition);
            startTarget.copy(endTarget);
        }
    }

    function onPointerMove(event) {
        if (capabilities.reducedMotion) return;
        pointerTarget.set(
            (event.clientX / window.innerWidth - 0.5) * 2,
            (event.clientY / window.innerHeight - 0.5) * 2
        );
    }

    window.addEventListener("presentation:slidechange", onSlideChange);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return {
        update(deltaSeconds, elapsedTime) {
            idleTime += deltaSeconds;
            pointer.lerp(pointerTarget, 1 - Math.exp(-deltaSeconds * 2.4));
            if (transitioning) {
                elapsed = Math.min(elapsed + deltaSeconds, TRANSITION_SECONDS);
                const progress = easeInOutCubic(elapsed / TRANSITION_SECONDS);
                camera.position.lerpVectors(startPosition, endPosition, progress);
                interpolatedTarget.lerpVectors(startTarget, endTarget, progress);
                camera.lookAt(interpolatedTarget);
                if (elapsed >= TRANSITION_SECONDS) { transitioning = false; motionTime = 0; }
                return;
            }

            const waypoint = waypoints[activeIndex];
            motionTime += deltaSeconds;
            const live = capabilities.reducedMotion ? 0 : Math.min(1, motionTime / 2.5);
            // Slow cinematic sweep: the camera arcs around the city, drifts in and out, and floats up and down.
            const angle = Math.sin(motionTime * 0.11) * 0.3 * live;
            const dolly = 1 + Math.sin(motionTime * 0.07) * 0.07 * live;
            const bob = Math.sin(motionTime * 0.19) * 0.6 * live;
            offset.copy(waypoint.position).sub(orbitCenter);
            offset.x *= dolly; offset.z *= dolly;
            offset.applyAxisAngle(yAxis, angle);
            lookOffset.copy(waypoint.target).sub(orbitCenter).applyAxisAngle(yAxis, angle);
            camera.position.set(
                orbitCenter.x + offset.x + pointer.x * 0.42,
                waypoint.position.y + bob + pointer.y * -0.22,
                orbitCenter.z + offset.z
            );
            camera.lookAt(
                orbitCenter.x + lookOffset.x + pointer.x * -0.25,
                waypoint.target.y + pointer.y * 0.12,
                orbitCenter.z + lookOffset.z
            );
        },
        get isTransitioning() { return transitioning; },
        dispose() {
            window.removeEventListener("presentation:slidechange", onSlideChange);
            window.removeEventListener("pointermove", onPointerMove);
        }
    };
}
