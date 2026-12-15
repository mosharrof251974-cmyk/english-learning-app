// app.js
// -----------------------------------------------------------
// All the logic of the app lives here. It is split into parts:
//   1. Saving and loading progress (localStorage)
//   2. Daily streak
//   3. Switching screens (tabs)
//   4. Flashcards
//   5. Quiz
//   6. Progress screen
// WORDS comes from words.js, which is loaded before this file.
// -----------------------------------------------------------


// ===== 1. Saving and loading progress =====================

// localStorage keeps data in the browser even after you close it.
// It can only store text, so we turn our object into JSON text.
const STORAGE_KEY = "englishAppProgress";

// What a brand-new user's progress looks like
function defaultProgress() {
  return {
    known: [],          // list of English words the user knows
    streak: 0,          // how many days in a row the user studied
    lastStudyDay: null, // date of last study, like "2026-12-15"
    bestScore: 0,       // best quiz score out of 10
    quizzesTaken: 0
  };
}

function loadProgress() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) return defaultProgress();
  // Merge with defaults so new fields still work with old saves
  return Object.assign(defaultProgress(), JSON.parse(saved));
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  updateHeader();
}

let progress = loadProgress();


// ===== 2. Daily streak ====================================

// Returns today's date as text "YYYY-MM-DD" in the user's local time
function dateText(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Call this whenever the user does something (studies a card, answers a question).
function markStudiedToday() {
  const today = dateText(new Date());
  if (progress.lastStudyDay === today) return; // already counted today

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  if (progress.lastStudyDay === dateText(yesterday)) {
    progress.streak += 1;   // studied yesterday too: streak continues
  } else {
    progress.streak = 1;    // missed a day (or first time): start again
  }
  progress.lastStudyDay = today;
  saveProgress();
}

// When the page opens, if the last study day was before yesterday,
// the streak is broken, so show 0.
function checkStreakOnLoad() {
  const today = dateText(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (progress.lastStudyDay !== today && progress.lastStudyDay !== dateText(yesterday)) {
    progress.streak = 0;
    saveProgress();
  }
}

// Shows the numbers at the top of the page
function updateHeader() {
  document.getElementById("streak").textContent = progress.streak;
  document.getElementById("known-count").textContent = progress.known.length;
  document.getElementById("best-score").textContent = progress.bestScore;
}


// ===== 3. Switching screens ===============================

const tabs = document.querySelectorAll(".tab");

tabs.forEach(function (tab) {
  tab.addEventListener("click", function () {
    // Remove "active" from every tab and screen...
    tabs.forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));

    // ...then add it to the clicked tab and its screen
    tab.classList.add("active");
    const screenId = tab.dataset.screen; // reads data-screen="..."
    document.getElementById(screenId).classList.add("active");

    if (screenId === "progress") showProgress();
  });
});


// ===== 4. Flashcards ======================================

let cardIndex = 0; // which word we are showing (0 = first word)
const card = document.getElementById("card");

function showCard() {
  const w = WORDS[cardIndex];
  card.classList.remove("flipped"); // always start on the English side
  document.getElementById("card-word").textContent = w.en;
  document.getElementById("card-meaning").textContent = w.bn;
  document.getElementById("card-example").textContent = w.example;
  document.getElementById("card-number").textContent = cardIndex + 1;
  document.getElementById("card-total").textContent = WORDS.length;

  // Change the "I know it" button if this word is already known
  const knownBtn = document.getElementById("known-btn");
  knownBtn.textContent = progress.known.includes(w.en) ? "Known ⭐ (undo)" : "I know it ✔";
}

// Click the card to flip it
card.addEventListener("click", function () {
  card.classList.toggle("flipped");
  markStudiedToday();
});

document.getElementById("next-btn").addEventListener("click", function () {
  // % (remainder) makes it go back to 0 after the last word
  cardIndex = (cardIndex + 1) % WORDS.length;
  showCard();
});

document.getElementById("prev-btn").addEventListener("click", function () {
  cardIndex = (cardIndex - 1 + WORDS.length) % WORDS.length;
  showCard();
});

document.getElementById("known-btn").addEventListener("click", function () {
  const word = WORDS[cardIndex].en;
  if (progress.known.includes(word)) {
    // Remove it from the known list
    progress.known = progress.known.filter(k => k !== word);
  } else {
    progress.known.push(word);
  }
  markStudiedToday();
  saveProgress();
  showCard();
});

// Uses the browser's built-in voice to say the word
document.getElementById("speak-btn").addEventListener("click", function (event) {
  event.stopPropagation(); // don't flip the card when pressing this button
  if (!("speechSynthesis" in window)) {
    alert("Sorry, your browser cannot speak.");
    return;
  }
  const speech = new SpeechSynthesisUtterance(WORDS[cardIndex].en);
  speech.lang = "en-US";
  speechSynthesis.speak(speech);
});


// ===== 5. Quiz ============================================

const QUIZ_LENGTH = 10;
let quizWords = [];   // the 10 words for this quiz
let qIndex = 0;       // current question number (0-based)
let score = 0;

// Mixes an array into random order (Fisher–Yates shuffle)
function shuffle(list) {
  const copy = list.slice(); // make a copy so we don't change the original
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]]; // swap
  }
  return copy;
}

function startQuiz() {
  quizWords = shuffle(WORDS).slice(0, QUIZ_LENGTH);
  qIndex = 0;
  score = 0;
  document.getElementById("quiz-start").classList.add("hidden");
  document.getElementById("quiz-result").classList.add("hidden");
  document.getElementById("quiz-box").classList.remove("hidden");
  showQuestion();
}

function showQuestion() {
  const correct = quizWords[qIndex];
  document.getElementById("q-number").textContent = qIndex + 1;
  document.getElementById("q-score").textContent = score;
  document.getElementById("q-word").textContent = correct.en;
  document.getElementById("feedback").textContent = "";
  document.getElementById("next-q-btn").classList.add("hidden");

  // Pick 3 wrong answers + the right one, then shuffle them
  const wrong = shuffle(WORDS.filter(w => w.en !== correct.en)).slice(0, 3);
  const choices = shuffle([correct, ...wrong]);

  const optionsBox = document.getElementById("options");
  optionsBox.innerHTML = ""; // clear old buttons
  choices.forEach(function (choice) {
    const btn = document.createElement("button");
    btn.textContent = choice.bn;
    btn.className = "bn";
    btn.addEventListener("click", () => checkAnswer(btn, choice, correct));
    optionsBox.appendChild(btn);
  });
}

function checkAnswer(clickedBtn, choice, correct) {
  const buttons = document.querySelectorAll("#options button");
  buttons.forEach(b => b.disabled = true); // only one answer allowed

  const feedback = document.getElementById("feedback");
  if (choice.en === correct.en) {
    score++;
    clickedBtn.classList.add("correct");
    feedback.textContent = "Correct! ✅";
    feedback.style.color = "var(--good)";
  } else {
    clickedBtn.classList.add("wrong");
    // Also show which one was right
    buttons.forEach(b => { if (b.textContent === correct.bn) b.classList.add("correct"); });
    feedback.textContent = `Wrong. "${correct.en}" = ${correct.bn}`;
    feedback.style.color = "var(--bad)";
  }
  document.getElementById("q-score").textContent = score;
  document.getElementById("next-q-btn").classList.remove("hidden");
  markStudiedToday();
}

document.getElementById("next-q-btn").addEventListener("click", function () {
  qIndex++;
  if (qIndex < quizWords.length) {
    showQuestion();
  } else {
    finishQuiz();
  }
});

function finishQuiz() {
  progress.quizzesTaken++;
  let message = `You scored ${score} out of ${quizWords.length}.`;
  if (score > progress.bestScore) {
    progress.bestScore = score;
    message += " 🎉 New best score!";
  }
  saveProgress();
  document.getElementById("quiz-box").classList.add("hidden");
  document.getElementById("quiz-result").classList.remove("hidden");
  document.getElementById("result-text").textContent = message;
}

document.getElementById("start-quiz-btn").addEventListener("click", startQuiz);
document.getElementById("restart-quiz-btn").addEventListener("click", startQuiz);


// ===== 6. Progress screen =================================

function showProgress() {
  const total = WORDS.length;
  const known = progress.known.length;
  document.getElementById("p-known").textContent = known;
  document.getElementById("p-total").textContent = total;
  document.getElementById("p-bar").style.width = (known / total * 100) + "%";
  document.getElementById("p-quizzes").textContent = progress.quizzesTaken;
  document.getElementById("p-last-day").textContent = progress.lastStudyDay || "–";

  const list = document.getElementById("known-list");
  list.innerHTML = "";
  WORDS.filter(w => progress.known.includes(w.en)).forEach(function (w) {
    const li = document.createElement("li");
    li.textContent = `${w.en} – ${w.bn}`;
    list.appendChild(li);
  });
}

document.getElementById("reset-btn").addEventListener("click", function () {
  if (confirm("Delete all your progress? This cannot be undone.")) {
    progress = defaultProgress();
    saveProgress();
    showProgress();
    showCard();
  }
});


// ===== Start the app ======================================
checkStreakOnLoad();
updateHeader();
showCard();
