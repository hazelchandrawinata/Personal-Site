// One RAF loop serves rendering, camera movement, quality sampling, and debug stats.
export function createRenderLoop({ render, update, quality, isTransitioning }) {
    let frameId = 0;
    let previousTime = null;
    let running = false;
    let elapsed = 0;

    function tick(timestamp) {
        if (!running) return;
        const deltaSeconds = previousTime === null
            ? 1 / 60
            : Math.min(Math.max((timestamp - previousTime) / 1000, 0), 0.05);
        previousTime = timestamp;
        elapsed += deltaSeconds;
        update(deltaSeconds, elapsed);
        render();
        quality.sample(deltaSeconds, isTransitioning());
        if (!running) return;
        frameId = window.requestAnimationFrame(tick);
    }

    return {
        resume() {
            if (running) return;
            running = true;
            previousTime = null;
            frameId = window.requestAnimationFrame(tick);
        },
        pause() {
            running = false;
            if (frameId) window.cancelAnimationFrame(frameId);
            frameId = 0;
            previousTime = null;
        },
        dispose() {
            this.pause();
        },
        get running() { return running; }
    };
}
