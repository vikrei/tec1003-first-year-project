"""progress rules for the course portal: steps reached, percent, quiz result"""

from uuid import uuid4

from database import get_connection
import error_messages as messages
from quiz_answers import check_answers, is_complete


def get_course(connection, slug):
    """return the course row for a slug, or None"""
    return connection.execute(
        "SELECT id, slug, title FROM courses WHERE slug = ?", (slug,)
    ).fetchone()


def get_status(user_id, slug):
    """return percent, passed, attempts and the reached step for a user, or None if the course is unknown"""

    connection = get_connection()
    try:
        course = get_course(connection, slug)
        if course is None:
            return None

        attempts = connection.execute(
            "SELECT COUNT(*) FROM quiz_attempts WHERE user_id = ? AND course_id = ?",
            (user_id, course["id"]),
        ).fetchone()[0]

        passed = (
            connection.execute(
                "SELECT COUNT(*) FROM quiz_attempts "
                "WHERE user_id = ? AND course_id = ? AND passed = 1",
                (user_id, course["id"]),
            ).fetchone()[0]
            > 0
        )

        reached = connection.execute(
            "SELECT MAX(s.percent), MAX(s.position) FROM progress p "
            "JOIN steps s ON s.id = p.step_id "
            "WHERE p.user_id = ? AND s.course_id = ?",
            (user_id, course["id"]),
        ).fetchone()

        percent = 100 if passed else (reached[0] or 0)
        return {
            "percent": percent,
            "passed": passed,
            "attempts": attempts,
            "step": reached[1] or 0,
        }
    finally:
        connection.close()


def record_step(user_id, slug, position):
    """save that a user reached a step, Return (ok, message, status code)"""
    connection = get_connection()
    try:
        course = get_course(connection, slug)
        if course is None:
            return False, messages.COURSE_NOT_FOUND, 404

        steps = connection.execute(
            "SELECT id, position, title FROM steps WHERE course_id = ? ORDER BY position",
            (course["id"],),
        ).fetchall()
        step = next((s for s in steps if s["position"] == position), None)
        if step is None:
            return False, messages.STEP_NOT_FOUND, 404

        reached_ids = {
            row["step_id"]
            for row in connection.execute(
                "SELECT step_id FROM progress WHERE user_id = ?", (user_id,)
            )
        }
        if any(s["id"] not in reached_ids for s in steps if s["position"] < position):
            return False, messages.EARLIER_STEPS_FIRST, 409

        saved_step = connection.execute(
            "INSERT OR IGNORE INTO progress (user_id, step_id) VALUES (?, ?)",
            (user_id, step["id"]),
        )
        if saved_step.rowcount:
            connection.execute(
                "INSERT INTO activity_events "
                "(user_id, course_id, event_type, detail, source_key) "
                "VALUES (?, ?, 'step_reached', ?, ?)",
                (user_id, course["id"], step["title"], f"progress:{uuid4().hex}"),
            )
        connection.commit()
        return True, "Step saved.", 200
    finally:
        connection.close()


def submit_quiz(user_id, slug, submitted):
    """check a quiz submission and count the attempt, return result, message, code"""
    connection = get_connection()
    try:
        course = get_course(connection, slug)
        if course is None:
            return None, messages.COURSE_NOT_FOUND, 404

        if not is_complete(submitted):
            return None, messages.ANSWER_ALL_QUESTIONS, 400

        quiz_step = connection.execute(
            "SELECT id FROM steps WHERE course_id = ? ORDER BY position DESC LIMIT 1",
            (course["id"],),
        ).fetchone()
        if quiz_step is None:
            return None, messages.QUIZ_NOT_FOUND, 404

        reached_quiz = connection.execute(
            "SELECT COUNT(*) FROM progress WHERE user_id = ? AND step_id = ?",
            (user_id, quiz_step["id"]),
        ).fetchone()[0]
        if not reached_quiz:
            return None, messages.FINISH_TASKS_FIRST, 409

        attempts = connection.execute(
            "SELECT COUNT(*) FROM quiz_attempts WHERE user_id = ? AND course_id = ?",
            (user_id, course["id"]),
        ).fetchone()[0]
        already_passed = (
            connection.execute(
                "SELECT COUNT(*) FROM quiz_attempts "
                "WHERE user_id = ? AND course_id = ? AND passed = 1",
                (user_id, course["id"]),
            ).fetchone()[0]
            > 0
        )

        if not already_passed and attempts >= 3:
            return None, messages.ATTEMPTS_USED_UP, 409

        result = check_answers(submitted)
        if not already_passed:
            attempt = connection.execute(
                "INSERT INTO quiz_attempts (user_id, course_id, correct_count, passed) "
                "VALUES (?, ?, ?, ?)",
                (user_id, course["id"], result["score"], int(result["passed"])),
            )
            connection.execute(
                "INSERT INTO activity_events "
                "(user_id, course_id, event_type, detail, source_key) "
                "VALUES (?, ?, ?, ?, ?)",
                (
                    user_id,
                    course["id"],
                    "course_completed" if result["passed"] else "quiz_attempt",
                    f"Score: {result['score']}/4",
                    f"quiz:{attempt.lastrowid}",
                ),
            )
            connection.commit()
            attempts += 1

        result["attempt"] = attempts
        result["already_passed"] = already_passed
        result["percent"] = get_status(user_id, slug)["percent"]
        return result, "Quiz checked.", 200
    finally:
        connection.close()


def reset_course(user_id, slug):
    """delete progress and quiz attempts of a user for a course, return ok, message, code"""
    connection = get_connection()
    try:
        course = get_course(connection, slug)
        if course is None:
            return False, messages.COURSE_NOT_FOUND, 404

        connection.execute(
            "DELETE FROM progress WHERE user_id = ? AND step_id IN "
            "(SELECT id FROM steps WHERE course_id = ?)",
            (user_id, course["id"]),
        )
        connection.execute(
            "DELETE FROM quiz_attempts WHERE user_id = ? AND course_id = ?",
            (user_id, course["id"]),
        )
        connection.execute(
            "INSERT INTO activity_events "
            "(user_id, course_id, event_type, detail, source_key) "
            "VALUES (?, ?, 'course_reset', ?, ?)",
            (user_id, course["id"], course["title"], f"reset:{uuid4().hex}"),
        )
        connection.commit()
        return True, "Course reset.", 200
    finally:
        connection.close()


def admin_insights(slug, date_from=None, date_to=None):
    """return current course insights and persistent events for an optional date range"""
    connection = get_connection()
    try:
        course = get_course(connection, slug)
        if course is None:
            return None

        students = connection.execute(
            "SELECT id, name FROM users WHERE role = 'student' ORDER BY name"
        ).fetchall()

        rows = []
        for student in students:
            status = get_status(student["id"], slug)
            last_attempt = connection.execute(
                "SELECT correct_count FROM quiz_attempts "
                "WHERE user_id = ? AND course_id = ? ORDER BY id DESC LIMIT 1",
                (student["id"], course["id"]),
            ).fetchone()
            passed_attempt = connection.execute(
                "SELECT submitted_at FROM quiz_attempts "
                "WHERE user_id = ? AND course_id = ? AND passed = 1 ORDER BY id LIMIT 1",
                (student["id"], course["id"]),
            ).fetchone()
            rows.append(
                {
                    "name": student["name"],
                    "percent": status["percent"],
                    "step": status["step"],
                    "passed": status["passed"],
                    "attempts": status["attempts"],
                    "last_score": (
                        last_attempt["correct_count"] if last_attempt else None
                    ),
                    "passed_at": (
                        passed_attempt["submitted_at"] if passed_attempt else None
                    ),
                }
            )

        event_conditions = ["e.course_id = ?"]
        event_parameters = [course["id"]]
        if date_from:
            event_conditions.append("date(e.occurred_at) >= date(?)")
            event_parameters.append(date_from)
        if date_to:
            event_conditions.append("date(e.occurred_at) <= date(?)")
            event_parameters.append(date_to)

        stored_events = connection.execute(
            "SELECT e.user_id, u.name, e.event_type, e.detail, e.occurred_at "
            "FROM activity_events e JOIN users u ON u.id = e.user_id WHERE "
            + " AND ".join(event_conditions)
            + " ORDER BY e.occurred_at DESC, e.id DESC",
            event_parameters,
        ).fetchall()
        event_titles = {
            "step_reached": ("progress", "reached"),
            "quiz_attempt": ("quiz", "submitted a quiz attempt"),
            "course_completed": ("completion", "completed the course"),
            "course_reset": ("reset", "restarted the course"),
        }
        events = []
        for event in stored_events:
            event_type, description = event_titles[event["event_type"]]
            title = (
                f"{event['name']} {description} {event['detail']}"
                if event["event_type"] == "step_reached"
                else f"{event['name']} {description}"
            )
            events.append(
                {
                    "user_id": event["user_id"],
                    "type": event_type,
                    "title": title,
                    "detail": (
                        course["title"]
                        if event["event_type"] in ("step_reached", "course_reset")
                        else event["detail"]
                    ),
                    "occurred_at": event["occurred_at"],
                }
            )
        active_student_ids = {event["user_id"] for event in events}
        active_course_count = connection.execute(
            "SELECT COUNT(*) FROM courses"
        ).fetchone()[0]

        return {
            "course": course["title"],
            "student_count": len(rows),
            "passed_count": sum(1 for row in rows if row["passed"]),
            "active_student_count": len(active_student_ids),
            "active_course_count": active_course_count,
            "period_completion_count": sum(
                1 for event in events if event["type"] == "completion"
            ),
            "events": events,
            "students": rows,
        }
    finally:
        connection.close()
