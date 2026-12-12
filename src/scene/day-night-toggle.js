const STORAGE_KEY = "hazel-city-time-of-day";

function readSavedMode() {
    try {
        const value = window.localStorage.getItem(STORAGE_KEY);
        return value === "day" || value === "night" ? value : null;
    } catch {
        return null;
    }
}

function saveMode(mode) {
    try {
        window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
        // Storage can be unavailable for file URLs and private browsing.
    }
}

export function attachDayNightToggle(city, reducedMotion) {
    const button = document.querySelector(".day-night-toggle");
    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    let savedMode = readSavedMode();
    let mode = savedMode || (colorScheme.matches ? "night" : "day");

    function applyMode(nextMode, immediate = false, persist = false) {
        mode = nextMode;
        document.documentElement.dataset.theme = mode;
        document.documentElement.classList.toggle("theme-day", mode === "day");
        document.documentElement.classList.toggle("theme-night", mode === "night");
        if (button) {
            button.dataset.mode = mode;
            button.setAttribute("aria-pressed", String(mode === "night"));
            button.setAttribute("aria-label", `Switch to ${mode === "night" ? "day" : "night"} mode`);
            button.title = `Switch to ${mode === "night" ? "day" : "night"} mode`;
        }
        city.setTimeOfDay(mode, immediate || reducedMotion);
        if (persist) {
            savedMode = mode;
            saveMode(mode);
        }
    }

    function toggleMode() {
        applyMode(mode === "night" ? "day" : "night", false, true);
    }

    function onSystemThemeChange(event) {
        if (!savedMode) applyMode(event.matches ? "night" : "day");
    }

    applyMode(mode, true);
    if (button) button.addEventListener("click", toggleMode);
    if (colorScheme.addEventListener) colorScheme.addEventListener("change", onSystemThemeChange);
    else colorScheme.addListener(onSystemThemeChange);

    function dispose() {
        if (button) button.removeEventListener("click", toggleMode);
        if (colorScheme.removeEventListener) colorScheme.removeEventListener("change", onSystemThemeChange);
        else colorScheme.removeListener(onSystemThemeChange);
        window.removeEventListener("pagehide", dispose);
    }

    window.addEventListener("pagehide", dispose, { once: true });
    return { dispose };
}
