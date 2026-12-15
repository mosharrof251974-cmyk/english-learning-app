# Learn English – ইংরেজি শিখি

A simple English learning web app for Bangla speakers. No install. Flashcards and quiz work offline; the AI practice page needs internet.

## How to run
Keep all files in one folder and double-click **index.html**. It opens in your browser.

## Features
- **Flashcards**: tap a card to flip it and see the Bangla meaning and an example sentence. Press 🔊 to hear the word.
- **Quiz**: 10 multiple-choice questions, pick the right Bangla meaning.
- **Daily streak**: study on consecutive days to grow your 🔥 streak.
- **Progress**: words you know, best quiz score and quizzes taken are saved in the browser (localStorage).

## ✨ AI Practice page (practice.html)
Open **practice.html** (or press the yellow link on the main page). Short, bite-sized practice:
- **🍪 Today**: one small lesson a day: 3 words, 1 sentence, then talk about it.
- **💬 Talk**: a voice chat with your AI tutor (free talk), or roleplay (ordering food, job interview, airport, doctor…). In **hands-free voice mode** you just speak: the AI answers out loud, then listens to you again. Or type instead. Turn on **✏️ Correct me as I go** for quick fixes during the chat. After 10 minutes, press **Finish & get my recap**: your top 3 mistakes, better words and more natural sentences, explained in Bangla.
- **🎤 Speak**: listen to a sentence, say it, and see which words were understood. Free, no key needed (Chrome or Edge).
- **✍️ Write**: paste an email or a few sentences. The AI corrects it and explains in Bangla.
- **🧠 Words**: the AI makes a 5-question quiz on any topic.
- **⚙️ Setup**: your level, goal and Claude API key.

### The API key and cost
The AI parts need your own Claude API key from [console.anthropic.com](https://console.anthropic.com) (pay as you go, no free plan).
The key is saved **only in your browser**. It is never in these files or on GitHub.
The Setup tab shows a rough cost per 10-minute chat for each model. The cheapest model (Haiku) costs less than one taka per chat; the best model (Opus) costs around ৳15–20.
Set a monthly spending limit in the Console to stay safe.

## Files
| File | What it does |
|---|---|
| `index.html` | The page layout (three screens) |
| `style.css` | Colors, layout and the card flip effect |
| `words.js` | The word list. Add your own words here |
| `app.js` | All the logic, split into 6 commented sections |
| `practice.html` | The AI practice page |
| `practice.css` | Styles for the AI practice page |
| `ai.js` | Talks to the Claude API; saves your key in the browser |
| `practice.js` | Logic for the AI practice page, split into 8 sections |

## Ideas to try next (for learning)
1. Add 10 more words to `words.js`.
2. Change the colors at the top of `style.css`.
3. Add a "reverse quiz" (show Bangla, choose English).
4. Add word categories (food, family, school).
