
from flask import Flask, render_template, request, jsonify
import sqlite3

app = Flask(__name__)


# Database connection
def get_db_connection():
    conn = sqlite3.connect("study.db")
    conn.row_factory = sqlite3.Row
    return conn


# Create database and tables
def create_database():

    conn = get_db_connection()

    # Create tasks table
    conn.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT NOT NULL,
            topic TEXT NOT NULL,
            date TEXT NOT NULL,
            completed INTEGER DEFAULT 0,
            priority TEXT DEFAULT 'Medium'
        )
    """)

    # Check existing task columns
    columns = [
        row[1] for row in conn.execute("PRAGMA table_info(tasks)")
    ]

    if "completed" not in columns:
        conn.execute(
            "ALTER TABLE tasks ADD COLUMN completed INTEGER DEFAULT 0"
        )

    if "priority" not in columns:
        conn.execute(
            "ALTER TABLE tasks ADD COLUMN priority TEXT DEFAULT 'Medium'"
        )

    # Create timetable table
    conn.execute("""
        CREATE TABLE IF NOT EXISTS timetable (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT NOT NULL,
            study_time TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


# Home page
@app.route('/')
def home():
    return render_template('index.html')


# Display all tasks
@app.route('/api/tasks', methods=['GET'])
def get_tasks():

    conn = get_db_connection()

    tasks = conn.execute(
        "SELECT * FROM tasks ORDER BY id DESC"
    ).fetchall()

    result = [dict(task) for task in tasks]

    conn.close()

    return jsonify(result)


# Add new task
@app.route('/api/tasks', methods=['POST'])
def add_task():

    data = request.get_json()

    if not data:
        return jsonify({"error": "Invalid data"}), 400

    subject = data.get('subject', '').strip()
    topic = data.get('topic', '').strip()
    date = data.get('date', '').strip()
    priority = data.get('priority', 'Medium')

    if not subject or not topic or not date:
        return jsonify({"error": "Please fill all details"}), 400

    if priority not in ['High', 'Medium', 'Low']:
        return jsonify({"error": "Invalid priority"}), 400

    conn = get_db_connection()

    conn.execute("""
        INSERT INTO tasks (subject, topic, date, priority)
        VALUES (?, ?, ?, ?)
    """, (subject, topic, date, priority))

    conn.commit()
    conn.close()

    return jsonify({"message": "Task added successfully"})


# Edit task
@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def edit_task(task_id):

    data = request.get_json()

    if not data:
        return jsonify({"error": "Invalid data"}), 400

    subject = data.get('subject', '').strip()
    topic = data.get('topic', '').strip()
    date = data.get('date', '').strip()
    priority = data.get('priority', 'Medium')

    if not subject or not topic or not date:
        return jsonify({"error": "Please fill all details"}), 400

    if priority not in ['High', 'Medium', 'Low']:
        return jsonify({"error": "Invalid priority"}), 400

    conn = get_db_connection()

    conn.execute("""
        UPDATE tasks
        SET subject = ?, topic = ?, date = ?, priority = ?
        WHERE id = ?
    """, (subject, topic, date, priority, task_id))

    conn.commit()
    conn.close()

    return jsonify({"message": "Task updated successfully"})


# Delete task
@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):

    conn = get_db_connection()

    conn.execute(
        "DELETE FROM tasks WHERE id = ?",
        (task_id,)
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Task deleted successfully"})


# Mark task as completed or pending
@app.route('/api/tasks/<int:task_id>/complete', methods=['POST'])
def complete_task(task_id):

    conn = get_db_connection()

    task = conn.execute(
        "SELECT completed FROM tasks WHERE id = ?",
        (task_id,)
    ).fetchone()

    if task is None:
        conn.close()
        return jsonify({"error": "Task not found"}), 404

    new_status = 0 if task['completed'] else 1

    conn.execute(
        "UPDATE tasks SET completed = ? WHERE id = ?",
        (new_status, task_id)
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Task status updated"})


# Display timetable
@app.route('/api/timetable', methods=['GET'])
def get_timetable():

    conn = get_db_connection()

    timetable = conn.execute(
        "SELECT * FROM timetable ORDER BY id DESC"
    ).fetchall()

    result = [dict(item) for item in timetable]

    conn.close()

    return jsonify(result)


# Add timetable
@app.route('/api/timetable', methods=['POST'])
def add_timetable():

    data = request.get_json()

    if not data:
        return jsonify({"error": "Invalid data"}), 400

    subject = data.get('subject', '').strip()
    study_time = data.get('study_time', '').strip()

    if not subject or not study_time:
        return jsonify({"error": "Please fill all details"}), 400

    conn = get_db_connection()

    conn.execute(
        "INSERT INTO timetable (subject, study_time) VALUES (?, ?)",
        (subject, study_time)
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Timetable added successfully"})


# Edit timetable
@app.route('/api/timetable/<int:item_id>', methods=['PUT'])
def edit_timetable(item_id):

    data = request.get_json()

    if not data:
        return jsonify({"error": "Invalid data"}), 400

    subject = data.get('subject', '').strip()
    study_time = data.get('study_time', '').strip()

    if not subject or not study_time:
        return jsonify({"error": "Please fill all details"}), 400

    conn = get_db_connection()

    conn.execute("""
        UPDATE timetable
        SET subject = ?, study_time = ?
        WHERE id = ?
    """, (subject, study_time, item_id))

    conn.commit()
    conn.close()

    return jsonify({"message": "Timetable updated successfully"})


# Delete timetable
@app.route('/api/timetable/<int:item_id>', methods=['DELETE'])
def delete_timetable(item_id):

    conn = get_db_connection()

    conn.execute(
        "DELETE FROM timetable WHERE id = ?",
        (item_id,)
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Timetable deleted successfully"})


# Run application
if __name__ == '__main__':

    create_database()

    app.run(debug=True)
