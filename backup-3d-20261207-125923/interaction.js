const portrait = document.querySelector(".portrait-frame");
const glow = document.querySelector(".cursor-glow");

if (window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("mousemove", (event) => {
        const x = (event.clientX / window.innerWidth - .5);
        const y = (event.clientY / window.innerHeight - .5);

        if (portrait) {
            portrait.style.transform =
                `rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateZ(10px)`;
        }

        if (glow) {
            glow.style.left = event.clientX + "px";
            glow.style.top = event.clientY + "px";
        }
    });

    document.addEventListener("mouseleave", () => {
        if (portrait) portrait.style.transform = "rotateY(0deg) rotateX(0deg)";
    });
}
