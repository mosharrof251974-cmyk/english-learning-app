// practice.js
// -----------------------------------------------------------
// The logic for practice.html. It is split into parts:
//   1. Small helpers (tabs, making HTML safely, your level)
//   2. Voice: the browser speaks and listens (free, no key)
//   3. 🍪 Today's bite
//   4. 💬 Talk (voice chat with a tutor or roleplay + recap)
//   5. 🎤 Speak (pronunciation check)
//   6. ✍️ Writing check
//   7. 🧠 Word quiz
//   8. ⚙️ Setup
// askAI() and askAIForJSON() come from ai.js (loaded first).
// -----------------------------------------------------------


// ===== 1. Small helpers ===================================

// Switch screens when a tab is clicked (same idea as app.js)
const tabs = document.querySelectorAll(".tab");
tabs.forEach(function (tab) {
  tab.addEventListener("click", function () { showScreen(tab.dataset.screen); });
});

function showScreen(screenId) {
  tabs.forEach(t => t.classList.toggle("active", t.dataset.screen === screenId));
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === screenId));
}

// Makes a new HTML element with some text inside.
// We use textContent (not innerHTML) so AI text can never break the page.
function el(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

// Shows a "please wait" or error message inside a box
function showMessage(box, text, className) {
  box.innerHTML = "";
  box.appendChild(el("p", text, className || "notice"));
}

// Your level and goal, used in every AI instruction
function learnerInfo() {
  const s = loadAISettings();
  const level = s.level || "beginner";
  const goal = s.goal || "everyday conversation";
  return `The learner is a Bangla (Bengali) speaker from Bangladesh. ` +
         `English level: ${level}. Main goal: ${goal}. ` +
         (level === "beginner" ? "Use very simple, short English words and sentences. " : "");
}

// Show the "add your key" warning when there is no key
function updateKeyWarning() {
  document.getElementById("key-warning").classList.toggle("hidden", hasApiKey());
}

// Mixes a list into random order (same as in app.js)
function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}


// ===== 2. Voice (speaking and listening) ==================

// The browser reads text out loud. rate 1 = normal, 0.7 = slow.
// onDone (optional) is a function that runs when the speaking ends.
function speak(text, rate, onDone) {
  if (!("speechSynthesis" in window)) { if (onDone) onDone(); return; }
  speechSynthesis.cancel(); // stop anything that is still talking
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-US";
  speech.rate = rate || 1;
  if (onDone) speech.onend = onDone;
  speechSynthesis.speak(speech);
}

// AI replies can have extra lines (✏️ correction, 💡 Bangla hint).
// We only read the first part, the normal English reply, out loud.
function mainReply(text) {
  return text.split("✏️")[0].split("💡")[0].trim();
}

// The browser listens to your voice and returns the words it heard.
// Chrome and Edge support this. Firefox does not (yet).
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

function listen() {
  return new Promise(function (resolve, reject) {
    if (!SpeechRecognition) {
      reject(new Error("Your browser cannot listen. Please use Chrome or Edge."));
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = event => resolve(event.results[0][0].transcript);
    rec.onerror = event => reject(new Error("Could not hear you (" + event.error + "). Allow the microphone and try again."));
    rec.onnomatch = () => reject(new Error("Sorry, I did not catch that. Try again."));
    rec.start();
  });
}


// ===== 3. 🍪 Today's bite =================================

// Small daily lessons. Each has a topic, 3 words and 1 sentence.
// The topic also becomes the roleplay for the Talk screen.
const BITES = [
  { topic: "Ordering food", role: "a friendly waiter in a restaurant in Dhaka",
    words: [["menu", "খাবারের তালিকা"], ["order", "অর্ডার করা"], ["bill", "বিল"]],
    phrase: "Could I have a plate of chicken biryani, please?", bn: "আমি কি এক প্লেট চিকেন বিরিয়ানি পেতে পারি?" },
  { topic: "Talking about your day", role: "a kind friend who asks about the learner's day",
    words: [["busy", "ব্যস্ত"], ["tired", "ক্লান্ত"], ["finish", "শেষ করা"]],
    phrase: "Today was busy, but I finished my work.", bn: "আজ ব্যস্ত দিন ছিল, কিন্তু আমি কাজ শেষ করেছি।" },
  { topic: "Job interview", role: "a polite job interviewer for an office job",
    words: [["experience", "অভিজ্ঞতা"], ["skill", "দক্ষতা"], ["team", "দল"]],
    phrase: "I have two years of experience in sales.", bn: "আমার বিক্রয়ে দুই বছরের অভিজ্ঞতা আছে।" },
  { topic: "At the airport", role: "an airline check-in staff member at the airport",
    words: [["passport", "পাসপোর্ট"], ["luggage", "মালপত্র"], ["gate", "গেট"]],
    phrase: "Where is gate number five?", bn: "পাঁচ নম্বর গেট কোথায়?" },
  { topic: "Shopping for clothes", role: "a shopkeeper in a clothes shop",
    words: [["size", "মাপ"], ["price", "দাম"], ["try on", "পরে দেখা"]],
    phrase: "Can I try this shirt in a bigger size?", bn: "আমি কি এই শার্টটা বড় মাপে পরে দেখতে পারি?" },
  { topic: "At the doctor", role: "a caring doctor talking to a patient",
    words: [["fever", "জ্বর"], ["headache", "মাথাব্যথা"], ["medicine", "ওষুধ"]],
    phrase: "I have had a fever since yesterday.", bn: "গতকাল থেকে আমার জ্বর।" },
  { topic: "Asking for directions", role: "a helpful person on the street",
    words: [["straight", "সোজা"], ["turn left", "বাঁয়ে ঘোরা"], ["near", "কাছে"]],
    phrase: "Excuse me, how do I get to the bus station?", bn: "মাফ করবেন, বাস স্টেশনে কীভাবে যাব?" },
  { topic: "Making a phone call", role: "a receptionist answering the phone at a company",
    words: [["speak to", "কথা বলা"], ["call back", "আবার ফোন করা"], ["message", "বার্তা"]],
    phrase: "May I speak to Mr. Karim, please?", bn: "আমি কি জনাব করিমের সাথে কথা বলতে পারি?" }
];

const BITE_STORAGE = "englishAppBites";
let biteIndex = dayNumber() % BITES.length; // a new topic each day

// Days since 1 Jan 1970. Changes by 1 every day.
function dayNumber() {
  return Math.floor(Date.now() / 86400000);
}

function showBite() {
  const b = BITES[biteIndex];
  document.getElementById("bite-topic").textContent = b.topic;
  const list = document.getElementById("bite-words");
  list.innerHTML = "";
  b.words.forEach(function (pair) {
    const li = el("li");
    li.appendChild(el("b", pair[0]));
    li.appendChild(el("span", " – " + pair[1], "bn"));
    list.appendChild(li);
  });
  document.getElementById("bite-phrase").textContent = b.phrase;
  document.getElementById("bite-count").textContent = localStorage.getItem(BITE_STORAGE) || 0;
}

document.getElementById("bite-listen").addEventListener("click", () => speak(BITES[biteIndex].phrase, 0.85));
document.getElementById("bite-new").addEventListener("click", function () {
  biteIndex = (biteIndex + 1) % BITES.length;
  showBite();
});
document.getElementById("bite-start-talk").addEventListener("click", function () {
  showScreen("talk");
  startTalk(BITES[biteIndex]);
});


// ===== 4. 💬 Talk (roleplay chat) =========================

const TALK_MINUTES = 10;
let talkScenario = null; // the chosen situation
let chatHistory = [];    // all messages: { role: "user"/"assistant", content: "..." }
let timerId = null;
let secondsLeft = 0;

// Free talk: no fixed situation, just a friendly tutor who chats with you
const FREE_TALK = {
  topic: "🗣 Free talk with my tutor",
  role: "a warm, patient English tutor. Chat about anything: the learner's day, family, work, hobbies, food or dreams. Be curious about their life"
};

// Fill the list of situation buttons: free talk first, then each bite topic
const scenarioList = document.getElementById("scenario-list");
[FREE_TALK].concat(BITES).forEach(function (b) {
  const btn = el("button", b.topic);
  btn.addEventListener("click", () => startTalk(b));
  scenarioList.appendChild(btn);
});

function startTalk(scenario) {
  talkScenario = scenario;
  chatHistory = [];
  document.getElementById("talk-setup").classList.add("hidden");
  document.getElementById("talk-recap").classList.add("hidden");
  document.getElementById("talk-chat").classList.remove("hidden");
  document.getElementById("talk-title").textContent = scenario.topic;
  document.getElementById("chat-box").innerHTML = "";
  startTimer();
  updateVoicePanel();
  setVoiceState("idle");

  // The AI says the first line
  sendToAI();
}

// The instructions that tell the AI how to behave in the roleplay
function talkSystemPrompt() {
  const hint = document.getElementById("show-hint").checked;
  const correct = document.getElementById("correct-me").checked;
  return learnerInfo() +
    `You are role-playing as ${talkScenario.role}. Topic: "${talkScenario.topic}". ` +
    `Stay in your role. Keep each reply to 1-3 short sentences, then ask the learner a simple question so the chat continues. ` +
    `Talk like a real person in a spoken conversation: no lists, no emojis, no long explanations. ` +
    (correct ? "" : `Do NOT correct mistakes during the chat (we give a recap at the end). `) +
    `If the learner seems stuck, gently help with an easier question. ` +
    (correct ? `If the learner's last message has a mistake, add a new line after your reply that starts with "✏️ Better:" and gives the corrected sentence. ` : "") +
    (hint ? `After your reply, add a new line that starts with "💡" and gives a short Bangla translation of your reply.` : "");
}

async function sendToAI() {
  const typing = addBubble("assistant", "…typing");
  setVoiceState("thinking");
  try {
    // The API needs the first message to be from the user, so we add a
    // hidden "start" message when the chat is empty.
    const messages = chatHistory.length === 0
      ? [{ role: "user", content: "(Start the conversation now. Greet me.)" }]
      : chatHistory;
    const reply = await askAI(talkSystemPrompt(), messages);
    typing.remove();
    if (chatHistory.length === 0) chatHistory.push(messages[0]);
    chatHistory.push({ role: "assistant", content: reply });
    addBubble("assistant", reply);
    replyArrived(reply);
  } catch (error) {
    typing.remove();
    addBubble("error", error.message);
    setVoiceState("idle");
  }
}

// What happens after the AI answers:
//  - voice mode on:  the AI says its reply, then listens to you again
//  - voice mode off: the AI says its reply (if 🔊 is on), then waits
function replyArrived(reply) {
  if (voiceModeOn()) {
    setVoiceState("speaking");
    speak(mainReply(reply), 1, startVoiceListening);
  } else {
    setVoiceState("idle");
    if (document.getElementById("auto-speak").checked) speak(mainReply(reply));
  }
}

// Adds one chat bubble and scrolls down to it
function addBubble(who, text) {
  const box = document.getElementById("chat-box");
  const bubble = el("div", text, "bubble " + who);
  box.appendChild(bubble);
  box.scrollTop = box.scrollHeight;
  return bubble;
}

function sendUserText() {
  const input = document.getElementById("chat-text");
  const text = input.value.trim();
  if (text === "") return;
  input.value = "";
  chatHistory.push({ role: "user", content: text });
  addBubble("user", text);
  sendToAI();
}

document.getElementById("send-btn").addEventListener("click", sendUserText);
document.getElementById("chat-text").addEventListener("keydown", function (event) {
  if (event.key === "Enter") sendUserText();
});

// 🎤 button: speak your answer instead of typing it
document.getElementById("mic-btn").addEventListener("click", async function () {
  const micBtn = this;
  micBtn.textContent = "👂";
  try {
    const heard = await listen();
    document.getElementById("chat-text").value = heard;
    sendUserText();
  } catch (error) {
    addBubble("error", error.message);
  }
  micBtn.textContent = "🎤";
});

// ----- Hands-free voice mode -----
// The big round button shows what is happening:
//   idle 🎤 → listening 👂 → thinking 💭 → speaking 🔊 → listening 👂 ...
const VOICE_STATES = {
  idle:      { icon: "🎤", text: "Tap the circle and speak" },
  listening: { icon: "👂", text: "Listening… speak now (বলুন)" },
  thinking:  { icon: "💭", text: "Thinking…" },
  speaking:  { icon: "🔊", text: "AI is talking… (tap to stop)" }
};
let voiceState = "idle";

function voiceModeOn() {
  return document.getElementById("voice-mode").checked && SpeechRecognition &&
         !document.getElementById("talk-chat").classList.contains("hidden") && secondsLeft > 0;
}

function setVoiceState(state) {
  voiceState = state;
  document.getElementById("voice-orb").textContent = VOICE_STATES[state].icon;
  document.getElementById("voice-orb").className = "orb " + state;
  document.getElementById("voice-state").textContent = VOICE_STATES[state].text;
}

async function startVoiceListening() {
  if (!voiceModeOn()) { setVoiceState("idle"); return; }
  setVoiceState("listening");
  try {
    const heard = await listen();
    document.getElementById("chat-text").value = heard;
    sendUserText();
  } catch (error) {
    // Silence or no microphone: stop and wait for a tap
    setVoiceState("idle");
    document.getElementById("voice-state").textContent = "I didn't hear you. Tap the circle to try again.";
  }
}

// Tapping the circle: stop the AI if it is talking, otherwise start listening
document.getElementById("voice-orb").addEventListener("click", function () {
  if (voiceState === "speaking") { speechSynthesis.cancel(); setVoiceState("idle"); return; }
  if (voiceState === "idle") {
    if (!SpeechRecognition) { addBubble("error", "Your browser cannot listen. Please use Chrome or Edge, or type instead."); return; }
    document.getElementById("voice-mode").checked = true;
    startVoiceListening();
  }
});

// Show the big circle only when voice mode is on
function updateVoicePanel() {
  const on = document.getElementById("voice-mode").checked && SpeechRecognition;
  document.getElementById("voice-panel").classList.toggle("hidden", !on);
}
document.getElementById("voice-mode").addEventListener("change", function () {
  updateVoicePanel();
  if (!this.checked) { speechSynthesis.cancel(); setVoiceState("idle"); }
});

// The 10-minute timer. When time is up, we suggest the recap.
function startTimer() {
  clearInterval(timerId);
  secondsLeft = TALK_MINUTES * 60;
  showTime();
  timerId = setInterval(function () {
    secondsLeft--;
    showTime();
    if (secondsLeft <= 0) {
      clearInterval(timerId);
      setVoiceState("idle");
      addBubble("system", "⏰ 10 minutes done! Press “Finish & get my recap”. (সময় শেষ!)");
    }
  }, 1000);
}

function showTime() {
  const m = Math.floor(Math.max(secondsLeft, 0) / 60);
  const s = String(Math.max(secondsLeft, 0) % 60).padStart(2, "0");
  document.getElementById("talk-timer").textContent = `${m}:${s}`;
}

document.getElementById("quit-talk-btn").addEventListener("click", backToScenarios);
document.getElementById("recap-again-btn").addEventListener("click", backToScenarios);

function backToScenarios() {
  clearInterval(timerId);
  speechSynthesis.cancel();
  document.getElementById("talk-chat").classList.add("hidden");
  document.getElementById("talk-recap").classList.add("hidden");
  document.getElementById("talk-setup").classList.remove("hidden");
}

// ----- The recap: top 3 mistakes, better words, natural phrasing -----
document.getElementById("finish-talk-btn").addEventListener("click", async function () {
  const myLines = chatHistory.filter(m => m.role === "user" && !m.content.startsWith("(Start"));
  if (myLines.length === 0) {
    addBubble("error", "Say something first! Then ask for the recap. (আগে কিছু লিখুন)");
    return;
  }
  clearInterval(timerId);
  speechSynthesis.cancel();
  document.getElementById("talk-chat").classList.add("hidden");
  document.getElementById("talk-recap").classList.remove("hidden");
  const box = document.getElementById("recap-box");
  showMessage(box, "Making your recap… (একটু অপেক্ষা করুন)");

  // Send the whole chat as text so the AI can review it
  const transcript = chatHistory
    .filter(m => !m.content.startsWith("(Start"))
    .map(m => (m.role === "user" ? "LEARNER: " : "PARTNER: ") + m.content)
    .join("\n");

  try {
    const recap = await askAIForJSON(
      learnerInfo() +
      "You are a kind English teacher. Review only the LEARNER's lines in this roleplay chat. " +
      "Write all explanations ('why_bn', 'praise_bn', 'tip_bn') in simple Bangla. " +
      'Return JSON exactly like: {"mistakes":[{"wrong":"","right":"","why_bn":""}],' +
      '"better_words":[{"instead_of":"","use":"","why_bn":""}],' +
      '"natural":[{"you_said":"","natural":""}],"praise_bn":"","tip_bn":""}. ' +
      "Give the top 3 most important mistakes (fewer if there are fewer), up to 3 better words, and up to 3 natural rephrasings.",
      transcript
    );
    showRecap(box, recap);
    // Count one finished bite
    const done = Number(localStorage.getItem(BITE_STORAGE) || 0) + 1;
    localStorage.setItem(BITE_STORAGE, done);
    document.getElementById("bite-count").textContent = done;
  } catch (error) {
    showMessage(box, error.message, "notice error");
  }
});

function showRecap(box, recap) {
  box.innerHTML = "";
  if (recap.praise_bn) box.appendChild(el("p", "🌟 " + recap.praise_bn, "bn praise"));

  box.appendChild(el("h4", "❌ Top mistakes"));
  if (!recap.mistakes || recap.mistakes.length === 0) box.appendChild(el("p", "No big mistakes. Great job! 🎉"));
  (recap.mistakes || []).forEach(function (m) {
    const card = el("div", null, "recap-item");
    card.appendChild(el("p", "✗ " + m.wrong, "wrong-text"));
    card.appendChild(el("p", "✓ " + m.right, "right-text"));
    card.appendChild(el("p", m.why_bn, "bn small"));
    box.appendChild(card);
  });

  box.appendChild(el("h4", "🔁 Better words"));
  (recap.better_words || []).forEach(function (w) {
    const card = el("div", null, "recap-item");
    card.appendChild(el("p", `“${w.instead_of}” → “${w.use}”`));
    card.appendChild(el("p", w.why_bn, "bn small"));
    box.appendChild(card);
  });

  box.appendChild(el("h4", "🗣 More natural ways to say it"));
  (recap.natural || []).forEach(function (n) {
    const card = el("div", null, "recap-item");
    card.appendChild(el("p", "You: " + n.you_said, "small"));
    const better = el("p", "Natural: " + n.natural, "right-text");
    card.appendChild(better);
    const listenBtn = el("button", "🔊", "small-btn");
    listenBtn.addEventListener("click", () => speak(n.natural, 0.9));
    card.appendChild(listenBtn);
    box.appendChild(card);
  });

  if (recap.tip_bn) box.appendChild(el("p", "💡 " + recap.tip_bn, "bn notice"));
}


// ===== 5. 🎤 Speak (pronunciation check) ==================

// Sentences to practise. You can add your own here!
const SPEAK_SENTENCES = [
  { en: "I would like a cup of tea.", bn: "আমি এক কাপ চা চাই।" },
  { en: "Where is the nearest bus stop?", bn: "সবচেয়ে কাছের বাস স্টপ কোথায়?" },
  { en: "Thank you very much for your help.", bn: "আপনার সাহায্যের জন্য অনেক ধন্যবাদ।" },
  { en: "My name is Rahim and I live in Dhaka.", bn: "আমার নাম রহিম এবং আমি ঢাকায় থাকি।" },
  { en: "Could you speak more slowly, please?", bn: "দয়া করে একটু ধীরে বলবেন?" },
  { en: "I think this is a very good idea.", bn: "আমার মনে হয় এটা খুব ভালো আইডিয়া।" },
  { en: "The weather is very hot today.", bn: "আজ আবহাওয়া খুব গরম।" },
  { en: "I am learning English every day.", bn: "আমি প্রতিদিন ইংরেজি শিখছি।" }
];
let speakIndex = 0;
let speakSentence = SPEAK_SENTENCES[0];

function showSpeakSentence() {
  document.getElementById("speak-target").textContent = speakSentence.en;
  document.getElementById("speak-bn").textContent = speakSentence.bn || "";
  document.getElementById("speak-heard").textContent = "";
  document.getElementById("speak-result").textContent = "";
}

// Turns "Hello, World!" into ["hello", "world"] so we can compare words
function toWords(text) {
  return text.toLowerCase().replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(w => w !== "");
}

// Colours each target word: green if it was heard, red if not
function checkSpeech(heardText) {
  const target = toWords(speakSentence.en);
  const heard = toWords(heardText);
  const heardBox = document.getElementById("speak-heard");
  heardBox.innerHTML = "";
  heardBox.appendChild(el("span", "Heard: “" + heardText + "”", "small"));
  heardBox.appendChild(el("br"));

  let correct = 0;
  target.forEach(function (word) {
    const ok = heard.includes(word);
    if (ok) correct++;
    heardBox.appendChild(el("span", word + " ", ok ? "right-text" : "wrong-text"));
  });

  const percent = Math.round(correct / target.length * 100);
  let message = `${percent}% of words understood. `;
  if (percent === 100) message += "Excellent! 🎉 (চমৎকার)";
  else if (percent >= 70) message += "Good! Practise the red words. (লাল শব্দগুলো আবার বলুন)";
  else message += "Listen again (🐢 Slow) and try once more. (আবার চেষ্টা করুন)";
  document.getElementById("speak-result").textContent = message;
}

document.getElementById("speak-listen").addEventListener("click", () => speak(speakSentence.en, 1));
document.getElementById("speak-slow").addEventListener("click", () => speak(speakSentence.en, 0.6));
document.getElementById("speak-record").addEventListener("click", async function () {
  const btn = this;
  btn.textContent = "👂 Listening…";
  try {
    checkSpeech(await listen());
  } catch (error) {
    document.getElementById("speak-result").textContent = error.message;
  }
  btn.textContent = "🎤 Say it";
});
document.getElementById("speak-next").addEventListener("click", function () {
  speakIndex = (speakIndex + 1) % SPEAK_SENTENCES.length;
  speakSentence = SPEAK_SENTENCES[speakIndex];
  showSpeakSentence();
});
// Ask the AI for a fresh sentence at your level
document.getElementById("speak-ai").addEventListener("click", async function () {
  document.getElementById("speak-result").textContent = "Thinking…";
  try {
    const data = await askAIForJSON(
      learnerInfo() + 'Give one useful everyday English sentence to practise pronunciation, with a Bangla translation. JSON: {"en":"","bn":""}',
      "New sentence please. Not one of these: " + SPEAK_SENTENCES.map(s => s.en).join(" | ")
    );
    speakSentence = data;
    showSpeakSentence();
  } catch (error) {
    document.getElementById("speak-result").textContent = error.message;
  }
});


// ===== 6. ✍️ Writing check ================================

document.getElementById("writing-check-btn").addEventListener("click", async function () {
  const text = document.getElementById("writing-text").value.trim();
  const box = document.getElementById("writing-result");
  if (text === "") { showMessage(box, "Write something first. (আগে কিছু লিখুন)"); return; }
  showMessage(box, "Checking… (দেখছি)");

  try {
    const result = await askAIForJSON(
      learnerInfo() +
      "You are a kind English writing teacher. Correct the learner's text. Explain each fix in simple Bangla. " +
      'JSON: {"corrected":"","mistakes":[{"wrong":"","right":"","why_bn":""}],"natural":"","praise_bn":""}. ' +
      "'corrected' = the text with only the mistakes fixed. 'natural' = how a native speaker would write it. List up to 5 mistakes.",
      text
    );
    box.innerHTML = "";
    if (result.praise_bn) box.appendChild(el("p", "🌟 " + result.praise_bn, "bn praise"));
    box.appendChild(el("h4", "✓ Corrected"));
    box.appendChild(el("p", result.corrected, "recap-item"));
    box.appendChild(el("h4", "❌ Mistakes"));
    if (!result.mistakes || result.mistakes.length === 0) box.appendChild(el("p", "No mistakes found. 🎉"));
    (result.mistakes || []).forEach(function (m) {
      const card = el("div", null, "recap-item");
      card.appendChild(el("p", "✗ " + m.wrong, "wrong-text"));
      card.appendChild(el("p", "✓ " + m.right, "right-text"));
      card.appendChild(el("p", m.why_bn, "bn small"));
      box.appendChild(card);
    });
    box.appendChild(el("h4", "🗣 More natural"));
    box.appendChild(el("p", result.natural, "recap-item"));
  } catch (error) {
    showMessage(box, error.message, "notice error");
  }
});


// ===== 7. 🧠 Word quiz ====================================

const QUIZ_TOPICS = ["Food", "Family", "Office", "Travel", "Weather", "Health", "Shopping", "Feelings"];
let wqQuestions = [];
let wqIndex = 0;
let wqScore = 0;

const wqTopics = document.getElementById("wq-topics");
QUIZ_TOPICS.forEach(function (topic) {
  const btn = el("button", topic);
  btn.addEventListener("click", () => startWordQuiz(topic));
  wqTopics.appendChild(btn);
});
document.getElementById("wq-custom-btn").addEventListener("click", function () {
  const topic = document.getElementById("wq-custom").value.trim();
  if (topic) startWordQuiz(topic);
});
document.getElementById("wq-again").addEventListener("click", function () {
  document.getElementById("wq-result").classList.add("hidden");
  document.getElementById("wq-start").classList.remove("hidden");
});

async function startWordQuiz(topic) {
  const startBox = document.getElementById("wq-start");
  const status = el("p", "Making your quiz… (কুইজ তৈরি হচ্ছে)", "notice");
  startBox.appendChild(status);
  try {
    const data = await askAIForJSON(
      learnerInfo() +
      `Make a 5-question English vocabulary quiz about "${topic}". Mix question types: English word → meaning, fill in the blank, and choose the right word. ` +
      'Each question has 4 options and exactly one is correct. "answer" is the index (0-3) of the correct option. ' +
      '"explain_bn" explains the answer in simple Bangla. ' +
      'JSON: {"questions":[{"question":"","options":["","","",""],"answer":0,"explain_bn":""}]}',
      "Topic: " + topic
    );
    wqQuestions = data.questions;
    wqIndex = 0;
    wqScore = 0;
    startBox.classList.add("hidden");
    document.getElementById("wq-box").classList.remove("hidden");
    document.getElementById("wq-total").textContent = wqQuestions.length;
    showWordQuestion();
  } catch (error) {
    status.textContent = error.message;
    status.className = "notice error";
    return;
  }
  status.remove();
}

function showWordQuestion() {
  const q = wqQuestions[wqIndex];
  document.getElementById("wq-number").textContent = wqIndex + 1;
  document.getElementById("wq-score").textContent = wqScore;
  document.getElementById("wq-question").textContent = q.question;
  document.getElementById("wq-feedback").textContent = "";
  document.getElementById("wq-explain").textContent = "";
  document.getElementById("wq-next").classList.add("hidden");

  const box = document.getElementById("wq-options");
  box.innerHTML = "";
  q.options.forEach(function (option, i) {
    const btn = el("button", option);
    btn.addEventListener("click", () => checkWordAnswer(btn, i));
    box.appendChild(btn);
  });
}

function checkWordAnswer(clickedBtn, chosen) {
  const q = wqQuestions[wqIndex];
  const buttons = document.querySelectorAll("#wq-options button");
  buttons.forEach(b => b.disabled = true);
  buttons[q.answer].classList.add("correct");
  const feedback = document.getElementById("wq-feedback");
  if (chosen === q.answer) {
    wqScore++;
    feedback.textContent = "Correct! ✅";
    feedback.style.color = "var(--good)";
  } else {
    clickedBtn.classList.add("wrong");
    feedback.textContent = "Not quite. ❌";
    feedback.style.color = "var(--bad)";
  }
  document.getElementById("wq-explain").textContent = q.explain_bn;
  document.getElementById("wq-score").textContent = wqScore;
  document.getElementById("wq-next").classList.remove("hidden");
}

document.getElementById("wq-next").addEventListener("click", function () {
  wqIndex++;
  if (wqIndex < wqQuestions.length) {
    showWordQuestion();
  } else {
    document.getElementById("wq-box").classList.add("hidden");
    document.getElementById("wq-result").classList.remove("hidden");
    document.getElementById("wq-result-text").textContent = `You scored ${wqScore} out of ${wqQuestions.length}! 🎉`;
  }
});


// ===== 8. ⚙️ Setup ========================================

// Fill the model list from AI_MODELS (in ai.js)
const modelSelect = document.getElementById("set-model");
AI_MODELS.forEach(function (m) {
  const option = el("option", m.name);
  option.value = m.id;
  modelSelect.appendChild(option);
});

// A rough cost for one 10-minute chat + recap.
// Guess: about 12,000 tokens sent and 5,000 tokens received in total.
// 1 US dollar is about 120 Bangladeshi taka (this changes over time).
function showCosts() {
  const list = document.getElementById("cost-list");
  list.innerHTML = "";
  AI_MODELS.forEach(function (m) {
    const dollars = (12000 * m.in + 5000 * m.out) / 1000000;
    const taka = Math.max(1, Math.round(dollars * 120));
    list.appendChild(el("li", `${m.name}: about $${dollars.toFixed(3)} (≈ ৳${taka})`));
  });
}

function loadSetupForm() {
  const s = loadAISettings();
  document.getElementById("set-key").value = s.apiKey;
  modelSelect.value = s.model;
  document.getElementById("set-level").value = s.level || "beginner";
  document.getElementById("set-goal").value = s.goal || "everyday conversation";
}

function saveSetupForm() {
  const s = loadAISettings();
  s.apiKey = document.getElementById("set-key").value.trim();
  s.model = modelSelect.value;
  s.level = document.getElementById("set-level").value;
  s.goal = document.getElementById("set-goal").value;
  saveAISettings(s);
  updateKeyWarning();
}

document.getElementById("set-save").addEventListener("click", function () {
  saveSetupForm();
  document.getElementById("set-status").textContent = "Saved ✔ (সংরক্ষিত)";
});
// Level and goal save as soon as you change them
document.getElementById("set-level").addEventListener("change", saveSetupForm);
document.getElementById("set-goal").addEventListener("change", saveSetupForm);

document.getElementById("set-test").addEventListener("click", async function () {
  saveSetupForm();
  const status = document.getElementById("set-status");
  status.textContent = "Testing…";
  try {
    const reply = await askAI("Reply with one short friendly sentence.", [{ role: "user", content: "Say hello to a new English learner." }]);
    status.textContent = "✅ It works! AI says: " + reply;
  } catch (error) {
    status.textContent = "❌ " + error.message;
  }
});

document.getElementById("set-clear").addEventListener("click", function () {
  document.getElementById("set-key").value = "";
  saveSetupForm();
  document.getElementById("set-status").textContent = "Key removed from this browser.";
});


// ===== Start the page =====================================
loadSetupForm();
showCosts();
updateKeyWarning();
showBite();
showSpeakSentence();
updateVoicePanel();
