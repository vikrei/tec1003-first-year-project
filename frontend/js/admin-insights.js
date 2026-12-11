import { getAdminInsights } from "./services/admin-insights.service.js";

const dashboard = document.querySelector("[data-admin-dashboard]");

if (dashboard) {
    const courseFilter = dashboard.querySelector("[data-course-filter]");
    const periodFilter = dashboard.querySelector("[data-period-filter]");
    const customDateRange = dashboard.querySelector("[data-custom-date-range]");
    const dateFromInput = dashboard.querySelector("[data-date-from]");
    const dateToInput = dashboard.querySelector("[data-date-to]");
    const eventsList = dashboard.querySelector("[data-admin-events]");
    const eventsMessage = dashboard.querySelector("[data-admin-events-message]");
    const dashboardMessage = dashboard.querySelector("[data-admin-dashboard-message]");
    const studentDetails = dashboard.querySelector("[data-admin-student-details]");
    const exportButton = dashboard.querySelector("[data-export-insights]");
    let currentData = null;
    let requestNumber = 0;

    function localDateString(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function setDefaultCustomDates() {
        const today = new Date();
        const firstDay = new Date(today);
        firstDay.setDate(today.getDate() - 29);
        dateFromInput.value = localDateString(firstDay);
        dateToInput.value = localDateString(today);
    }

    function getSelectedRange() {
        const period = periodFilter.value;
        if (period === "all") return { from: "", to: "" };
        if (period === "custom") return { from: dateFromInput.value, to: dateToInput.value };

        const today = new Date();
        const firstDay = new Date(today);
        firstDay.setDate(today.getDate() - Number(period) + 1);
        return { from: localDateString(firstDay), to: localDateString(today) };
    }

    function relativeTime(timestamp) {
        const date = new Date(`${timestamp.replace(" ", "T")}Z`);
        if (Number.isNaN(date.getTime())) return timestamp;

        const seconds = Math.round((date.getTime() - Date.now()) / 1000);
        const absoluteSeconds = Math.abs(seconds);
        const units = [
            [60, "second"],
            [60 * 60, "minute"],
            [24 * 60 * 60, "hour"],
            [7 * 24 * 60 * 60, "day"],
            [30 * 24 * 60 * 60, "week"],
            [365 * 24 * 60 * 60, "month"],
            [Number.POSITIVE_INFINITY, "year"],
        ];
        const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
        let divisor = 1;
        let unit = "second";
        for (const [threshold, nextUnit] of units) {
            unit = nextUnit;
            if (absoluteSeconds < threshold) break;
            divisor = threshold;
        }
        return formatter.format(Math.round(seconds / divisor), unit);
    }

    function renderEvents(events) {
        eventsList.replaceChildren();
        if (!events.length) {
            eventsMessage.textContent = "No activity here yet.";
            eventsMessage.hidden = false;
            return;
        }

        eventsMessage.hidden = true;
        events.slice(0, 4).forEach((event) => {
            const item = document.createElement("li");
            item.className = "admin-event-item";
            const content = document.createElement("div");
            const title = document.createElement("h3");
            title.textContent = event.title;
            const detail = document.createElement("p");
            detail.textContent = event.detail;
            const time = document.createElement("time");
            time.dateTime = `${event.occurred_at.replace(" ", "T")}Z`;
            time.textContent = relativeTime(event.occurred_at);
            content.append(title, detail);
            item.append(content, time);
            eventsList.append(item);
        });
    }

    function renderStudentDetails(students) {
        studentDetails.replaceChildren();
        if (!students.length) {
            const empty = document.createElement("p");
            empty.className = "admin-dashboard-message";
            empty.textContent = "No student accounts are available.";
            studentDetails.append(empty);
            return;
        }

        const table = document.createElement("table");
        table.className = "admin-student-list";
        const header = document.createElement("thead");
        const headingRow = document.createElement("tr");
        ["Student", "Progress", "Current step", "Quiz attempts", "Latest score", "Status"].forEach((label) => {
            const cell = document.createElement("th");
            cell.scope = "col";
            cell.textContent = label;
            headingRow.append(cell);
        });
        header.append(headingRow);

        const body = document.createElement("tbody");
        students.forEach((student) => {
            const row = document.createElement("tr");
            const values = [
                student.name,
                `${student.percent}%`,
                student.passed ? "Course completed" : student.step ? `Step ${student.step}` : "Not started",
                String(student.attempts),
                student.last_score === null ? "—" : `${student.last_score}/4`,
                student.passed ? "Passed" : "In progress",
            ];
            values.forEach((value) => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.append(cell);
            });
            body.append(row);
        });
        table.append(header, body);
        studentDetails.append(table);
    }

    function renderCourseActivity(data) {
        const container = dashboard.querySelector("[data-course-activity]");
        container.replaceChildren();
        const courseName = document.createElement("strong");
        courseName.textContent = data.course;
        container.append(courseName);

        if (!data.students.length) {
            const empty = document.createElement("p");
            empty.className = "admin-card-note";
            empty.textContent = "No student accounts are available.";
            container.append(empty);
            return;
        }

        data.students.forEach((student) => {
            const row = document.createElement("div");
            row.className = "admin-course-row";
            const rowHeader = document.createElement("div");
            rowHeader.className = "admin-course-row-header";
            const name = document.createElement("span");
            name.textContent = student.name;
            const percent = document.createElement("span");
            percent.textContent = `${student.percent}%`;
            const progress = document.createElement("div");
            progress.className = "admin-course-progress";
            progress.setAttribute("role", "progressbar");
            progress.setAttribute("aria-label", `${student.name} course progress`);
            progress.setAttribute("aria-valuemin", "0");
            progress.setAttribute("aria-valuemax", "100");
            progress.setAttribute("aria-valuenow", String(student.percent));
            const fill = document.createElement("span");
            fill.style.width = `${student.percent}%`;
            progress.append(fill);
            rowHeader.append(name, percent);
            row.append(rowHeader, progress);
            container.append(row);
        });
    }

    function renderInsights(data) {
        currentData = data;
        const totalStudents = data.student_count;
        const activeStudents = Math.min(data.active_student_count, totalStudents);
        const inactiveStudents = Math.max(totalStudents - activeStudents, 0);
        const activeShare = totalStudents ? (activeStudents / totalStudents) * 100 : 0;

        dashboard.querySelector("[data-student-count]").textContent = String(totalStudents);
        dashboard.querySelector("[data-active-student-count]").textContent = String(activeStudents);
        dashboard.querySelector("[data-inactive-student-count]").textContent = String(inactiveStudents);
        dashboard.querySelector("[data-student-donut]").style.setProperty("--active-share", `${activeShare}%`);
        dashboard.querySelector("[data-student-donut]").setAttribute(
            "aria-label",
            `${activeStudents} of ${totalStudents} students had course activity during the selected period`,
        );
        dashboard.querySelector("[data-active-course-count]").textContent = String(data.active_course_count);
        dashboard.querySelector("[data-period-completion-count]").textContent = String(data.period_completion_count);
        dashboard.querySelector("[data-period-certificate-count]").textContent = String(data.period_completion_count);

        renderEvents(data.events);
        renderCourseActivity(data);
        renderStudentDetails(data.students);
        dashboardMessage.hidden = true;
    }

    async function loadInsights() {
        const range = getSelectedRange();
        if (periodFilter.value === "custom" && (!range.from || !range.to || range.from > range.to)) {
            dashboardMessage.textContent = "Choose a valid start and end date.";
            dashboardMessage.hidden = false;
            return;
        }

        dashboardMessage.textContent = "Updating dashboard…";
        dashboardMessage.hidden = false;
        eventsMessage.textContent = "Loading course activity…";
        eventsMessage.hidden = false;
        const thisRequest = ++requestNumber;
        try {
            const data = await getAdminInsights(courseFilter.value, range);
            if (thisRequest !== requestNumber) return;
            renderInsights(data);
        } catch (error) {
            if (thisRequest !== requestNumber) return;
            dashboardMessage.textContent = error.message;
            dashboardMessage.hidden = false;
            eventsList.replaceChildren();
            eventsMessage.textContent = "Course activity could not be loaded.";
            eventsMessage.hidden = false;
        }
    }

    function downloadCsv() {
        if (!currentData) return;
        const rows = [
            ["Timestamp (UTC)", "Event", "Details"],
            ...currentData.events.map((event) => [event.occurred_at, event.title, event.detail]),
        ];
        const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
        const file = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
        const link = document.createElement("a");
        const fileUrl = URL.createObjectURL(file);
        link.href = fileUrl;
        link.download = "course-activity.csv";
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(fileUrl), 0);
    }

    dashboard.querySelector("[data-admin-filters]").addEventListener("submit", (event) => {
        event.preventDefault();
        loadInsights();
    });

    periodFilter.addEventListener("change", () => {
        const custom = periodFilter.value === "custom";
        customDateRange.hidden = !custom;
        if (custom) {
            setDefaultCustomDates();
            return;
        }
        loadInsights();
    });

    courseFilter.addEventListener("change", loadInsights);
    exportButton.addEventListener("click", downloadCsv);
    dashboard.querySelectorAll("[data-open-student-details]").forEach((button) => {
        button.addEventListener("click", () => {
            const details = dashboard.querySelector(".admin-student-details");
            details.open = true;
            details.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    });

    setDefaultCustomDates();
    loadInsights();
}
