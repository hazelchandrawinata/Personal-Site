// Keep the High preset fixed; only lower render resolution when frames fall behind.
export function createQualityController(onChange, onFallback) {
    let windowTime = 0;
    let windowFrames = 0;
    let lowWindows = 0;
    let fastSeconds = 0;
    let cooldown = 0;
    let resolutionScale = 1;
    let lastFps = 0;
    let totalTime = 0;
    let veryLowWindows = 0;

    return {
        active: "HIGH",
        pixelRatioCap: 2,
        get resolutionScale() { return resolutionScale; },
        get lastFps() { return lastFps; },

        sample(deltaSeconds, transitioning) {
            totalTime += deltaSeconds;
            if (totalTime < 6) { windowTime = 0; windowFrames = 0; return; } // ignore start-up shader compile
            cooldown += deltaSeconds;
            windowTime += deltaSeconds;
            windowFrames += 1;
            if (windowTime < 2) return;

            lastFps = windowFrames / windowTime;
            const measuredTime = windowTime;
            windowTime = 0;
            windowFrames = 0;

            if (lastFps < 20) {
                veryLowWindows += 1;
                if (veryLowWindows >= 3) {
                    onFallback();
                    return;
                }
            } else {
                veryLowWindows = 0;
            }
            if (transitioning) {
                lowWindows = 0;
                fastSeconds = 0;
                return;
            }
            if (cooldown < 5) return;

            if (lastFps < 45) {
                lowWindows += 1;
                fastSeconds = 0;
                if (lowWindows >= 3) {
                    resolutionScale = Math.max(0.65, resolutionScale - 0.08);
                    cooldown = 0;
                    lowWindows = 0;
                    onChange("HIGH", resolutionScale);
                }
            } else if (lastFps > 58) {
                lowWindows = 0;
                fastSeconds += measuredTime;
                if (fastSeconds >= 30 && cooldown >= 45) {
                    resolutionScale = Math.min(1, resolutionScale + 0.05);
                    cooldown = 0;
                    onChange("HIGH", resolutionScale);
                    fastSeconds = 0;
                }
            } else {
                lowWindows = 0;
                fastSeconds = 0;
            }
        }
    };
}
