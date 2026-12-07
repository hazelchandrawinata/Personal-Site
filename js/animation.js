const interestCards = Array.from(document.querySelectorAll(".interest-card"));

interestCards.forEach(card => {
    const toggle = card.querySelector(".interest-toggle");
    const panelId = toggle && toggle.getAttribute("aria-controls");
    const panel = panelId && document.getElementById(panelId);

    if (!toggle || !panel) {
        console.error("Areas of Interest panel markup is incomplete.");
        return;
    }

    card.addEventListener("click", event => {
        if (event.target instanceof Element && event.target.closest(".interest-details")) return;

        const openingCard = toggle.getAttribute("aria-expanded") !== "true";

        interestCards.forEach(otherCard => {
            const otherToggle = otherCard.querySelector(".interest-toggle");
            const otherPanelId = otherToggle && otherToggle.getAttribute("aria-controls");
            const otherPanel = otherPanelId && document.getElementById(otherPanelId);
            if (!otherToggle || !otherPanel) return;

            const isExpanded = openingCard && otherCard === card;
            otherCard.classList.toggle("is-open", isExpanded);
            otherToggle.setAttribute("aria-expanded", String(isExpanded));
            otherPanel.setAttribute("aria-hidden", String(!isExpanded));
            otherPanel.inert = !isExpanded;
        });
    });
});

if (window.gsap && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gsap.to(".closing-portrait", {
        y: -12,
        duration: 3.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut"
    });
}
