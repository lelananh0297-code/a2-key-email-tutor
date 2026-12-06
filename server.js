require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.split(",") : true }));
app.use(express.json({ limit: "30kb" }));
app.use("/api/", rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const API_URL = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1/chat/completions";

async function askAI(system, user, max_tokens = 1800) {
  if (!API_KEY) throw new Error("The server administrator has not configured OPENAI_API_KEY.");
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Authorization": `Bearer ${API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL, temperature: 0.7, max_tokens,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, { role: "user", content: user }]
    })
  });
  const raw = await response.text();
  if (!response.ok) {
    let detail = raw;
    try { detail = JSON.parse(raw).error?.message || raw; } catch {}
    throw new Error(`AI provider error (${response.status}): ${detail.slice(0, 350)}`);
  }
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error("Invalid response from AI provider."); }
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("The AI provider returned no assessment content.");
  try { return JSON.parse(content); } catch { throw new Error("The AI response was not valid JSON. Please try again."); }
}

app.post("/api/generate-task", async (req, res) => {
  try {
    const topics = Array.isArray(req.body.topics) ? req.body.topics.slice(0, 30) : [];
    const mode = ["new", "different-topic", "random"].includes(req.body.mode) ? req.body.mode : "new";
    if (!topics.length) return res.status(400).json({ error: "Topic list is required." });
    const system = `You are an expert Cambridge A2 Key (KET) exam task writer. Create ONE original Part 6 email task. Output JSON only with keys: task. task must have sender (first name only), topic (one topic from list), message (friendly incoming email/message of 30-60 words), questions (array of exactly 3 clear content-point questions). The incoming message should sound like a real teenager writing to a friend. The three questions must be answerable naturally in a short reply, use familiar A2 vocabulary and vary answer types. Avoid complex or adult topics. Do not include the instruction or word count in message. Do not create a sample answer.`;
    const user = `Topic bank: ${topics.join(", ")}. Generation mode: ${mode}. Avoid reusing sender name: ${String(req.body.avoidSender || "").slice(0, 30)}. Make the scenario and questions fresh.`;
    const result = await askAI(system, user, 700);
    const t = result.task;
    if (!t || typeof t.sender !== "string" || typeof t.message !== "string" || !Array.isArray(t.questions) || t.questions.length !== 3) throw new Error("AI returned an invalid task structure.");
    t.sender = t.sender.trim().slice(0, 35);
    t.message = t.message.trim().slice(0, 700);
    t.questions = t.questions.map(q => String(q).trim().slice(0, 150));
    t.topic = String(t.topic || "A2 Key email").slice(0, 80);
    res.json({ task: t });
  } catch (e) { console.error(e.message); res.status(502).json({ error: e.message }); }
});

app.post("/api/assess", async (req, res) => {
  try {
    const { task, answer } = req.body || {};
    if (!task || typeof answer !== "string" || !answer.trim()) return res.status(400).json({ error: "A task and non-empty answer are required." });
    if (!Array.isArray(task.questions) || task.questions.length !== 3) return res.status(400).json({ error: "Task must contain exactly three content points." });
    if (answer.length > 6000) return res.status(400).json({ error: "The answer is too long. Please keep it under 6,000 characters." });
    const system = `You are a careful Cambridge A2 Key (KET) Writing Part 6 practice examiner and supportive Vietnamese-speaking English teacher. Assess ONLY the student's submitted email against the task. Be fair to A2 learners: simple correct language is good; do not demand advanced vocabulary. Never invent errors. A missing content point must reduce content score clearly. The minimum is 25 words. Count the words yourself and consider short/incomplete responses. Score exactly: content 0-4, organisation 0-2, language (grammar and vocabulary) 0-3, accuracy (spelling and punctuation) 0-1. totalScore must equal the sum, number 0-10, may be decimal to one place. Level must be one of: Needs improvement, Developing, Good, Very good. Check all 3 content points separately; answered=true only if the student gives a relevant answer, not merely repeats the question. Corrections must quote genuine errors from the student's answer exactly; if no genuine errors, return empty array. Explain corrections in Vietnamese suitable for A2 students. Improved version must preserve the student's ideas, correct genuine errors, answer all 3 points where possible, use natural A2 English, greeting and closing, and aim for 30-45 words (do not invent personal facts; if a point is missing, add a simple plausible answer only if needed and flag it in overall comment). Useful expressions: 3-5 topic-specific A2 phrases. Return valid JSON only with this schema:
{"assessment":{"totalScore":0,"level":"Developing","wordCount":0,"answeredCount":0,"overallComment":"...","criteria":{"content":{"score":0,"feedback":"..."},"organisation":{"score":0,"feedback":"..."},"language":{"score":0,"feedback":"..."},"accuracy":{"score":0,"feedback":"..."}},"contentPoints":[{"question":"...","answered":true,"feedback":"..."}],"corrections":[{"original":"exact text","correction":"corrected text","explanationVi":"..."}],"improvedVersion":"...","usefulExpressions":["..."]}}
Do not include markdown fences.`;
    const user = `TASK TOPIC: ${String(task.topic || "A2 Key").slice(0, 100)}
SENDER: ${String(task.sender || "").slice(0, 40)}
INCOMING MESSAGE: ${String(task.message || "").slice(0, 1000)}
THREE CONTENT POINTS:
1. ${String(task.questions[0]).slice(0, 200)}
2. ${String(task.questions[1]).slice(0, 200)}
3. ${String(task.questions[2]).slice(0, 200)}
STUDENT EMAIL:
${answer.trim()}`;
    const result = await askAI(system, user, 1800);
    const a = result.assessment;
    if (!a || typeof a.totalScore !== "number" || !a.criteria || !Array.isArray(a.contentPoints)) throw new Error("AI returned an incomplete assessment.");
    a.totalScore = Math.max(0, Math.min(10, Math.round(a.totalScore * 10) / 10));
    a.contentPoints = task.questions.map((q, i) => {
      const p = a.contentPoints[i] || {};
      return { question: q, answered: Boolean(p.answered), feedback: String(p.feedback || "No clear answer identified.") };
    });
    a.corrections = Array.isArray(a.corrections) ? a.corrections.slice(0, 20) : [];
    a.usefulExpressions = Array.isArray(a.usefulExpressions) ? a.usefulExpressions.slice(0, 5) : [];
    res.json({ assessment: a });
  } catch (e) { console.error(e.message); res.status(502).json({ error: e.message }); }
});

app.get("/api/health", (_req, res) => res.json({ ok: true, configured: Boolean(API_KEY) }));
app.listen(PORT, () => console.log(`A2 Key Email Tutor API running on port ${PORT}`));
