# Backend

This folder holds the Flask backend of our course portal. It saves the progress of the 
students in an SQLite database, checks the quiz answers and gives the admin an overview 
of all students. It also serves the `frontend/` folder as static files and answers the 
questions of the AI assistant with prepared answers.

This file is a short overview of the backend code. The setup, the API endpoints, 
the architecture and the known limitations are described in the [main README](../README.md), 
which is the main source.

## Files

The files are listed by role: first the application, then its helper files, then the tests.

| File | Content |
|---|---|
| `app.py` | Flask app: routes for login, progress, quiz, reset, date-filtered admin insights and the assistant, serves the frontend and creates the database on the first start |
| `database.py` | Database schema (six tables), connection helper and the demo data (two users, one course, five steps) |
| `progress.py` | Rules for progress, quiz attempts, reset and the admin dashboard statistics and activity events |
| `quiz_answers.py` | The correct quiz answers and the check of a submission (the answers stay in the backend) |
| `help_answers.py` | Prepared answers of the AI assistant |
| `error_messages.py` | All error texts the backend sends to the frontend |
| `requirements.txt` | Python dependencies |
| `test_helpers.py` | Shared test setup with a temporary database |
| `test_progress.py` | Tests for login, progress, quiz and reset |
| `test_admin.py` | Tests for the admin insights |
| `test_help.py` | Tests for the help endpoint |
| `test_errors.py` | Tests for the 404, 405 and 500 answers |

## Data model

The database file `course_portal.db` is created on the first start of the app. It is not part of the repository.

| Table | One row is | Columns |
|---|---|---|
| `users` | a user | `id`, `name`, `role` (`student` or `admin`) |
| `courses` | a course | `id`, `slug`, `title` |
| `steps` | a step of a course | `id`, `course_id`, `position`, `title`, `percent` |
| `progress` | a step a user has reached | `user_id`, `step_id`, `completed_at` |
| `quiz_attempts` | one quiz attempt | `id`, `user_id`, `course_id`, `submitted_at`, `correct_count`, `passed` |
| `activity_events` | a permanent activity record | `id`, `user_id`, `course_id`, `event_type`, `detail`, `occurred_at`, `source_key` |

The 100 % of a passed course is not saved as a step. The backend calculates it when a passed quiz attempt exists.

`progress.completed_at`, `quiz_attempts.submitted_at` and `activity_events.occurred_at` use SQLite's `CURRENT_TIMESTAMP` (UTC). The append-only `activity_events` table provides the dates shown in the admin dashboard activity feed and powers its period filter. Existing progress and quiz records are copied into this table when the backend starts after the update.

## Progress, quiz, reset and access rules

| Position | Step | Percent |
|---|---|---|
| 1 | Introduction | 1 |
| 2 | Task 1 | 25 |
| 3 | Task 2 | 50 |
| 4 | Task 3 | 75 |
| 5 | Quiz | 90 |

- **Progress:** A step counts when the user reaches it. The earlier steps must be reached first, otherwise the backend answers `409`. The progress is the percent of the highest reached step, and 100 % if the quiz was passed.
- **Quiz:** It is only accepted after step 5 was reached. All four answers must be right to pass. After each attempt the backend returns the correct answer for every question. After three wrong attempts the fourth one gets a `409`, and after a pass no new attempt is counted.
- **Reset:** It deletes the current progress and quiz attempts so the user can start again (the "Restart Course" button in the frontend). It adds a `course_reset` event to `activity_events`; earlier events stay in the log.
- **Access:** Without a login the backend answers `401` ("Please log in first."). The admin insights are only for admins, students get `403`.

## Admin dashboard data

The admin dashboard reads its figures from `GET /api/admin/insights/<slug>`. When Alex reaches a course step, `record_step` saves the current state in `progress` and appends a `step_reached` event. A quiz submission is saved in `quiz_attempts` and appended as either `quiz_attempt` or `course_completed`. Reloading the admin dashboard or changing its period filter requests the data again, so new activity appears there.

The `students` list and `passed_count` describe the current course state. The activity feed is historical: resetting a course clears the current progress and attempts, but keeps previous activity and adds an event saying Alex restarted the course. If he reaches steps or passes the quiz again, those actions add new events. This lets the dashboard show both his current progress and the course history.

The endpoint accepts optional inclusive date bounds in ISO format. They can be used individually or together:

```text
GET /api/admin/insights/build-pie-charts-react?from=2026-12-01&to=2026-12-10
```

The response keeps the all-time `students` status and `passed_count`, and also returns period-based fields:

| Field | Meaning |
|---|---|
| `active_student_count` | Distinct students with at least one activity event in the selected period, including a course restart |
| `active_course_count` | Courses in the catalogue; this demo currently has one |
| `period_completion_count` | Course completion events in the selected period |
| `events` | Step reached, quiz attempt, course completion and course restart events in the selected period, newest first, with `type`, `title`, `detail` and `occurred_at` |

Each item in `students` includes the student's current all-time progress, step, quiz attempts, latest score and pass date. The date filter applies to activity events and period counts; it does not rewind a student's current progress to an earlier date. Invalid dates or a start date after the end date return `400` with `INVALID_DATE_RANGE`.

The dashboard only reports events the database actually records. It does not report registrations, demographics or time spent learning because the current schema does not store those details. The CSV export is created by the frontend from the filtered `events` returned here.

## Error messages

All error texts are found in `error_messages.py`. Every error response of the API is JSON with the key `error`, for example `{"error": "Please log in first."}`. Addresses outside `/api` (pages in the browser) get the pages `404.html` or `500.html` from `frontend/pages` instead.

| Status | Situation | Message |
|---|---|---|
| 400 | Log in without choosing a role | Please choose whether you want to log in as a student or an admin. |
| 400 | Step is not sent as a number | Something went wrong while saving your progress. Please try again. |
| 400 | Quiz submitted without all answers | Please answer all questions. |
| 400 | Help question is empty | Please enter a question. |
| 400 | Invalid admin insights date or start date after end date | Please enter a valid date range. |
| 401 | Not logged in | Please log in first. |
| 403 | Student opens the admin dashboard | This page is only available for admins. |
| 404 | User not found | We could not find this account. Please check your login details and try again. |
| 404 | Course not found | We could not find this course. Please go back to the course overview. |
| 404 | Step not found | We could not find this step. Please go back to the course overview. |
| 404 | Quiz not found | We could not find this quiz. Please go back to the course overview. |
| 404 | Unknown address under `/api` | We could not find what you were looking for. |
| 405 | Method not allowed, for example `PUT` on `/api/login` | This action is not allowed here. |
| 409 | Step saved before the earlier steps | Please finish the earlier steps first. |
| 409 | Quiz submitted before all tasks | Please finish all tasks before you take the quiz. |
| 409 | Fourth quiz attempt | All three quiz attempts were used. Please restart the course. |
| 500 | Unexpected error in the backend | Something went wrong on our side. Please try again in a few minutes. |

The frontend sends students to the log in page when it receives exactly the 401 text, so that text must not change.

## Configuration

| Setting | Where | Value |
|---|---|---|
| Port | `app.py` (`app.run`) | `5001` |
| Secret key for the session cookie | environment variable `SECRET_KEY` | `demo-only-secret-key` if the variable is not set |
| Database file | `database.py` (`DB_PATH`) | `backend/course_portal.db` |

The demo key is part of the public code, so it is only fine for a demo and must be replaced in a real product (see the known limitations in the [main README](../README.md)). The app also runs in Flask debug mode, which is meant for local development only.

## Tests

The tests use `unittest` from the Python standard library and a temporary database, so the real `course_portal.db` is not touched. Run them in the `backend` folder with the virtual environment active:

```bash
python -m unittest
```

A run ends with `OK` if all tests pass. A single test file runs with its name, for example `python -m unittest test_admin`.
