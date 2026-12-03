# Frontend

This folder holds the HTML, CSS and JavaScript for the student and admin sides of the course portal. It shows the course pages, handles navigation and sends login, progress, quiz and help requests to the Flask backend.

This file is a short overview of the frontend code. The setup, demo flow, architecture and known limitations are described in the [main README](../README.md), which is the main source.

## Pages

The pages are grouped by the part of the demo they belong to.

| Pages | Content |
|---|---|
| `index.html`, `login.html` | Start page and mock student/admin login |
| `student-dashboard.html`, `courses.html`, `my-courses.html` | Student dashboard, course catalogue and enrolled course |
| `learning-flow-introduction.html`, `lesson.html`, `quiz.html`, `course-certificate.html` | Demo course introduction, lessons and tasks, quiz and certificate |
| `inbox.html`, `profile.html` | Student inbox and profile/settings screens |
| `admin-dashboard.html`, `admin-inbox.html`, `admin-profile.html` | Admin overview, inbox and profile/settings screens |
| `404.html`, `500.html` | Browser error pages served by Flask |

## Files

The files are listed by role: shared styles first, then page behavior and API services.

| File | Content |
|---|---|
| `css/variables.css` | Design tokens for colors, dark mode, spacing, typography and layout sizes |
| `css/global.css` | Base page, typography and responsive rules |
| `css/components.css` | Shared header, menus, buttons, cards, assistant and confirmation dialogs |
| `css/pages.css` | Layouts and styles for individual student and admin pages |
| `css/skeleton.css` | Loading placeholders for admin insights |
| `css/error-page.css` | Error pages and the hidden-until-checked admin page state |
| `js/services/api-client.js` | Shared JSON requests to `/api`, including timeout and connection error messages |
| `js/services/auth.service.js` | Mock login, current-user lookup and logout requests |
| `js/services/course-progress.service.js` | Read, save and reset course progress |
| `js/services/quiz.service.js` | Submit quiz answers |
| `js/services/admin-insights.service.js` | Load student progress and quiz results for the admin overview |
| `js/services/help.service.js` | Send a question to the scripted help endpoint |
| `js/login.js` | Choose a role, submit the mock login and open the matching dashboard |
| `js/profile-menu.js` | Profile menu, logout confirmation and logout action |
| `js/admin-guard.js` | Check the current user before displaying an admin page |
| `js/admin-insights.js` | Load and display the admin course overview |
| `js/course-progress.js` | Keep course links and progress labels in sync with saved progress |
| `js/lesson.js`, `js/quiz.js` | Lesson progression, task approval flow and quiz submission |
| `js/courses-page.js` | Course catalogue filters and bookmark controls |
| `js/dashboard-tutorial.js` | Student dashboard tutorial hint |
| `js/ai-assistant.js` | Assistant dialog and help requests |
| `js/theme-toggle.js` | Light and dark theme selection |
| `js/footer-modals.js` | Terms, support and about dialogs |
| `js/course-certificate.js` | Certificate page behavior |
| `js/loading.js` | Shared loading helpers |
| `assets/` | Logos, icons, profile pictures and course illustrations |

## How the frontend works

- **Pages:** The frontend uses plain HTML, CSS and JavaScript modules; it has no framework or build step.
- **Backend requests:** Service files use `api-client.js` to call the Flask API on the same origin. Requests time out after 10 seconds and show a friendly message if the backend cannot be reached.
- **Login and access:** Login is a demo role selector. The backend session cookie identifies the selected student or admin. Admin pages stay hidden until `admin-guard.js` confirms the role.
- **Course progress:** Reached steps, quiz attempts and reset actions are stored by the backend. The browser keeps the chosen theme, dashboard tutorial state and course bookmarks locally.
- **Assistant:** The assistant sends questions to the backend, which returns prepared answers; it does not use an external AI service.

## Run and preview

There is no separate frontend server or build command. Follow the setup steps in the [main README](../README.md) to run Flask, then open `http://127.0.0.1:5001`. Do not open an HTML file directly or use Live Server: the login, course progress, quiz, admin overview and assistant need the backend.

GitHub Pages can show the static pages, but backend-connected features do not work there. The inboxes and several admin settings are demo screens and do not manage real email or platform settings.

## Checks

There is no automated frontend test suite. The interactive pages are checked manually; the backend API rules are covered by the tests described in the [backend README](../backend/README.md).
