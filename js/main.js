document.addEventListener("DOMContentLoaded", () => {
    const slides = Array.from(document.querySelectorAll(".slide"));
    const progress = document.querySelector(".current-slide");
    const slideProgress = document.querySelector(".slide-progress");
    const previousButton = document.querySelector(".previous-slide");
    const nextButton = document.querySelector(".next-slide");
    const navigationButtons = Array.from(document.querySelectorAll("[data-goto]"));
    const loader = document.querySelector(".loader");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (window.gsap) window.gsap.ticker.fps(60);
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
        if (slideProgress) {
            const progressAmount = slides.length > 1 ? activeIndex / (slides.length - 1) : 0;
            slideProgress.style.setProperty("--progress", String(progressAmount));
        }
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
        const revealItems = slide.querySelectorAll(".reveal-item:not(.gold-line)");
        const divider = slide.querySelector(".gold-line");
        const closingVisual = slide.querySelector(".closing-visual");
        if (!window.gsap || reducedMotion) return;

        if (revealItems.length) {
            gsap.fromTo(revealItems, {
                autoAlpha: 0,
                y: 20,
                scale: 0.99
            }, {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                duration: 0.7,
                stagger: 0.055,
                ease: "power2.out",
                clearProps: "transform"
            });
        }

        if (divider) {
            gsap.fromTo(divider, {
                autoAlpha: 0,
                scaleX: 0
            }, {
                autoAlpha: 1,
                scaleX: 1,
                duration: 0.55,
                delay: 0.16,
                ease: "power2.out",
                clearProps: "transform"
            });
        }

        if (closingVisual) {
            gsap.fromTo(closingVisual, {
                autoAlpha: 0,
                y: 14,
                scale: 0.99
            }, {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                duration: 0.8,
                ease: "power2.out",
                clearProps: "opacity,visibility,transform"
            });
        }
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
        if (!reducedMotion) {
            window.dispatchEvent(new CustomEvent("presentation:transitionstart"));
        }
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
            if (!reducedMotion) {
                window.dispatchEvent(new CustomEvent("presentation:transitionend"));
            }
        }, reducedMotion ? 20 : 800);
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

    let touchStart = null;
    document.addEventListener("pointerdown", event => {
        if (event.pointerType !== "touch" || !event.isPrimary
            || !(event.target instanceof Element) || !event.target.closest("#presentation")) return;
        touchStart = { x: event.clientX, y: event.clientY };
    }, { passive: true });

    document.addEventListener("pointerup", event => {
        if (event.pointerType !== "touch" || !event.isPrimary || !touchStart
            || isInteractiveTarget(event.target)) {
            touchStart = null;
            return;
        }
        const deltaX = event.clientX - touchStart.x;
        const deltaY = event.clientY - touchStart.y;
        touchStart = null;
        const now = Date.now();
        if (now - lastTouchNavigation < 650) return;
        lastTouchNavigation = now;
        if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) > 40) {
            const forward = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX < 0 : deltaY < 0;
            goToSlide(activeIndex + (forward ? 1 : -1));
        } else if (Math.abs(deltaX) < 12 && Math.abs(deltaY) < 12) {
            goToSlide(activeIndex + (event.clientX >= window.innerWidth / 2 ? 1 : -1));
        }
    }, { passive: true });

    let lastWheelNavigation = 0;
    window.addEventListener("wheel", event => {
        if (Math.abs(event.deltaY) < 30) return;
        event.preventDefault();
        const now = Date.now();
        if (now - lastWheelNavigation < 700) return;
        lastWheelNavigation = now;
        goToSlide(activeIndex + (event.deltaY > 0 ? 1 : -1));
    }, { passive: false });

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

    const loaderSafetyTimeout = window.setTimeout(() => {
        if (loader) loader.hidden = true;
        animateSlideContent(slides[activeIndex]);
    }, 2500);

    if (loader && window.gsap && !reducedMotion) {
        gsap.timeline({
            onComplete: () => {
                window.clearTimeout(loaderSafetyTimeout);
                loader.hidden = true;
                animateSlideContent(slides[activeIndex]);
            }
        })
            .fromTo(".loader-content > span", {
                autoAlpha: 0,
                y: 12,
                scale: 0.94,
                letterSpacing: "0.16em"
            }, {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                letterSpacing: "0.02em",
                duration: 0.55,
                ease: "power3.out"
            }, 0)
            .to(".loader-line", {
                width: 180,
                duration: 0.72,
                ease: "power2.inOut"
            }, 0.08)
            .fromTo(".loader-content p", {
                autoAlpha: 0,
                y: 6
            }, {
                autoAlpha: 1,
                y: 0,
                duration: 0.4,
                ease: "power2.out"
            }, 0.28)
            .to(loader, {
                yPercent: -100,
                duration: 0.78,
                ease: "power4.inOut"
            }, 0.88);
    } else {
        if (loader) loader.hidden = true;
        animateSlideContent(slides[activeIndex]);
    }
});
