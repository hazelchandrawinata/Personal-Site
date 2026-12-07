document.addEventListener("DOMContentLoaded", () => {
    const slides = Array.from(document.querySelectorAll(".slide"));
    const progress = document.querySelector(".current-slide");
    const previousButton = document.querySelector(".previous-slide");
    const nextButton = document.querySelector(".next-slide");
    const navigationButtons = Array.from(document.querySelectorAll("[data-goto]"));
    const loader = document.querySelector(".loader");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let activeIndex = Math.max(0, slides.findIndex(slide => slide.classList.contains("is-active")));
    let isTransitioning = false;
    let lastTouchNavigation = 0;

    if (!slides.length || !progress || !previousButton || !nextButton) {
        console.error("Presentation setup is incomplete: slide navigation elements are missing.");
        if (loader) loader.hidden = true;
        return;
    }

    function updateControls() {
        progress.textContent = String(activeIndex + 1).padStart(2, "0");
        previousButton.disabled = activeIndex === 0;
        nextButton.disabled = activeIndex === slides.length - 1;

        navigationButtons.forEach(button => {
            const isCurrent = Number(button.dataset.goto) === activeIndex;
            if (isCurrent) {
                button.setAttribute("aria-current", "true");
            } else {
                button.removeAttribute("aria-current");
            }
        });
    }

    function animateSlideContent(slide) {
        const revealItems = slide.querySelectorAll(".reveal-item");
        if (!revealItems.length || !window.gsap || reducedMotion) return;

        gsap.fromTo(revealItems, {
            autoAlpha: 0,
            y: 18
        }, {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.07,
            ease: "power2.out",
            clearProps: "transform"
        });
    }

    function notifySlideChange() {
        window.dispatchEvent(new CustomEvent("presentation:slidechange", {
            detail: { index: activeIndex }
        }));
    }

    function goToSlide(targetIndex) {
        if (isTransitioning || targetIndex === activeIndex || targetIndex < 0 || targetIndex >= slides.length) return;

        const previousSlide = slides[activeIndex];
        const nextSlide = slides[targetIndex];
        isTransitioning = true;
        previousSlide.classList.remove("is-active");
        previousSlide.classList.add("is-exiting");
        previousSlide.setAttribute("aria-hidden", "true");
        nextSlide.classList.add("is-active");
        nextSlide.setAttribute("aria-hidden", "false");
        activeIndex = targetIndex;
        updateControls();
        notifySlideChange();
        animateSlideContent(nextSlide);

        window.setTimeout(() => {
            previousSlide.classList.remove("is-exiting");
            isTransitioning = false;
        }, reducedMotion ? 20 : 620);
    }

    function isInteractiveTarget(target) {
        return target instanceof Element && Boolean(target.closest(
            "a, button, summary, input, textarea, select, .interest-card, [contenteditable='true']"
        ));
    }

    function isTextEntryTarget(target) {
        return target instanceof Element && Boolean(target.closest(
            "input, textarea, select, [contenteditable='true']"
        ));
    }

    previousButton.addEventListener("click", () => goToSlide(activeIndex - 1));
    nextButton.addEventListener("click", () => goToSlide(activeIndex + 1));

    navigationButtons.forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();
            goToSlide(Number(button.dataset.goto));
        });
    });

    document.addEventListener("keydown", event => {
        if (event.altKey || event.ctrlKey || event.metaKey || isTextEntryTarget(event.target)) return;

        if (event.key === "ArrowRight") {
            event.preventDefault();
            goToSlide(activeIndex + 1);
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            goToSlide(activeIndex - 1);
        }
    });

    document.addEventListener("pointerup", event => {
        if (event.pointerType !== "touch" || isInteractiveTarget(event.target)) return;
        const now = Date.now();
        if (now - lastTouchNavigation < 650) return;
        lastTouchNavigation = now;
        if (event.clientX >= window.innerWidth / 2) {
            goToSlide(activeIndex + 1);
        } else {
            goToSlide(activeIndex - 1);
        }
    });

    const closingPortrait = document.querySelector(".closing-portrait");
    if (closingPortrait) {
        closingPortrait.addEventListener("error", () => {
            console.error("Closing portrait could not be loaded from assets/images/closing-portrait.png.");
        });
    }

    slides.forEach((slide, index) => {
        slide.setAttribute("aria-hidden", index === activeIndex ? "false" : "true");
    });
    updateControls();
    notifySlideChange();

    if (loader && window.gsap && !reducedMotion) {
        gsap.timeline({
            onComplete: () => {
                loader.hidden = true;
                animateSlideContent(slides[activeIndex]);
            }
        })
            .to(".loader-line", {
                width: 180,
                duration: 0.8,
                ease: "power2.inOut"
            })
            .to(loader, {
                yPercent: -100,
                duration: 0.75,
                ease: "power4.inOut"
            });
    } else {
        if (loader) loader.hidden = true;
        animateSlideContent(slides[activeIndex]);
    }
});
