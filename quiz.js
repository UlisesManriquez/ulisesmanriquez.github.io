"use strict";

// Each question has its control type, accepted answers, and feedback.
const questions = [
 {id:"q1",type:"text",prompt:"HTTP stands for ____.",answers:["hypertext transfer protocol","hyper text transfer protocol"],answer:"Hypertext Transfer Protocol",explanation:"HTTP defines the exchange of requests and responses between clients and servers."},
 {id:"q2",type:"text",prompt:"Which three-letter security protocol protects HTTPS connections?",answers:["tls","transport layer security"],answer:"TLS (Transport Layer Security)",explanation:"TLS protects data in transit using encryption, integrity checks, and authentication."},
 {id:"q3",type:"radio",prompt:"Which HTTP method requests a representation of a resource?",options:["GET","POST","DELETE","PATCH"],answers:["GET"],answer:"GET",explanation:"Browsers use GET to request resources such as pages and images."},
 {id:"q4",type:"radio",prompt:"What does status code 404 mean?",options:["The request succeeded","The resource was not found","The client was redirected","Authentication is required"],answers:["The resource was not found"],answer:"The resource was not found",explanation:"404 reports a missing resource. Successful requests commonly receive 200."},
 {id:"q5",type:"radio",prompt:"Which transport does HTTP/3 use?",options:["TCP alone","QUIC over UDP","FTP","SMTP"],answers:["QUIC over UDP"],answer:"QUIC over UDP",explanation:"HTTP/3 maps requests and responses onto QUIC streams."},
 {id:"q6",type:"checkbox",prompt:"Which protections does TLS provide? Select all that apply.",options:["Encryption of data in transit","Detection of tampering in transit","Authentication of the server","A guarantee that website content is truthful"],answers:["Encryption of data in transit","Detection of tampering in transit","Authentication of the server"],answer:"Encryption of data in transit; detection of tampering in transit; authentication of the server",explanation:"TLS protects the connection. HTTPS does not guarantee truthful website content."},
 {id:"q7",type:"radio",prompt:"What does multiplexing allow in HTTP/2?",options:["Only one resource per connection","Multiple streams sharing one connection","Removal of all headers","Replacement of TLS with plain text"],answers:["Multiple streams sharing one connection"],answer:"Multiple streams sharing one connection",explanation:"Separate streams let several exchanges proceed on the same connection."},
 {id:"q8",type:"radio",prompt:"Why can a lost TCP packet delay several HTTP/2 streams?",options:["HTTP/2 has no streams","TCP delivers its byte stream in order","HTTP/2 only uses UDP","Every response must be a 404"],answers:["TCP delivers its byte stream in order"],answer:"TCP delivers its byte stream in order",explanation:"HTTP/2 multiplexing does not eliminate TCP head-of-line blocking."},
 {id:"q9",type:"radio",prompt:"Which HTTP version made persistent connections the default?",options:["HTTP/0.9","HTTP/1.0","HTTP/1.1","HTTP/3 only"],answers:["HTTP/1.1"],answer:"HTTP/1.1",explanation:"HTTP/1.1 normally reuses a connection for multiple requests and responses."},
 {id:"q10",type:"radio",prompt:"Which statement about HTTP/3 is accurate?",options:["It makes every page faster","It removes the need for security","Loss on one stream does not force other streams to wait for that stream's missing data","It uses HTTP/1.1 pipelining over TCP"],answers:["Loss on one stream does not force other streams to wait for that stream's missing data"],answer:"Loss on one stream does not force other streams to wait for that stream's missing data",explanation:"QUIC separates stream delivery. Connection-wide congestion can still slow all streams."}
];
const form = document.querySelector("#quiz-form");
const startButton = document.querySelector("#start-quiz");
const resetButton = document.querySelector("#reset-quiz");
const submitButton = document.querySelector("#submit-quiz");
const statusBar = document.querySelector("#quiz-status");
const timer = document.querySelector("#timer");
const progress = document.querySelector("#progress");
const results = document.querySelector("#results");
const summary = document.querySelector("#summary");
const warning = document.querySelector("#time-warning");
const duration = 600000;
let startedAt = null;
let deadline = null;
let timerId = null;
let submitted = false;
let warned = false;

// DOM text nodes keep content separate from markup and avoid HTML injection.
questions.forEach((question, index) => {
 const fieldset = document.createElement("fieldset");
 fieldset.id = question.id;
 const legend = document.createElement("legend");
 legend.textContent = (index + 1) + ". " + question.prompt;
 fieldset.append(legend);
 const hint = document.createElement("p");
 hint.className = "question-hint";
 hint.textContent = "10 points | " + (question.type === "text" ? "Type your answer" : question.type === "checkbox" ? "Select all correct answers" : "Choose one answer");
 fieldset.append(hint);
 if (question.type === "text") {
  const label = document.createElement("label");
  label.htmlFor = question.id + "-input";
  label.textContent = "Your answer";
  const input = document.createElement("input");
  input.type = "text";
  input.id = label.htmlFor;
  input.name = question.id;
  input.autocomplete = "off";
  input.maxLength = 150;
  fieldset.append(label, input);
 } else {
  question.options.forEach((option, optionIndex) => {
   const label = document.createElement("label");
   label.className = "answer-option";
   const input = document.createElement("input");
   input.type = question.type;
   input.name = question.id;
   input.id = question.id + "-" + optionIndex;
   input.value = option;
   label.htmlFor = input.id;
   label.append(input, document.createTextNode(option));
   fieldset.append(label);
  });
 }
 const feedback = document.createElement("div");
 feedback.id = question.id + "-feedback";
 feedback.className = "feedback";
 feedback.hidden = true;
 fieldset.append(feedback);
 document.querySelector("#questions").append(fieldset);
});

function formatTime(milliseconds) {
 const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
 return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function selectedAnswers(question) {
 return new FormData(form).getAll(question.id).map(String);
}
function updateProgress() {
 const count = questions.filter(q => selectedAnswers(q).some(value => value.trim() !== "")).length;
 progress.textContent = count + " of 10 answered";
}
function isCorrect(question, selected) {
 // Accept case and whitespace differences for fill-in-the-blank answers.
 if (question.type === "text") return question.answers.includes((selected[0] || "").trim().toLowerCase().replace(/\s+/g, " "));
 // Checkbox grading requires the exact set: no missing or extra selections.
 return selected.length === question.answers.length && question.answers.every(answer => selected.includes(answer));
}
function startQuiz() {
 if (startedAt !== null) return;
 startedAt = Date.now();
 deadline = startedAt + duration;
 startButton.disabled = true;
 startButton.textContent = "Quiz in progress";
 form.hidden = false;
 statusBar.hidden = false;
 timerId = window.setInterval(updateTimer, 250);
 form.querySelector("input").focus();
}
function updateTimer() {
 if (startedAt === null || submitted) return;
 // A fixed deadline prevents delayed background-tab ticks from extending time.
 const remaining = Math.max(0, deadline - Date.now());
 timer.textContent = formatTime(remaining);
 statusBar.classList.toggle("time-low", remaining <= 60000);
 if (remaining <= 60000 && remaining > 0 && !warned) {
  warned = true;
  warning.textContent = "One minute remaining. Submit before the timer ends.";
 }
 if (remaining === 0) finishQuiz(true);
}
function finishQuiz(timedOut = false) {
 if (startedAt === null || submitted) return;
 timedOut = timedOut || Date.now() >= deadline;
 const elapsed = timedOut ? duration : Math.min(duration, Date.now() - startedAt);
 submitted = true;
 window.clearInterval(timerId);
 timer.textContent = formatTime(duration - elapsed);
 let total = 0;
 questions.forEach(question => {
  const selected = selectedAnswers(question);
  const correct = isCorrect(question, selected);
  total += correct ? 10 : 0;
  const fieldset = document.getElementById(question.id);
  fieldset.classList.add(correct ? "correct" : "incorrect");
  const feedback = document.getElementById(question.id + "-feedback");
  const verdict = document.createElement("strong");
  verdict.textContent = (correct ? "Correct" : "Incorrect") + " | " + (correct ? 10 : 0) + "/10 points";
  feedback.append(verdict);
  const lines = ["Your answer: " + (selected.filter(value => value.trim()).join("; ") || "No answer"), "Correct answer: " + question.answer, question.explanation];
  lines.forEach(text => { const p = document.createElement("p"); p.textContent = text; feedback.append(p); });
  feedback.hidden = false;
  fieldset.querySelectorAll("input").forEach(input => { input.disabled = true; });
 });
 const passed = total >= 70;
 summary.textContent = (passed ? "Pass" : "Fail") + " | " + total + "/100 points (" + total + "%). Passing score: 70%.";
 results.className = passed ? "result-pass" : "result-fail";
 document.querySelector("#time-spent").textContent = "Time spent: " + formatTime(elapsed) + " of 10:00.";
 warning.textContent = timedOut ? "Time is up. Your current answers were submitted automatically." : "Quiz submitted. Your timer has stopped.";
 submitButton.disabled = true;
 resetButton.textContent = "Retake quiz";
 startButton.textContent = "Quiz completed";
 results.hidden = false;
 results.focus();
 results.scrollIntoView({behavior:"smooth", block:"start"});
}
function resetQuiz() {
 window.clearInterval(timerId);
 form.reset();
 startedAt = null;
 deadline = null;
 timerId = null;
 submitted = false;
 warned = false;
 questions.forEach(question => {
  const fieldset = document.getElementById(question.id);
  fieldset.classList.remove("correct", "incorrect");
  fieldset.querySelectorAll("input").forEach(input => { input.disabled = false; });
  const feedback = document.getElementById(question.id + "-feedback");
  feedback.replaceChildren();
  feedback.hidden = true;
 });
 results.hidden = true;
 results.className = "";
 summary.textContent = "";
 document.querySelector("#time-spent").textContent = "";
 warning.textContent = "";
 timer.textContent = "10:00";
 progress.textContent = "0 of 10 answered";
 statusBar.classList.remove("time-low");
 statusBar.hidden = true;
 form.hidden = true;
 submitButton.disabled = false;
 resetButton.textContent = "Reset quiz";
 startButton.disabled = false;
 startButton.textContent = "Start quiz";
 startButton.focus();
}
startButton.addEventListener("click", startQuiz);
resetButton.addEventListener("click", resetQuiz);
form.addEventListener("input", () => { updateTimer(); if (!submitted) updateProgress(); });
form.addEventListener("submit", event => { event.preventDefault(); finishQuiz(); });
document.addEventListener("visibilitychange", updateTimer);
