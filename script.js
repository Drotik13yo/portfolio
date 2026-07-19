const menuButton = document.querySelector("#menuButton");
const sidebar = document.querySelector("#sidebar");
const navLinks = document.querySelectorAll(".nav__link");
const sections = document.querySelectorAll("main section[id]");

menuButton.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
});

navLinks.forEach((link) => {
    link.addEventListener("click", () => {
        sidebar.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
    });
});

const observer = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) {
                return;
            }

            navLinks.forEach((link) => {
                link.classList.toggle(
                    "active",
                    link.getAttribute("href") === `#${entry.target.id}`
                );
            });
        });
    },
    {
        rootMargin: "-35% 0px -55% 0px",
        threshold: 0
    }
);

sections.forEach((section) => observer.observe(section));

document.addEventListener("click", (event) => {
    const clickedOutsideSidebar =
        !sidebar.contains(event.target) &&
        !menuButton.contains(event.target);

    if (window.innerWidth <= 900 && clickedOutsideSidebar) {
        sidebar.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
    }
});

const contactForm = document.querySelector("#contactForm");
const formStatus = document.querySelector("#formStatus");

if (contactForm && formStatus) {
    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const submitButton = contactForm.querySelector('button[type="submit"]');
        const buttonText = contactForm.querySelector(".contact-form__button-text");
        const originalButtonText = buttonText.textContent;

        formStatus.textContent = "Sending your message...";
        formStatus.className = "contact-form__status";
        submitButton.disabled = true;
        buttonText.textContent = "Sending...";

        try {
            const response = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                body: new FormData(contactForm)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "The message could not be sent.");
            }

            formStatus.textContent = "Thank you! Your message has been sent successfully.";
            formStatus.classList.add("is-success");
            contactForm.reset();
        } catch (error) {
            formStatus.textContent = "Something went wrong. Please try again or contact me by email.";
            formStatus.classList.add("is-error");
            console.error("Contact form error:", error);
        } finally {
            submitButton.disabled = false;
            buttonText.textContent = originalButtonText;
        }
    });
}
