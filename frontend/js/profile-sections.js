(() => {
    const sections = document.querySelectorAll("details.profile-setting");
    if (!sections.length) return;

    const desktop = window.matchMedia("(min-width: 700px)");

    const applyDefault = () => {
        sections.forEach((section) => {
            section.open = desktop.matches;
        });
    };

    applyDefault();
    desktop.addEventListener("change", applyDefault);
})();