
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
// STUDENT HISTORY STORAGE
// ======================================

function readHistory() {
    try {
        const data = JSON.parse(
            localStorage.getItem("a2key_history") || "[]"
        );

        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveHistory(history) {
    localStorage.setItem(
        "a2key_history",
        JSON.stringify(history.slice(0, 50))
    );
}

// ======================================
// COPY → OPEN CHATGPT
// ======================================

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

    const prompt = `
ROLE:
You are an experienced Cambridge A2 Key (KET) Writing examiner and English teacher.

TASK:
Assess the student's email carefully according to A2 Key level expectations.

==============================
PART 1. ORIGINAL TASK
==============================

Topic: ${currentTask.topic || "A2 Key Email"}

Sender: ${currentTask.sender}

Original email:
${currentTask.message}

${(currentTask.questions || []).length
? `Additional questions:
${currentTask.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`
: `There are no separate questions.
Identify all the content points that the student needs to address from the original email.`}

==============================
PART 2. STUDENT'S ANSWER
==============================

${text}

Word count: ${n} words.

==============================
PART 3. ASSESSMENT
==============================

Give a practice score out of 10 using this rubric:

1. Content and task achievement: /4
- Did the student answer all the required content points?
- Is the information relevant and complete?

2. Organisation: /2
- Is the email well organised?
- Are greeting, opening, main ideas and closing appropriate?
- Are linking words used effectively?

3. Grammar and vocabulary: /3
- Are grammar structures correct?
- Is vocabulary appropriate for A2 level?
- Are there any repeated or unnatural expressions?

4. Spelling and punctuation: /1
- Check spelling, capital letters and punctuation.

Calculate the total score out of 10.

Be fair and do not give full marks if important content points are missing.

==============================
PART 4. FEEDBACK
==============================

Provide the following sections:

A. OVERALL RESULT
- Total score /10.
- Estimated level: A2, A2+ or below A2.
- A short overall comment in Vietnamese.

B. CONTENT CHECKLIST
- Identify every content point required by the original task.
- Mark each point as Completed, Partly completed or Missing.
- Explain briefly in Vietnamese.

C. ERROR CORRECTION
Create a table with:
- Student's original sentence or phrase.
- Corrected version.
- Explanation in Vietnamese.

Only identify genuine errors or unnatural expressions.
Do not change correct sentences unnecessarily.

D. IMPROVED VERSION
- Rewrite the student's email.
- Keep the student's original ideas.
- Use natural A2-level English.
- Do not add unnecessary advanced vocabulary.
- Meet the task requirements.
- Keep the email within an appropriate A2 Key length.

E. USEFUL EXPRESSIONS
Give 5 useful expressions related to this topic, with Vietnamese meanings.

==============================
IMPORTANT INSTRUCTIONS
==============================

- Give feedback in Vietnamese.
- Be encouraging but academically accurate.
- Do not invent content requirements.
- Assess the student's actual answer, not an imaginary ideal answer.
- The score is a practice estimate, NOT an official Cambridge result.
`;

    const btn = $("submitBtn");
    btn.disabled = true;
    btn.textContent = "Opening ChatGPT…";

    window.open("https://chatgpt.com/", "_blank");

    try {
        await navigator.clipboard.writeText(prompt);

        const record = {
            id: Date.now(),
            date: new Date().toISOString(),
            topic: currentTask.topic || "A2 Key email",
            task: currentTask,
            answer: text,
            wordCount: n,
            feedback: ""
        };

        const history = readHistory();
        history.unshift(record);
        saveHistory(history);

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
// SAVE / EDIT / DELETE FEEDBACK
// ======================================

function saveFeedback(recordId) {
    const input = document.querySelector(
        `[data-feedback-input="${recordId}"]`
    );

    if (!input) return;

    const feedback = input.value.trim();

    if (!feedback) {
        showToast("Please paste your ChatGPT feedback first.");
        input.focus();
        return;
    }

    const history = readHistory();
    const record = history.find(
        r => String(r.id) === String(recordId)
    );

    if (!record) {
        showToast("Writing attempt not found.");
        return;
    }

    record.feedback = feedback;
    record.feedbackUpdatedAt = new Date().toISOString();

    saveHistory(history);
    renderProgress();

    showToast("Your feedback has been saved!");
}

function deleteFeedback(recordId) {
    const history = readHistory();
    const record = history.find(
        r => String(r.id) === String(recordId)
    );

    if (!record || !record.feedback) return;

    if (!confirm("Delete the saved feedback for this writing attempt?")) {
        return;
    }

    record.feedback = "";
    record.feedbackUpdatedAt = null;

    saveHistory(history);
    renderProgress();

    showToast("Feedback deleted.");
}

// ======================================
// DISPLAY SAVED FEEDBACK
// ======================================

function renderFeedbackList(history) {
    const container = $("feedbackList");
    if (!container) return;

    const saved = history.filter(
        r => r.feedback && r.feedback.trim()
    );

    if (!saved.length) {
        container.innerHTML = `
            <p class="empty-state">
                No saved feedback yet. Go to Previous attempts,
                paste your ChatGPT feedback and save it here.
            </p>`;
        return;
    }

    container.innerHTML = saved.map(r => `
        <div class="history-item feedback-item">
            <div>
                <b>${escapeHTML(r.topic || "A2 Key email")}</b>
                <small>
                    ${new Date(r.date).toLocaleString()}
                    · ${r.wordCount} words
                </small>
                <p><b>Your original writing:</b></p>
                <div style="white-space:pre-wrap">${escapeHTML(r.answer)}</div>
                <p><b>ChatGPT feedback:</b></p>
                <div style="white-space:pre-wrap">${escapeHTML(r.feedback)}</div>
                <small>
                    Saved: ${r.feedbackUpdatedAt
                        ? new Date(r.feedbackUpdatedAt).toLocaleString()
                        : "Date unavailable"}
                </small>

                <details class="feedback-edit">
                    <summary>Edit feedback</summary>
                    <textarea
                        data-feedback-input="${r.id}"
                        rows="8"
                    >${escapeHTML(r.feedback)}</textarea>
                    <div class="history-actions">
                        <button data-save-feedback="${r.id}">Save changes</button>
                        <button data-delete-feedback="${r.id}">Delete feedback</button>
                    </div>
                </details>
            </div>
        </div>
    `).join("");
}

// ======================================
// STUDENT HISTORY / PROGRESS
// ======================================

function renderProgress() {
    const history = readHistory();

    $("attemptCount").textContent = history.length;

    const savedCount = history.filter(
        r => r.feedback && r.feedback.trim()
    ).length;

    if ($("savedFeedbackCount")) {
        $("savedFeedbackCount").textContent = savedCount;
    }

    if ($("averageScore")) $("averageScore").textContent = "—";
    if ($("bestScore")) $("bestScore").textContent = "—";

    if ($("scoreChart")) {
        $("scoreChart").innerHTML = `
            <p class="empty-state">
                Your writing attempts are saved below.
                ChatGPT feedback can be stored in My AI Feedback.
            </p>`;
    }

    $("historyList").innerHTML = history.length
        ? history.map(r => `
            <div class="history-item">
                <div>
                    <b>${escapeHTML(r.topic || "A2 Key email")}</b>
                    <small>
                        ${new Date(r.date).toLocaleString()}
                        · ${r.wordCount} words
                    </small>
                    <div class="history-actions">
                        <button data-open="${r.id}">Review writing</button>
                    </div>

                    <details class="feedback-entry">
                        <summary>
                            ${r.feedback
                                ? "📝 Update ChatGPT feedback"
                                : "💬 Paste ChatGPT feedback"}
                        </summary>

                        <p>
                            Copy the feedback from ChatGPT and paste it
                            into the box below.
                        </p>

                        <textarea
                            data-feedback-input="${r.id}"
                            rows="7"
                            placeholder="Paste your complete ChatGPT feedback here..."
                        >${escapeHTML(r.feedback || "")}</textarea>

                        <div class="history-actions">
                            <button data-save-feedback="${r.id}">
                                ${r.feedback ? "Update feedback" : "Save feedback"}
                            </button>
                        </div>
                    </details>
                </div>
            </div>
        `).join("")
        : '<p class="empty-state">No saved writing yet. Your practice history will appear here.</p>';

    // Review original writing
    $("historyList").querySelectorAll("[data-open]").forEach(b => {
        b.addEventListener("click", () => {
            const r = readHistory().find(
                x => String(x.id) === b.dataset.open
            );

            if (!r) return;

            showPage("practice");
            renderTask(r.task);
            $("emailEditor").value = r.answer;
            updateCounter();
        });
    });

    // Save or update feedback
    document.querySelectorAll("[data-save-feedback]").forEach(b => {
        b.addEventListener("click", () => {
            saveFeedback(b.dataset.saveFeedback);
        });
    });

    // Delete saved feedback
    document.querySelectorAll("[data-delete-feedback]").forEach(b => {
        b.addEventListener("click", () => {
            deleteFeedback(b.dataset.deleteFeedback);
        });
    });

    renderFeedbackList(history);

    // Bind buttons inside My AI Feedback
    $("feedbackList")?.querySelectorAll("[data-save-feedback]").forEach(b => {
        b.addEventListener("click", () => {
            saveFeedback(b.dataset.saveFeedback);
        });
    });

    $("feedbackList")?.querySelectorAll("[data-delete-feedback]").forEach(b => {
        b.addEventListener("click", () => {
            deleteFeedback(b.dataset.deleteFeedback);
        });
    });
}

// ======================================
// CLEAR HISTORY
// ======================================

$("clearHistoryBtn").addEventListener("click", () => {
    if (!readHistory().length) return;

    if (confirm(
        "Delete all saved writing attempts AND their feedback from this device?"
    )) {
        localStorage.removeItem("a2key_history");
        renderProgress();
        showToast("Writing history and feedback cleared.");
    }
});

renderProgress();
