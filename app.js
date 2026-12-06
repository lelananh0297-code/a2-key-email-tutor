
const $ = (id) => document.getElementById(id);

const supabaseClient = window.supabase.createClient(
    window.SUPABASE_URL,
    window.SUPABASE_ANON_KEY
);

let currentTask = null;

const templates = [
    ["Opening after a greeting", [
        ["Thanks for your email!", "Cảm ơn bạn đã gửi email."],
        ["It's great to hear from you.", "Rất vui khi nhận được tin từ bạn."],
        ["Thanks for inviting me.", "Cảm ơn bạn đã mời mình."]
    ]],
    ["Time expressions", [
        ["I can come at 3 p.m.", "Mình có thể đến lúc 3 giờ chiều."],
        ["Let's meet on Saturday morning.", "Chúng ta hãy gặp nhau vào sáng thứ Bảy."],
        ["I'm free next weekend.", "Cuối tuần tới mình rảnh."]
    ]],
    ["Place expressions", [
        ["We can meet at the school gate.", "Chúng ta có thể gặp ở cổng trường."],
        ["The café is next to the library.", "Quán cà phê ở cạnh thư viện."],
        ["Let's go to the park near my house.", "Hãy đến công viên gần nhà mình."]
    ]],
    ["Suggesting activities", [
        ["How about playing some games?", "Chơi vài trò chơi thì sao?"],
        ["Why don't we watch a film?", "Sao chúng ta không xem phim nhỉ?"],
        ["We can ride our bikes together.", "Chúng ta có thể cùng đạp xe."]
    ]],
    ["Giving reasons", [
        ["I like it because it's fun.", "Mình thích nó vì nó vui."],
        ["It's a good place because it's quiet.", "Đó là nơi tốt vì nó yên tĩnh."],
        ["I want to go because I love animals.", "Mình muốn đi vì mình yêu động vật."]
    ]],
    ["Expressing preferences", [
        ["I'd like to have some pizza.", "Mình muốn ăn một chút pizza."],
        ["My favourite activity is swimming.", "Hoạt động yêu thích của mình là bơi."],
        ["I prefer the blue one.", "Mình thích cái màu xanh hơn."]
    ]],
    ["Accepting invitations", [
        ["I'd love to come!", "Mình rất muốn đến!"],
        ["That sounds great.", "Nghe tuyệt đấy."],
        ["Yes, thank you for inviting me.", "Có, cảm ơn bạn đã mời mình."]
    ]],
    ["Closing sentences", [
        ["See you soon!", "Hẹn gặp bạn sớm nhé."],
        ["Write back soon.", "Sớm viết thư lại nhé."],
        ["I'm looking forward to it.", "Mình rất mong chờ điều đó."]
    ]]
];

function wordCount(s) {
    return (s.trim().match(/\b[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*\b/gu) || []).length;
}

function escapeHTML(s = "") {
    return String(s).replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    }[c]));
}

function showToast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2600);
}

function showPage(id) {
    document.querySelectorAll(".page").forEach(p =>
        p.classList.toggle("active-page", p.id === id)
    );

    document.querySelectorAll(".nav-link").forEach(b =>
        b.classList.toggle("active", b.dataset.page === id)
    );

    if (id === "progress") renderProgress();

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(b =>
    b.addEventListener("click", () => showPage(b.dataset.page))
);

document.querySelectorAll("[data-go]").forEach(b =>
    b.addEventListener("click", () => showPage(b.dataset.go))
);

// ======================================
// GET RANDOM TASK FROM SUPABASE
// ======================================

async function generateTask() {
    const btn = $("generateBtn");

    btn.disabled = true;
    btn.textContent = "Loading your task…";

    $("errorBox").classList.add("hidden");

    try {
        const { data, error } = await supabaseClient
            .from("email_tasks")
            .select("id, topic, sender, message, question_1, question_2, question_3")
            .eq("is_active", true);

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error("No active tasks yet. Please ask your teacher to publish a task.");
        }

        let available = data;

        // Avoid showing the same task twice in a row when possible.
        if (data.length > 1 && currentTask) {
            available = data.filter(t => t.id !== currentTask.id);
        }

        const task = available[Math.floor(Math.random() * available.length)];

        renderTask({
            id: task.id,
            topic: task.topic,
            sender: task.sender,
            message: task.message,
            questions: [
                task.question_1,
                task.question_2,
                task.question_3
            ].filter(q => q && q.trim())
        });

        showToast("A new A2 Key task is ready!");
    } catch (e) {
        $("errorBox").textContent =
            "Could not load a task: " + e.message;
        $("errorBox").classList.remove("hidden");
    } finally {
        btn.disabled = false;
        btn.textContent = "✨ Generate New Task";
    }
}

$("generateBtn").addEventListener("click", generateTask);
$("anotherTopicBtn").addEventListener("click", generateTask);
$("randomTaskBtn").addEventListener("click", generateTask);

// ======================================
// DISPLAY TASK
// ======================================

function renderTask(task) {
    currentTask = task;

    $("senderName").textContent = task.sender;
    $("toName").textContent = task.sender;
    $("incomingMessage").textContent = task.message;

    const questions = task.questions || [];

    $("questionList").innerHTML = questions
        .map(q => `<li>${escapeHTML(q)}</li>`)
        .join("");

    $("questionList").style.display =
        questions.length ? "" : "none";

    $("taskInstruction").textContent = questions.length
        ? `Write an email to ${task.sender} and answer the questions.`
        : `Read ${task.sender}'s message carefully and write a suitable reply. Include all the important information.`;

    $("emailEditor").value = "";

    $("report").classList.add("hidden");
    $("errorBox").classList.add("hidden");
    $("hintsPanel").classList.add("hidden");
    $("hintsBtn").textContent = "💡 Show Writing Hints";

    updateCounter();
}

// ======================================
// WORD COUNTER
// ======================================

function updateCounter() {
    const text = $("emailEditor").value;
    const n = wordCount(text);

    $("wordCount").textContent = `${n} words`;
    $("wordCount").classList.toggle("ok", n >= 25);
    $("wordCount").classList.toggle("low", n < 25);

    $("charCount").textContent = `${text.length} characters`;
}

$("emailEditor").addEventListener("input", updateCounter);

$("clearBtn").addEventListener("click", () => {
    if ($("emailEditor").value &&
        !confirm("Clear your email draft?")) return;

    $("emailEditor").value = "";
    updateCounter();
    $("report").classList.add("hidden");
});

// ======================================
// WRITING HINTS
// ======================================

$("hintsBtn").addEventListener("click", () => {
    const panel = $("hintsPanel");
    const opening = panel.classList.contains("hidden");

    if (opening) {
        const qs = currentTask?.questions || [];

        const answerPlan = qs.length
            ? `<div class="hint-group">
                <b>Plan your answers</b>
                <ul>${qs.map((q, i) =>
                    `<li>Point ${i + 1}: ${escapeHTML(q)}</li>`
                ).join("")}</ul>
               </div>`
            : `<div class="hint-group">
                <b>Understand the message</b>
                <ul>
                    <li>Read the sender's message carefully.</li>
                    <li>Find out what information the sender wants.</li>
                    <li>Include all relevant details in your reply.</li>
                </ul>
               </div>`;

        $("hintsContent").innerHTML = `
            <div class="hint-group">
                <b>Start your email</b>
                <ul>
                    <li>Hi ${escapeHTML(currentTask?.sender || "there")},</li>
                    <li>Thanks for your email!</li>
                    <li>It's great to hear from you.</li>
                </ul>
            </div>
            ${answerPlan}
            <div class="hint-group">
                <b>Useful linking words</b>
                <ul>
                    <li>and · but · because · so · also</li>
                    <li>First · Then · After that</li>
                </ul>
            </div>
            <div class="hint-group">
                <b>Remember</b>
                <ul>
                    <li>Include all the important information.</li>
                    <li>Use a friendly closing.</li>
                    <li>Check capital letters and full stops.</li>
                </ul>
            </div>`;
    }

    panel.classList.toggle("hidden");

    $("hintsBtn").textContent = opening
        ? "Hide Writing Hints"
        : "💡 Show Writing Hints";
});

// ======================================
// EMAIL TEMPLATES
// ======================================

function renderTemplates() {
    $("templateGrid").innerHTML = templates.map(([title, items]) =>
        `<article class="template-card glass">
            <h3>${escapeHTML(title)}</h3>
            ${items.map(([en, vi]) =>
                `<div class="template-item">
                    <b>${escapeHTML(en)}</b>
                    <p>${escapeHTML(vi)}</p>
                </div>`
            ).join("")}
        </article>`
    ).join("");
}

renderTemplates();

// ======================================
// COPY → OPEN CHATGPT
// ======================================

function readHistory() {
    try {
        return JSON.parse(localStorage.getItem("a2key_history") || "[]");
    } catch {
        return [];
    }
}

async function submitWriting() {
    const text = $("emailEditor").value.trim();
    const n = wordCount(text);

    $("errorBox").classList.add("hidden");

    if (!currentTask) {
        showToast("Generate a task first.");
        return;
    }

    if (!text) {
        $("errorBox").textContent = "Please write your email first.";
        $("errorBox").classList.remove("hidden");
        return;
    }

    if (n < 25) {
        $("errorBox").textContent =
            `Your email has ${n} words. Please write at least 25 words.`;
        $("errorBox").classList.remove("hidden");
        return;
    }

    const questions = currentTask.questions || [];

    const prompt = `
You are an experienced A2 Key (Cambridge English) writing teacher.

Please assess the student's email using A2 Key writing criteria.

TASK TOPIC: ${currentTask.topic || "A2 Key Email"}

SENDER: ${currentTask.sender}

ORIGINAL MESSAGE:
${currentTask.message}

${questions.length
    ? "EXPLICIT QUESTIONS:\n" + questions.map((q, i) => `${i + 1}. ${q}`).join("\n")
    : "There are no separate questions. Identify the content points from the original message yourself."}

STUDENT'S EMAIL:
${text}

Please provide:
1. An estimated practice score using these categories:
   - Content / Task achievement: 4 points
   - Organisation: 2 points
   - Grammar and vocabulary: 3 points
   - Spelling and punctuation: 1 point
2. Explain which content points the student has included or missed.
3. Correct grammar, vocabulary and spelling mistakes.
4. Explain the corrections in Vietnamese.
5. Write an improved version that keeps the student's original ideas and uses natural A2-level English.
6. Give useful expressions related to this topic.

Please be encouraging and explain mistakes clearly.
This is a practice estimate, not an official Cambridge score.
`;

    const btn = $("submitBtn");
    btn.disabled = true;
    btn.textContent = "Opening ChatGPT…";

    // Open the page directly from the click action.
    window.open("https://chatgpt.com/", "_blank");

    try {
        await navigator.clipboard.writeText(prompt);

        const record = {
            id: Date.now(),
            date: new Date().toISOString(),
            topic: currentTask.topic || "A2 Key email",
            task: currentTask,
            answer: text,
            wordCount: n
        };

        const history = readHistory();
        history.unshift(record);

        localStorage.setItem(
            "a2key_history",
            JSON.stringify(history.slice(0, 50))
        );

        showToast("Prompt copied! Paste it into ChatGPT.");
        renderProgress();
    } catch (e) {
        $("errorBox").textContent =
            "Could not copy automatically. Please check clipboard permission and try again.";
        $("errorBox").classList.remove("hidden");
    } finally {
        btn.disabled = false;
        btn.textContent = "📋 Copy → Open ChatGPT";
    }
}

$("submitBtn").textContent = "📋 Copy → Open ChatGPT";
$("submitBtn").addEventListener("click", submitWriting);

// ======================================
// STUDENT HISTORY / PROGRESS
// ======================================

function renderProgress() {
    const h = readHistory();

    $("attemptCount").textContent = h.length;

    if ($("averageScore")) $("averageScore").textContent = "—";
    if ($("bestScore")) $("bestScore").textContent = "—";

    if ($("scoreChart")) {
        $("scoreChart").innerHTML =
            '<p class="empty-state">AI scores are not stored on this website. Copy your writing to ChatGPT to receive feedback.</p>';
    }

    $("historyList").innerHTML = h.length
        ? h.map(r => `
            <div class="history-item">
                <div>
                    <b>${escapeHTML(r.topic || "A2 Key email")}</b>
                    <small>${new Date(r.date).toLocaleString()} · ${r.wordCount} words</small>
                </div>
                <div class="history-actions">
                    <button data-open="${r.id}">Review</button>
                </div>
            </div>
        `).join("")
        : '<p class="empty-state">No saved writing yet. Your practice history will appear here.</p>';

    $("historyList").querySelectorAll("[data-open]").forEach(b => {
        b.addEventListener("click", () => {
            const r = readHistory().find(x => String(x.id) === b.dataset.open);
            if (!r) return;

            showPage("practice");
            renderTask(r.task);
            $("emailEditor").value = r.answer;
            updateCounter();
        });
    });
}

$("clearHistoryBtn").addEventListener("click", () => {
    if (!readHistory().length) return;

    if (confirm("Delete all saved writing history from this device?")) {
        localStorage.removeItem("a2key_history");
        renderProgress();
        showToast("History cleared.");
    }
});

renderProgress();
