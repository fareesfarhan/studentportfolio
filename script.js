
document.addEventListener("DOMContentLoaded", () => {

    /* =================================
       1. WEBSITE INTRO
    ================================= */

    const intro = document.getElementById("introScreen");

    if (intro) {
        if (sessionStorage.getItem("introPlayed")) {
            intro.remove();
        } else {
            sessionStorage.setItem("introPlayed", "true");

            // Loading Percentage Counter
            const percentage = document.getElementById("loadingPercentage");
            let progress = 0;

            const loadingInterval = setInterval(() => {
                progress++;

                if (percentage) {
                    percentage.textContent = progress + "%";
                }

                if (progress >= 100) {
                    clearInterval(loadingInterval);
                }
            }, 22);

            setTimeout(() => {
                intro.classList.add("intro-hidden");

                setTimeout(() => {
                    intro.remove();
                }, 900);

            }, 2800);
        }
    }


    /* =================================
       2. MINI MUSIC PLAYER
    ================================= */

    const player = document.querySelector(".site-mini-player");

    if (!player) return;


    // Hide the mini player when the footer enters the screen.
    function updateMiniPlayerVisibility() {
        const footer = document.querySelector("footer");

        if (!footer) {
            player.classList.remove("hide-at-footer");
            return;
        }

        const footerPosition = footer.getBoundingClientRect();

        if (footerPosition.top < window.innerHeight) {
            player.classList.add("hide-at-footer");
        } else {
            player.classList.remove("hide-at-footer");
        }
    }


    // Check when scrolling or resizing.
    window.addEventListener("scroll", updateMiniPlayerVisibility);
    window.addEventListener("resize", updateMiniPlayerVisibility);

    updateMiniPlayerVisibility();


    /* =================================
       SCROLL REVEAL
    ================================= */

    function initScrollReveal(container = document) {

        const revealElements = container.querySelectorAll(
        "main section:not(:has(.site-mini-player)), " +
        "main article:not(:has(.site-mini-player)), " +
        "main .family-card, " +
        "main .gallery-item, " +
        "main .family-carousel"
        );

        if (!("IntersectionObserver" in window)) {
            revealElements.forEach((element) => {
                element.classList.add("scroll-reveal", "revealed");
            });
            return;
        }

        const observer = new IntersectionObserver((entries, observer) => {

            entries.forEach((entry) => {

                if (entry.isIntersecting) {
                    entry.target.classList.add("revealed");
                    observer.unobserve(entry.target);
                }

            });

        }, {
            threshold: 0.12
        });

        revealElements.forEach((element) => {
            element.classList.add("scroll-reveal");
            observer.observe(element);
        });
    }

    // Activate scroll reveal on the initial page.
    initScrollReveal();


    // FAMILY IMAGE CAROUSEL
    function initFamilyCarousel(container = document) {

        const carousels = container.querySelectorAll(".family-carousel");

        carousels.forEach((carousel) => {

            if (carousel.dataset.initialized === "true") return;
            carousel.dataset.initialized = "true";

            const slides = carousel.querySelectorAll(".family-slide");
            const dots = carousel.querySelectorAll(".carousel-dot");
            const prevButton = carousel.querySelector(".carousel-prev");
            const nextButton = carousel.querySelector(".carousel-next");

            if (!slides.length || !prevButton || !nextButton) return;

            let currentIndex = 0;

            function showSlide(index) {

                currentIndex = (index + slides.length) % slides.length;

                slides.forEach((slide, i) => {
                    slide.classList.toggle("active", i === currentIndex);
                });

                dots.forEach((dot, i) => {
                    dot.classList.toggle("active", i === currentIndex);
                });
            }

            prevButton.addEventListener("click", () => {
                showSlide(currentIndex - 1);
            });

            nextButton.addEventListener("click", () => {
                showSlide(currentIndex + 1);
            });

            dots.forEach((dot, i) => {
                dot.addEventListener("click", () => {
                    showSlide(i);
                });
            });

            showSlide(0);

        });
    }

    initFamilyCarousel();


    /* =================================
       3. PAGE NAVIGATION
    ================================= */

    async function loadPage(url, addHistory = true) {
        try {
            const response = await fetch(url);

            if (!response.ok) {
                window.location.href = url;
                return;
            }

            const html = await response.text();

            const newDocument = new DOMParser().parseFromString(
                html,
                "text/html"
            );


            // Remember the current music position.
            const audio = player.querySelector("audio");
            const savedTime = audio ? audio.currentTime : 0;
            const wasPlaying = audio ? !audio.paused : false;

            const newMain = newDocument.querySelector("main");
            const currentMain = document.querySelector("main");

            if (!newMain || !currentMain) {
                window.location.href = url;
                return;
            }


            // Find where the existing player belongs on the new page.
            const newPlayer = newMain.querySelector(".site-mini-player");

            const placeholder = newMain.querySelector(
                ".site-mini-player-placeholder"
            );

            if (newPlayer) {
                newPlayer.replaceWith(player);
            } else if (placeholder) {
                placeholder.replaceWith(player);
            } else {
                window.location.href = url;
                return;
            }


            // Replace the page content without recreating the audio player.
            currentMain.replaceWith(newMain);

            // Trigger page fade-up animation.
            newMain.classList.remove("page-fade-up");

            void newMain.offsetWidth;

            newMain.classList.add("page-fade-up");

            // Activate scroll reveal on the newly loaded page.
            initScrollReveal(newMain);

            initFamilyCarousel(newMain);

            // Restore the music position after changing pages.
            if (audio) {
                const restoreAudio = () => {
                    audio.currentTime = savedTime;

                    if (wasPlaying) {
                        audio.play().catch(() => {
                            console.log("Playback needs user interaction.");
                        });
                    }
                };

                if (audio.readyState >= 1) {
                    restoreAudio();
                } else {
                    audio.addEventListener("loadedmetadata", restoreAudio, {
                        once: true
                    });
                }
            }


            document.title = newDocument.title;

            if (addHistory) {
                history.pushState({}, "", url);
            }


            // Update mini player visibility for the new page.
            updateMiniPlayerVisibility();


            // Update the active navigation link.
            document.querySelectorAll(".nav-links a").forEach((link) => {
                link.removeAttribute("aria-current");

                if (
                    new URL(link.href).pathname ===
                    new URL(url, window.location.href).pathname
                ) {
                    link.setAttribute("aria-current", "page");
                }
            });


            window.scrollTo(0, 0);

            // Check visibility again after returning to the top.
            updateMiniPlayerVisibility();

        } catch (error) {
            window.location.href = url;
        }
    }


    /* =================================
       4. HANDLE NAVIGATION LINKS
    ================================= */

    document.addEventListener("click", (event) => {
        const link = event.target.closest("a");

        if (
            !link ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey ||
            link.target === "_blank"
        ) {
            return;
        }

        const url = new URL(link.href, window.location.href);

        if (
            url.origin !== window.location.origin ||
            !url.pathname.endsWith(".html")
        ) {
            return;
        }

        event.preventDefault();

        loadPage(url.href);
    });


    /* =================================
       5. BROWSER BACK AND FORWARD
    ================================= */

    window.addEventListener("popstate", () => {
        loadPage(window.location.href, false);
    });

});
