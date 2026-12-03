import { getCurrentUser } from "./services/auth.service.js";

// the admin pages stay hidden (class admin-checking) until the backend confirms an admin
async function isAdmin() {
    try {
        const user = await getCurrentUser();
        return user.role === "admin";
    } catch (error) {
        // no login, a student or no answer from the backend: no access
        return false;
    }
}

function showNoAccess() {

    if (document.querySelector(".admin-no-access")) return;

    const message = document.createElement("main");
    message.className = "error-page admin-no-access";

    const logo = document.createElement("img");
    logo.className = "error-logo";
    logo.src = "../assets/icons/logo.png";
    logo.alt = "Highcharts Course Portal";

    const title = document.createElement("h1");
    title.textContent = "This page is only available for admins";

    const text = document.createElement("p");
    text.textContent = "Please log in with an admin account to see it.";

    const link = document.createElement("a");
    link.className = "course-button";
    link.href = "login.html";
    link.textContent = "Go to the login";

    message.append(logo, title, text, link);
    document.body.append(message);
}

async function checkAccess() {
    if (await isAdmin()) {
        document.querySelector(".admin-no-access")?.remove();
        document.body.classList.remove("admin-checking");
    } else {
        document.body.classList.add("admin-checking");
        showNoAccess();
    }
}

await checkAccess();

// after "Back" the browser may show a remembered page, so check again then
window.addEventListener("pageshow", (event) => {
    if (event.persisted) checkAccess();
});