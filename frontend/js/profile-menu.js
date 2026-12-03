const profileMenuButton = document.querySelector(".profile-menu-button[data-profile-role]");

if (profileMenuButton) {
    const isAdmin = profileMenuButton.dataset.profileRole === "admin";
    const profile = isAdmin
        ? {
              name: "Per Håland",
              role: "Admin & Tutor",
              image: "../assets/images/profile-image-admin.png",
          }
        : {
              name: "Alex Liland",
              role: "Student",
              image: "../assets/images/profile-image-student.png",
          };

    const icons = {
        home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></svg>',
        book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v18H5.5A2.5 2.5 0 0 0 3 23zM21 5.5A2.5 2.5 0 0 0 18.5 3H12v18h6.5a2.5 2.5 0 0 1 2.5 2z" /></svg>',
        inbox: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>',
        courses: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h8M8 11h8M8 15h8" /></svg>',
        settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2A1.7 1.7 0 0 0 5.4 5.8l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9z" /></svg>',
        logout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" /></svg>',
    };

    const links = isAdmin
        ? [
              { href: "admin-profile.html", label: "Profile & Settings", icon: icons.settings },
              { href: "index.html", label: "Log out", icon: icons.logout, isLogout: true },
          ]
        : [
              { href: "student-dashboard.html", label: "Home", icon: icons.home },
              { href: "my-courses.html", label: "My Courses", icon: icons.book },
              { href: "courses.html", label: "All Courses", icon: icons.courses },
              { href: "inbox.html", label: "Inbox", icon: icons.inbox },
              { href: "profile.html", label: "Profile & Settings", icon: icons.settings },
              { href: "index.html", label: "Log out", icon: icons.logout, isLogout: true },
        ];
    
    // name of the current page, e.g. "courses.html"
    const currentPage = window.location.pathname.split("/").pop();

    const menuMarkup = `
        <section class="account-profile-menu" id="account-profile-menu" aria-label="${profile.role} profile menu" hidden>
            <header class="account-profile-menu-header">
                <div>
                    <h2>${profile.name}</h2>
                    <p>${profile.role}</p>
                </div>
                <img src="${profile.image}" alt="">
            </header>
            <nav class="account-profile-menu-links" role="menu" aria-label="Profile navigation">
                ${links
                    .map(
                        (link) => {
                        // Mark the link that points to the page the user is on
                        const current = link.href === currentPage ? ' aria-current="page"' : "";
                        return `
                            <a href="${link.href}" role="menuitem"${current}${link.isLogout ? " data-logout" : ""}>
                                ${link.icon}
                                <span>${link.label}</span>
                            </a>
                        `;
                    })
                    .join("")}
            </nav>
        </section>
    `;

    const menuWrapper = document.createElement("div");
    menuWrapper.innerHTML = menuMarkup;
    document.body.append(menuWrapper.firstElementChild);

    const profileMenu = document.querySelector("#account-profile-menu");
    const menuItems = Array.from(profileMenu.querySelectorAll("[role='menuitem']"));

    function closeMenu(restoreFocus = false) {
        profileMenu.hidden = true;
        profileMenuButton.setAttribute("aria-expanded", "false");
        if (restoreFocus) profileMenuButton.focus();
    }

    function openMenu() {
        profileMenu.hidden = false;
        profileMenuButton.setAttribute("aria-expanded", "true");
        menuItems[0].focus();
    }

    profileMenuButton.addEventListener("click", () => {
        if (profileMenu.hidden) openMenu();
        else closeMenu();
    });

    profileMenu.addEventListener("keydown", (event) => {
        const currentIndex = menuItems.indexOf(document.activeElement);
        let nextIndex = currentIndex;

        if (event.key === "Tab") {
            closeMenu();
            return;
        }

        if (event.key === "Escape") {
            event.preventDefault();
            closeMenu(true);
            return;
        }

        if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % menuItems.length;
        if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + menuItems.length) % menuItems.length;
        if (event.key === "Home") nextIndex = 0;
        if (event.key === "End") nextIndex = menuItems.length - 1;

        if (nextIndex !== currentIndex) {
            event.preventDefault();
            menuItems[nextIndex].focus();
        }
    });

    document.addEventListener("click", async (event) => {
        const logoutTrigger = event.target.closest("[data-logout]");
        if (!logoutTrigger) return;
        event.preventDefault();

        let confirmation = document.querySelector(".logout-confirmation-backdrop");
        if (!confirmation) {
            confirmation = document.createElement("div");
            confirmation.className = "logout-confirmation-backdrop";
            confirmation.hidden = true;
            confirmation.innerHTML = `
                <section class="logout-confirmation" role="dialog" aria-modal="true" aria-labelledby="logout-confirmation-title" aria-describedby="logout-confirmation-message">
                    <span class="logout-confirmation-mark" aria-hidden="true">↗</span>
                    <h2 id="logout-confirmation-title">Log out?</h2>
                    <p id="logout-confirmation-message">Are you sure you want to log out?</p>
                    <div class="logout-confirmation-actions">
                        <button class="logout-confirmation-cancel" type="button">No, stay</button>
                        <button class="logout-confirmation-accept" type="button">Yes, log out</button>
                    </div>
                </section>
            `;
            document.body.append(confirmation);
        }

        const cancelButton = confirmation.querySelector(".logout-confirmation-cancel");
        const acceptButton = confirmation.querySelector(".logout-confirmation-accept");
        const returnFocus = profileMenu.contains(logoutTrigger) ? profileMenuButton : logoutTrigger;
        const closeConfirmation = () => {
            confirmation.hidden = true;
            document.body.classList.remove("logout-confirmation-open");
            returnFocus.focus();
        };

        confirmation.hidden = false;
        document.body.classList.add("logout-confirmation-open");
        cancelButton.focus();

        cancelButton.onclick = closeConfirmation;
        confirmation.onclick = (clickEvent) => {
            if (clickEvent.target === confirmation) closeConfirmation();
        };
        confirmation.onkeydown = (keyEvent) => {
            if (keyEvent.key === "Escape") {
                keyEvent.preventDefault();
                closeConfirmation();
            } else if (keyEvent.key === "Tab") {
                keyEvent.preventDefault();
                (document.activeElement === cancelButton ? acceptButton : cancelButton).focus();
            }
        };
        acceptButton.onclick = async () => {
            acceptButton.disabled = true;
            try {
                const { logout } = await import("./services/auth.service.js");
                await logout();
            } catch (error) {
                // Continue to the start page; logging in again starts a fresh session.
            }
            window.location.href = logoutTrigger.href || "index.html";
        };

        if (!profileMenu.hidden && profileMenu.contains(logoutTrigger)) closeMenu();
    });

    document.addEventListener("click", (event) => {
        if (!profileMenu.hidden && !profileMenu.contains(event.target) && !profileMenuButton.contains(event.target)) {
            closeMenu();
        }
    });
}
