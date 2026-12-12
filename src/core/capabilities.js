// Detect conservative device limits before creating the WebGL context.
export function detectCapabilities() {
    const userAgent = navigator.userAgent || "";
    const platform = navigator.platform || "";
    const isIOS = /iPad|iPhone|iPod/.test(userAgent)
        || (platform === "MacIntel" && navigator.maxTouchPoints > 1);
    document.documentElement.classList.toggle("is-ios", isIOS);
    const isMobile = isIOS || /Android|Mobile/i.test(userAgent)
        || window.matchMedia("(max-width: 720px)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    return {
        isIOS,
        isMobile,
        reducedMotion
    };
}

export function describeGPU(context) {
    if (!context) return "Unavailable";
    try {
        const extension = context.getExtension("WEBGL_debug_renderer_info");
        if (!extension) return "Unknown";
        return context.getParameter(extension.UNMASKED_RENDERER_WEBGL) || "Unknown";
    } catch {
        return "Unknown";
    }
}
