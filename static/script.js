
function getTaskStatus(task) {

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    const todayDate = `${year}-${month}-${day}`;

    if (task.completed === 1) {
        return "Completed";
    }

    if (task.date < todayDate) {
        return "Overdue";
    }

    if (task.date === todayDate) {
        return "Due Today";
    }

    return "Upcoming";
}


async function loadTasks() {

    const response = await fetch('/api/tasks');
    const tasks = await response.json();

    const taskList = document.getElementById("taskList");
    taskList.innerHTML = "";

    let completed = 0;

    tasks.forEach(task => {

        if (task.completed === 1) {
            completed++;
        }

        const li = document.createElement("li");

        const text = document.createElement("span");

        text.textContent =
            `${task.subject} - ${task.topic} - ${task.date} - Priority: ${task.priority}`;

        const status = document.createElement("span");

        status.textContent = " | " + getTaskStatus(task);
        status.style.marginLeft = "10px";
        status.style.fontWeight = "bold";

        if (getTaskStatus(task) === "Overdue") {
            status.style.color = "red";
        }
        else if (getTaskStatus(task) === "Due Today") {
            status.style.color = "orange";
        }
        else if (getTaskStatus(task) === "Upcoming") {
            status.style.color = "green";
        }
        else {
            status.style.color = "blue";
        }

        if (task.completed === 1) {
            text.style.textDecoration = "line-through";
        }

        const completeButton = document.createElement("button");

        completeButton.textContent =
            task.completed === 1 ? "Undo" : "Complete";

        completeButton.onclick = () => completeTask(task.id);

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteTask(task.id);

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";
        editButton.onclick = () => editTask(task);

        li.append(text, status, editButton, completeButton, deleteButton);

        taskList.appendChild(li);
    });


    // Dashboard counters

    document.getElementById("totalTasks").textContent = tasks.length;

    document.getElementById("completedTasks").textContent = completed;

    document.getElementById("pendingTasks").textContent =
        tasks.length - completed;


    // Study Progress Bar

    let progress = tasks.length === 0
        ? 0
        : Math.round((completed / tasks.length) * 100);

    document.getElementById("progressFill").style.width =
        progress + "%";

    document.getElementById("progressText").textContent =
        progress + "% Completed";


    // Motivational Messages

    let message = "";

    if (progress === 100) {
        message = "Excellent! All tasks completed!";
    }
    else if (progress >= 75) {
        message = "Almost there! Don't give up!";
    }
    else if (progress >= 50) {
        message = "Great job! You are halfway there!";
    }
    else if (progress >= 25) {
        message = "Good start! Keep going!";
    }
    else {
        message = "Let's start studying. You can do it!";
    }

    document.getElementById("motivationMessage").textContent = message;


    // Weekly Study Summary

    const today = new Date();

    const startOfWeek = new Date(today);
    const day = today.getDay();

    startOfWeek.setDate(
        today.getDate() - (day === 0 ? 6 : day - 1)
    );

    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);

    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const weeklyTasks = tasks.filter(task => {

        const taskDate = new Date(task.date + "T00:00:00");

        return taskDate >= startOfWeek &&
               taskDate <= endOfWeek;
    });

    const weeklyCompleted = weeklyTasks.filter(
        task => task.completed === 1
    ).length;

    document.getElementById("weeklyTotal").textContent =
        weeklyTasks.length;

    document.getElementById("weeklyCompleted").textContent =
        weeklyCompleted;

    document.getElementById("weeklyPending").textContent =
        weeklyTasks.length - weeklyCompleted;


    // Search Tasks

    searchTasks();
}


// Add Task

async function addTask() {

    const subject = document.getElementById("subject").value;
    const topic = document.getElementById("topic").value;
    const date = document.getElementById("date").value;
    const priority = document.getElementById("priority").value;

    if (!subject || !topic || !date) {
        alert("Please fill all details!");
        return;
    }

    const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({subject, topic, date, priority})
    });

    if (response.ok) {

        alert("Task added successfully!");

        document.getElementById("subject").value = "";
        document.getElementById("topic").value = "";
        document.getElementById("date").value = "";
        document.getElementById("priority").value = "Medium";

        loadTasks();
    }
}


// Delete Task

async function deleteTask(id) {

    await fetch('/api/tasks/' + id, {
        method: 'DELETE'
    });

    loadTasks();
}


// Complete Task

async function completeTask(id) {

    await fetch('/api/tasks/' + id + '/complete', {
        method: 'POST'
    });

    loadTasks();
}


// Search Tasks

function searchTasks() {

    const searchInput = document.getElementById("searchInput");

    if (!searchInput) return;

    let searchValue = searchInput.value.toLowerCase();

    let tasks = document.querySelectorAll("#taskList li");

    tasks.forEach(task => {

        let taskText = task.innerText.toLowerCase();

        task.style.display =
            taskText.includes(searchValue) ? "" : "none";
    });
}


// Edit Task

async function editTask(task) {

    const subject = prompt("Enter subject:", task.subject);
    if (subject === null) return;

    const topic = prompt("Enter topic:", task.topic);
    if (topic === null) return;

    const date = prompt("Enter date (YYYY-MM-DD):", task.date);
    if (date === null) return;

    const priority = prompt(
        "Enter priority (High, Medium, Low):",
        task.priority
    );

    if (priority === null) return;

    if (!subject.trim() || !topic.trim() || !date.trim()) {
        alert("Please fill all details!");
        return;
    }

    if (!["High", "Medium", "Low"].includes(priority)) {
        alert("Enter High, Medium or Low priority!");
        return;
    }

    const response = await fetch('/api/tasks/' + task.id, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            subject: subject.trim(),
            topic: topic.trim(),
            date: date,
            priority: priority
        })
    });

    if (response.ok) {
        alert("Task updated successfully!");
        loadTasks();
    } else {
        alert("Unable to update task!");
    }
}


// Load Tasks

loadTasks();


// Load Timetable
async function loadTimetable() {

    const response = await fetch('/api/timetable');
    const timetable = await response.json();

    const list = document.getElementById("timetableList");
    list.innerHTML = "";

    timetable.forEach(item => {

        const li = document.createElement("li");

        const text = document.createElement("span");
        text.textContent = item.subject + " - " + item.study_time;

      // Edit Button
const editButton = document.createElement("button");

editButton.textContent = "Edit";

editButton.onclick = () => editTimetable(item);


// Delete Button
const deleteButton = document.createElement("button");

deleteButton.textContent = "Delete";

deleteButton.onclick = () => deleteTimetable(item.id);

li.append(text, editButton, deleteButton);
        list.appendChild(li);
    });
}


// Add Timetable
async function addTimetable() {

    const subject = document.getElementById("timeSubject").value;
    const time = document.getElementById("studyTime").value;

    if (!subject || !time) {
        alert("Please enter subject and study time!");
        return;
    }

    const response = await fetch('/api/timetable', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            subject: subject,
            study_time: time
        })
    });

    if (response.ok) {

        alert("Timetable added successfully!");

        document.getElementById("timeSubject").value = "";
        document.getElementById("studyTime").value = "";

        loadTimetable();
    }
}


// Delete Timetable
async function deleteTimetable(id) {

    const response = await fetch('/api/timetable/' + id, {
        method: 'DELETE'
    });

    if (response.ok) {
        loadTimetable();
    }
}


// Load saved timetable
loadTimetable();
// Edit Timetable
async function editTimetable(item) {

    const subject = prompt("Enter subject:", item.subject);

    if (subject === null) return;

    const time = prompt("Enter study time:", item.study_time);

    if (time === null) return;

    if (!subject.trim() || !time.trim()) {
        alert("Please fill all details!");
        return;
    }

    const response = await fetch('/api/timetable/' + item.id, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            subject: subject.trim(),
            study_time: time.trim()
        })
    });

    if (response.ok) {
        alert("Timetable updated successfully!");
        loadTimetable();
    } else {
        alert("Unable to update timetable!");
    }
}