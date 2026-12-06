const API_BASE = (window.A2_API_BASE || "").replace(/\/$/, "");
const $ = (id) => document.getElementById(id);
const TOPICS = ["Friends and family","Birthday parties","School life","Hobbies and free time","Sports","Food and drinks","Shopping","Holidays and travelling","Weekend activities","Music and films","Places in town","Daily routines","Weather and seasons","Animals and pets","Festivals and celebrations","House and home","Invitations and plans","School trips","Favourite places","Future plans"];
let currentTask = null, lastReport = null;
const templates = [
 ["Opening after a greeting",[["Thanks for your email!","Cảm ơn bạn đã gửi email."],["It's great to hear from you.","Rất vui khi nhận được tin từ bạn."],["Thanks for inviting me.","Cảm ơn bạn đã mời mình."]]],
 ["Time expressions",[["I can come at 3 p.m.","Mình có thể đến lúc 3 giờ chiều."],["Let's meet on Saturday morning.","Chúng ta hãy gặp nhau vào sáng thứ Bảy."],["I'm free next weekend.","Cuối tuần tới mình rảnh."]]],
 ["Place expressions",[["We can meet at the school gate.","Chúng ta có thể gặp ở cổng trường."],["The café is next to the library.","Quán cà phê ở cạnh thư viện."],["Let's go to the park near my house.","Hãy đến công viên gần nhà mình."]]],
 ["Suggesting activities",[["How about playing some games?","Chơi vài trò chơi thì sao?"],["Why don't we watch a film?","Sao chúng ta không xem phim nhỉ?"],["We can ride our bikes together.","Chúng ta có thể cùng đạp xe."]]],
 ["Giving reasons",[["I like it because it's fun.","Mình thích nó vì nó vui."],["It's a good place because it's quiet.","Đó là nơi tốt vì nó yên tĩnh."],["I want to go because I love animals.","Mình muốn đi vì mình yêu động vật."]]],
 ["Expressing preferences",[["I'd like to have some pizza.","Mình muốn ăn một chút pizza."],["My favourite activity is swimming.","Hoạt động yêu thích của mình là bơi."],["I prefer the blue one.","Mình thích cái màu xanh hơn."]]],
 ["Accepting invitations",[["I'd love to come!","Mình rất muốn đến!"],["That sounds great.","Nghe tuyệt đấy."],["Yes, thank you for inviting me.","Có, cảm ơn bạn đã mời mình."]]],
 ["Closing sentences",[["See you soon!","Hẹn gặp bạn sớm nhé!"],["Write back soon.","Sớm viết thư lại nhé."],["I'm looking forward to it.","Mình rất mong chờ điều đó."]]]
];
function wordCount(s){return (s.trim().match(/\b[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*\b/gu)||[]).length}
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showToast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
function showPage(id){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active-page",p.id===id));document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===id));if(id==="progress")renderProgress();window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));

async function api(path,body){
 const res=await fetch(`${API_BASE}/api/${path}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 const data=await res.json().catch(()=>({error:"The server returned an invalid response."}));
 if(!res.ok)throw new Error(data.error||`Request failed (${res.status})`);
 return data;
}
function renderTask(task){
 currentTask=task;
 $("senderName").textContent=task.sender;
 $("toName").textContent=task.sender;
 $("incomingMessage").textContent=task.message;
 $("questionList").innerHTML=task.questions.map(q=>`<li>${escapeHTML(q)}</li>`).join("");
 $("taskInstruction").textContent=`Write an email to ${task.sender} and answer the questions.`;
 $("emailEditor").value="";
 $("report").classList.add("hidden");$("errorBox").classList.add("hidden");
 updateCounter();
 $("hintsPanel").classList.add("hidden");$("hintsBtn").textContent="💡 Show Writing Hints";
}
async function generateTask(mode="new"){
 const btn=$("generateBtn");btn.disabled=true;btn.textContent="Creating your task…";
 $("errorBox").classList.add("hidden");
 try{
  const data=await api("generate-task",{topics:TOPICS,mode,avoidSender:currentTask?.sender||""});
  if(!data.task||!data.task.sender||!Array.isArray(data.task.questions)||data.task.questions.length!==3)throw new Error("The generated task was incomplete. Please try again.");
  renderTask(data.task);showToast("A new A2 Key task is ready!");
 }catch(e){$("errorBox").textContent=`Could not generate a task: ${e.message}. Check that the AI backend is running and configured.`;$("errorBox").classList.remove("hidden");}
 finally{btn.disabled=false;btn.textContent="✨ Generate New Task";}
}
$("generateBtn").addEventListener("click",()=>generateTask("new"));
$("anotherTopicBtn").addEventListener("click",()=>generateTask("different-topic"));
$("randomTaskBtn").addEventListener("click",()=>generateTask("random"));

function updateCounter(){const text=$("emailEditor").value;const n=wordCount(text);$("wordCount").textContent=`${n} words`;$("wordCount").classList.toggle("ok",n>=25);$("wordCount").classList.toggle("low",n<25);$("charCount").textContent=`${text.length} characters`}
$("emailEditor").addEventListener("input",updateCounter);
$("clearBtn").addEventListener("click",()=>{if($("emailEditor").value&&!confirm("Clear your email draft?"))return;$("emailEditor").value="";updateCounter();$("report").classList.add("hidden")});

$("hintsBtn").addEventListener("click",()=>{
 const panel=$("hintsPanel"),opening=panel.classList.contains("hidden");
 if(opening){const qs=currentTask?.questions||[];$("hintsContent").innerHTML=`<div class="hint-group"><b>Start your email</b><ul><li>Hi ${escapeHTML(currentTask?.sender||"there")},</li><li>Thanks for your email!</li><li>It's great to hear from you.</li></ul></div><div class="hint-group"><b>Plan your three answers</b><ul>${qs.map((q,i)=>`<li>Point ${i+1}: ${escapeHTML(q)} — write one clear sentence.</li>`).join("")}</ul></div><div class="hint-group"><b>Useful linking words</b><ul><li>and · but · because · so · also</li><li>First · Then · After that</li></ul></div><div class="hint-group"><b>Remember</b><ul><li>Answer all three questions.</li><li>Use a friendly closing.</li><li>Check capital letters and full stops.</li></ul></div>`;}
 panel.classList.toggle("hidden");$("hintsBtn").textContent=opening?"Hide Writing Hints":"💡 Show Writing Hints";
});

function renderTemplates(){
 $("templateGrid").innerHTML=templates.map(([title,items])=>`<article class="template-card glass"><h3>${escapeHTML(title)}</h3>${items.map(([en,vi])=>`<div class="template-item"><b>${escapeHTML(en)}</b><p>${escapeHTML(vi)}</p></div>`).join("")}</article>`).join("");
}
renderTemplates();

$("submitBtn").addEventListener("click",submitWriting);
async function submitWriting(){
 const text=$("emailEditor").value.trim(),n=wordCount(text);
 $("errorBox").classList.add("hidden");
 if(!currentTask){showToast("Generate a task first.");return}
 if(!text){$("errorBox").textContent="Please write your email before submitting.";$("errorBox").classList.remove("hidden");return}
 if(n<25){$("errorBox").textContent=`Your email has ${n} words. Please write at least 25 words before submitting.`;$("errorBox").classList.remove("hidden");return}
 $("submitBtn").disabled=true;$("loadingBox").classList.remove("hidden");$("report").classList.add("hidden");
 try{
  const data=await api("assess",{task:currentTask,answer:text});
  if(!data.assessment||typeof data.assessment.totalScore!=="number")throw new Error("The AI assessment was incomplete.");
  lastReport=data.assessment;
  const record={id:Date.now(),date:new Date().toISOString(),topic:currentTask.topic||"A2 Key email",task:currentTask,answer:text,wordCount:n,assessment:lastReport};
  const history=readHistory();history.unshift(record);localStorage.setItem("a2key_history",JSON.stringify(history.slice(0,50)));
  renderReport(record);showToast("Your feedback is ready!");
 }catch(e){$("errorBox").textContent=`Assessment failed: ${e.message}. Your draft is still here. Please try again.`;$("errorBox").classList.remove("hidden")}
 finally{$("loadingBox").classList.add("hidden");$("submitBtn").disabled=false}
}
function renderReport(record){
 const a=record.assessment,score=Math.max(0,Math.min(10,Number(a.totalScore)||0)),criteria=a.criteria||{};
 const names=[["Content and task achievement","content",4],["Organisation","organisation",2],["Grammar and vocabulary","language",3],["Spelling and punctuation","accuracy",1]];
 const content=(a.contentPoints||[]).slice(0,3);
 $("report").innerHTML=`
 <div class="report-card"><div class="score-head"><div class="score-circle" style="--score:${score*10}%"><b>${score.toFixed(1)}</b></div><div><span class="level-tag">${escapeHTML(a.level||"Practice result")}</span><h3 style="margin:8px 0 4px">Your practice result / 10</h3><p>${escapeHTML(a.overallComment||"Review the feedback below to improve your next email.")}<br>${record.wordCount} words · ${content.filter(x=>x.answered).length}/3 content points answered</p></div></div></div>
 <div class="report-card"><h3>📊 Score breakdown</h3><div class="criteria-grid">${names.map(([label,key,max])=>{const c=criteria[key]||{};return `<div class="criterion"><b>${label}</b><strong>${Number(c.score??0)}/${max}</strong><p>${escapeHTML(c.feedback||"")}</p></div>`}).join("")}</div><p style="font-size:10px;color:#aaa;margin:12px 0 0">AI-generated practice estimate only. This is not an official Cambridge score.</p></div>
 <div class="report-card"><h3>☑️ Content checklist</h3>${content.map((p,i)=>`<div class="content-item ${p.answered?"ok":"missing"}"><b>${p.answered?"✓":"✗"} ${escapeHTML(p.question||currentTask.questions[i]||"Content point")}</b><p>${escapeHTML(p.feedback||"")}</p></div>`).join("")}</div>
 <div class="report-card"><h3>🛠 Grammar and vocabulary corrections</h3>${(a.corrections||[]).length?`<table class="feedback-table"><thead><tr><th>Your words</th><th>Correction</th><th>Giải thích</th></tr></thead><tbody>${a.corrections.map(c=>`<tr><td>${escapeHTML(c.original)}</td><td>${escapeHTML(c.correction)}</td><td>${escapeHTML(c.explanationVi)}</td></tr>`).join("")}</tbody></table>`:`<p class="empty-state">No clear errors were identified. Keep it up!</p>`}</div>
 <div class="report-card"><h3>✨ Improved version</h3><p style="font-size:11px;color:#8f899e">This version keeps your original ideas and uses natural A2-level English.</p><div class="improved-text">${escapeHTML(a.improvedVersion||"")}</div></div>
 <div class="report-card"><h3>💬 Useful expressions for this topic</h3><div class="phrase-chips">${(a.usefulExpressions||[]).map(x=>`<span class="phrase-chip">${escapeHTML(x)}</span>`).join("")}</div></div>`;
 $("report").classList.remove("hidden");$("report").scrollIntoView({behavior:"smooth",block:"start"});
}
function readHistory(){try{return JSON.parse(localStorage.getItem("a2key_history")||"[]")}catch{return []}}
function renderProgress(){
 const h=readHistory(),scores=h.map(x=>Number(x.assessment?.totalScore)||0);
 $("attemptCount").textContent=h.length;$("averageScore").textContent=scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1)+"/10":"—";$("bestScore").textContent=scores.length?Math.max(...scores).toFixed(1)+"/10":"—";
 $("scoreChart").innerHTML=h.length?h.slice(0,12).reverse().map((r,i)=>{const s=Math.max(0,Math.min(10,Number(r.assessment?.totalScore)||0));return `<div class="bar-wrap" title="${s}/10"><small>${s.toFixed(1)}</small><div class="bar" style="height:${Math.max(3,s*10)}%"></div><small>${i+1}</small></div>`}).join(""):'<p class="empty-state">Complete your first writing task to see your progress here.</p>';
 $("historyList").innerHTML=h.length?h.map(r=>`<div class="history-item"><div><b>${escapeHTML(r.topic||"A2 Key email")}</b><small>${new Date(r.date).toLocaleString()} · ${r.wordCount} words</small></div><div class="history-actions"><span class="history-score">${Number(r.assessment?.totalScore||0).toFixed(1)}/10</span><button data-open="${r.id}">Review</button></div></div>`).join(""):'<p class="empty-state">No submissions yet. Your completed tasks will appear here.</p>';
 $("historyList").querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>{const r=readHistory().find(x=>String(x.id)===b.dataset.open);if(!r)return;showPage("practice");renderTask(r.task);$("emailEditor").value=r.answer;updateCounter();renderReport(r)}));
}
$("clearHistoryBtn").addEventListener("click",()=>{if(!readHistory().length)return;if(confirm("Delete all saved writing history from this device?")){localStorage.removeItem("a2key_history");renderProgress();showToast("History cleared.")}});
renderProgress();
renderTask({sender:"Alex",topic:"Birthday parties",message:"Hi! I'm having a birthday party next Saturday. Would you like to come? It will be at my house and some of our friends will be there.",questions:["What time can you arrive?","What food would you like to eat?","What activities shall we do?"]});
