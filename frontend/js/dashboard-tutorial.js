(() => {
    const tutorial = document.querySelector(".tutorial-card");
    const heading = tutorial?.querySelector("#tutorial-heading");
    const dismissButton = tutorial?.querySelector(".tutorial-dismiss");
    const openButton = tutorial?.querySelector(".tutorial-open");
    const guide = tutorial?.querySelector(".tutorial-guide");
    const showButton = document.querySelector(".tutorial-show");
    if (!tutorial || !heading || !dismissButton || !openButton || !guide || !showButton) return;

    const dismissedKey = "highcharts-dashboard-tutorial-dismissed";
    const seenKey = "highcharts-dashboard-tutorial-seen";

    const readFlag = (key) => {
        try {
            return localStorage.getItem(key) === "true";
        } catch (error) {
            return false;
        }
    };

    const writeFlag = (key, value) => {
        try {
            if (value) {
                localStorage.setItem(key, "true");
            } else {
                localStorage.removeItem(key);
            }
        } catch (error) {
            // state lasts until page is refreshed if browser storage is disabled
        }
    };

    // heading says "New User?" until the guide was hidden once
    let seen = readFlag(seenKey) || readFlag(dismissedKey);

    const setHeading = () => {
        heading.textContent = seen ? "Platform quick guide" : "New User?";
    };

    const showSmallCard = () => {
        openButton.hidden = false;
        guide.hidden = true;
    };

    tutorial.hidden = readFlag(dismissedKey);
    showButton.hidden = !tutorial.hidden;
    setHeading();
    showSmallCard();

    openButton.addEventListener("click", () => {
        openButton.hidden = true;
        guide.hidden = false;
        guide.querySelector("h3").focus();
    });

    dismissButton.addEventListener("click", () => {
        seen = true;
        tutorial.hidden = true;
        showButton.hidden = false;
        showSmallCard();
        writeFlag(dismissedKey, true);
        writeFlag(seenKey, true);
        showButton.focus();
    });

    showButton.addEventListener("click", () => {
        setHeading();
        tutorial.hidden = false;
        showButton.hidden = true;
        writeFlag(dismissedKey, false);
        dismissButton.focus();
    });
})();