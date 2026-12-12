const cursorGlow = document.querySelector(".cursor-glow");
const parallaxVisuals = document.querySelectorAll(".intro-visual, .closing-visual");
const canUseParallax = window.matchMedia("(pointer: fine)").matches
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    && !document.documentElement.classList.contains("is-ios");

if (canUseParallax) {
    window.addEventListener("pointermove", event => {
        const x = event.clientX / window.innerWidth - 0.5;
        const y = event.clientY / window.innerHeight - 0.5;

        parallaxVisuals.forEach(visual => {
            visual.style.transform = `rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
        });

        if (cursorGlow) {
            cursorGlow.style.left = `${event.clientX}px`;
            cursorGlow.style.top = `${event.clientY}px`;
        }
    });

    document.addEventListener("pointerleave", () => {
        parallaxVisuals.forEach(visual => {
            visual.style.transform = "rotateY(0deg) rotateX(0deg)";
        });
    });
}
