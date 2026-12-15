// ai.js
// -----------------------------------------------------------
// Everything about talking to the AI (Claude) lives here.
//   1. Saving your API key and model choice (localStorage)
//   2. askAI(): sends messages to Claude and returns its reply text
//   3. askAIForJSON(): same, but reads the reply as JSON data
//
// HOW IT WORKS
// The app calls the Claude API straight from your browser.
// Your API key is saved ONLY in this browser (localStorage).
// It is never written into these files and never sent anywhere
// except to api.anthropic.com.
//
// SAFETY NOTE: anyone who uses this browser can read the key.
// Only use this on your own computer or phone.
// -----------------------------------------------------------


// ===== 1. Settings (API key and model) ====================

const AI_SETTINGS_KEY = "englishAppAISettings";

// The models you can choose. Price is US$ per 1 million tokens
// (1 million tokens is roughly 750,000 English words).
// "in" = what you send, "out" = what the AI writes back.
const AI_MODELS = [
  { id: "claude-opus-5-5",   name: "Claude Opus 5.5 (best quality)", in: 4.00, out: 20.00 },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5 (good + cheaper)", in: 2.00, out: 10.00 },
  { id: "claude-haiku-5-5",  name: "Claude Haiku 5.5 (cheapest, fastest)", in: 0.10, out: 0.50 }
];

function loadAISettings() {
  const saved = localStorage.getItem(AI_SETTINGS_KEY);
  const defaults = { apiKey: "", model: "claude-opus-5-5" };
  if (saved === null) return defaults;
  return Object.assign(defaults, JSON.parse(saved));
}

function saveAISettings(settings) {
  localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
}

function hasApiKey() {
  return loadAISettings().apiKey.trim() !== "";
}


// ===== 2. askAI() =========================================

// systemPrompt: instructions for the AI (who it is, how to answer)
// messages:     the conversation so far, like
//               [ { role: "user", content: "Hello" },
//                 { role: "assistant", content: "Hi! How are you?" } ]
// Returns the AI's reply as plain text.
async function askAI(systemPrompt, messages) {
  const settings = loadAISettings();
  if (!settings.apiKey) {
    throw new Error("No API key yet. Go to the ⚙️ Setup tab and paste your key. (প্রথমে Setup-এ API key দিন)");
  }

  // The request body. See https://platform.claude.com/docs for details.
  const body = {
    model: settings.model,
    max_tokens: 4000,
    system: systemPrompt,
    messages: messages,
    // "low" effort = faster and cheaper. Good for simple chat practice.
    output_config: { effort: "low" }
  };

  const headers = {
    "content-type": "application/json",
    "x-api-key": settings.apiKey,
    "anthropic-version": "2026-10-21",
    // Needed because we call the API directly from a web page
    "anthropic-dangerous-direct-browser-access": "true"
  };

  // Opus and Sonnet can retry on a backup model if they decline
  // a request. Haiku does not support this, so we skip it there.
  if (settings.model !== "claude-haiku-5-5") {
    body.fallbacks = "default";
    headers["anthropic-beta"] = "server-side-fallback-2026-07-01";
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: headers,
    body: JSON.stringify(body)
  });

  const data = await response.json();

  // Explain common errors in simple words
  if (!response.ok) {
    const msg = (data.error && data.error.message) || response.statusText;
    if (response.status === 401) throw new Error("Your API key is wrong. Check it in ⚙️ Setup. (API key ভুল)");
    if (response.status === 429) throw new Error("Too many requests. Wait one minute and try again. (একটু অপেক্ষা করুন)");
    if (response.status === 400 && /credit/i.test(msg)) throw new Error("Your API account has no credit. Add credit in the Claude Console. (ক্রেডিট নেই)");
    throw new Error("AI error " + response.status + ": " + msg);
  }

  if (data.stop_reason === "refusal") {
    throw new Error("The AI declined this request. Try different words.");
  }

  // The reply is a list of "blocks". We keep only the text blocks.
  return data.content
    .filter(block => block.type === "text")
    .map(block => block.text)
    .join("\n")
    .trim();
}


// ===== 3. askAIForJSON() ==================================

// Some features (quiz, writing check) need data, not chat text.
// We ask the AI to answer ONLY with JSON, then read it.
async function askAIForJSON(systemPrompt, userText) {
  const reply = await askAI(
    systemPrompt + "\n\nAnswer with ONLY valid JSON. No extra words, no ``` marks.",
    [{ role: "user", content: userText }]
  );
  // Find the part between the first { and the last }
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The AI answer was not in the right format. Please try again.");
  return JSON.parse(reply.slice(start, end + 1));
}
