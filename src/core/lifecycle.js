// Centralize pause/resume and context restoration without reloading the page.
export function attachLifecycle({
    canvas,
    renderer,
    loop,
    resize,
    onFallback,
    onDispose
}) {
    let disposed = false;
    let visible = !document.hidden;
    let onScreen = true;
    let restoreTimer = 0;
    const status = document.createElement("div");
    status.className = "scene-status";
    status.setAttribute("role", "status");

    function syncLoop() {
        if (!disposed && visible && onScreen && !document.hidden) loop.resume();
        else loop.pause();
    }

    function onVisibilityChange() {
        visible = !document.hidden;
        syncLoop();
    }

    function onContextLost(event) {
        event.preventDefault();
        loop.pause();
        status.textContent = "Memulihkan tampilan 3D...";
        status.hidden = false;
        document.body.append(status);
        restoreTimer = window.setTimeout(() => {
            if (!disposed) onFallback();
        }, 8000);
    }

    function onContextRestored() {
        window.clearTimeout(restoreTimer);
        renderer.resetState();
        resize();
        status.remove();
        if (onDispose) onDispose();
        syncLoop();
    }

    const observer = "IntersectionObserver" in window
        ? new IntersectionObserver(entries => {
            onScreen = Boolean(entries[0] && entries[0].isIntersecting);
            syncLoop();
        }, { threshold: 0 })
        : null;
    if (observer) observer.observe(canvas);

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("orientationchange", resize, { passive: true });
    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", resize, { passive: true });
    }
    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);
    window.addEventListener("pagehide", dispose, { once: true });
    syncLoop();

    function dispose() {
        if (disposed) return;
        disposed = true;
        window.clearTimeout(restoreTimer);
        loop.dispose();
        observer && observer.disconnect();
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("resize", resize);
        window.removeEventListener("orientationchange", resize);
        if (window.visualViewport) window.visualViewport.removeEventListener("resize", resize);
        canvas.removeEventListener("webglcontextlost", onContextLost);
        canvas.removeEventListener("webglcontextrestored", onContextRestored);
        window.removeEventListener("pagehide", dispose);
        status.remove();
    }

    return { dispose };
}
