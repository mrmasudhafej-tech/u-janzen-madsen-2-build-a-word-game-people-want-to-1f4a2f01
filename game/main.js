// WORD SPROUT — game state and controls.
// main.js owns the round: the seed word, the chain, the score,
// and every key press and click. Rules live in rules.js, the
// hint search in hints.js, drawing in ui.js.
import { START_WORDS } from "./words.js";
import { MAX_MOVES, WIN_LENGTH, checkGuess, starsForRound } from "./rules.js";
import { hintFor } from "./hints.js";
import {
  el, buildKeyboard, hidePanel, renderChain, renderCurrentTiles,
  renderEndPanel, renderFeedback, renderGuessTiles, renderHint,
  renderStats, renderTurnLine, showPanel,
} from "./ui.js";

const state = {
  startWord: "CAT",
  current: "CAT",
  chain: ["CAT"],
  used: new Set(["CAT"]),
  acceptedCount: 0,
  score: 0,
  invalidGuesses: 0,
  hintsUsed: 0,
  guess: "",
  grownPositions: new Set(),
  won: false,
  over: false,
  best: 0,
};

function loadBest() {
  try {
    state.best = Number(window.localStorage.getItem("wordsprout-best") ?? 0) || 0;
  } catch {
    state.best = 0;
  }
}

function saveBest() {
  if (state.score <= state.best) return;
  state.best = state.score;
  try {
    window.localStorage.setItem("wordsprout-best", String(state.best));
  } catch {
    // Private mode or no storage: the score still shows this round.
  }
}

// The index of the letter added by a growth word, for the gold tile.
function grownIndex(previous, grown) {
  let j = 0;
  for (let i = 0; i < grown.length; i += 1) {
    if (j < previous.length && grown[i] === previous[j]) {
      j += 1;
    } else {
      return i;
    }
  }
  return grown.length - 1;
}

function renderAll() {
  renderStats(state);
  renderTurnLine(state);
  renderCurrentTiles(state.current, state.grownPositions);
  renderGuessTiles(state.guess, state.current.length + 1);
  renderChain(state);
  // Once the round is over, the guess controls give way to the
  // end panel: nothing left to type.
  el("guess-label").classList.toggle("hidden", state.over);
  el("guess-tiles").classList.toggle("hidden", state.over);
  el("guess-row").classList.toggle("hidden", state.over);
  el("keyboard").classList.toggle("hidden", state.over);
  const input = el("guess-input");
  input.maxLength = state.current.length + 1;
  if (input.value !== state.guess) input.value = state.guess;
}

function setGuess(raw) {
  state.guess = raw.toUpperCase().replace(/[^A-Z]/g, "").slice(0, state.current.length + 1);
  renderAll();
}

function submitGuess() {
  if (state.over) return;
  const result = checkGuess(state.current, state.guess, state.used, state.acceptedCount);
  if (!result.ok) {
    state.invalidGuesses += 1;
    state.guess = "";
    renderFeedback("bad", `✗ ${result.message}`);
    renderAll();
    return;
  }
  const previous = state.current;
  const guess = state.guess.trim().toUpperCase();
  state.used.add(guess);
  state.chain.push(guess);
  state.current = guess;
  state.acceptedCount += 1;
  state.score += result.points;
  state.grownPositions = result.growth ? new Set([grownIndex(previous, guess)]) : new Set();
  state.guess = "";
  renderHint("");

  if (guess.length === WIN_LENGTH) {
    const movesLeft = MAX_MOVES - state.acceptedCount;
    const bonus = 50 + 5 * movesLeft;
    state.score += bonus;
    state.won = true;
    state.over = true;
    state.stars = starsForRound(state.invalidGuesses, state.hintsUsed);
    saveBest();
    renderAll();
    renderFeedback("good", `🌸 ${guess} — the word bloomed! +${result.points} for the word, +${bonus} bloom bonus.`);
    renderEndPanel(state);
    showPanel("end-panel");
    hidePanel("howto-panel");
    return;
  }
  if (state.acceptedCount >= MAX_MOVES) {
    state.over = true;
    state.stars = 0;
    saveBest();
    renderAll();
    renderFeedback("bad", `Out of moves — the word stopped at ${state.current.length} letters.`);
    renderEndPanel(state);
    showPanel("end-panel");
    return;
  }
  renderAll();
  renderFeedback(
    "good",
    result.growth
      ? `🌱 +${result.points}! ${guess} keeps every letter of ${previous} and adds one — now ${guess.length} letters.`
      : `✓ +${result.points}! ${guess} changes one letter of ${previous}.`,
  );
}

function showHint() {
  if (state.over) return;
  const hint = hintFor(state.current, state.acceptedCount, state.used);
  if (!hint) {
    renderHint("No winning chain is left from here — start a new round and grow earlier.");
    renderFeedback("info", "No winning chain is left from this word. A fresh round may sprout better.");
    return;
  }
  state.hintsUsed += 1;
  const growth = hint.length > state.current.length;
  renderHint(
    growth
      ? `💡 Try ${hint} — it keeps every letter of ${state.current} and adds one.`
      : `💡 Try ${hint} — it changes one letter of ${state.current}.`,
  );
  renderFeedback("info", "A hint is showing below. Type it in when you are ready.");
}

function newRound(startWord) {
  const seed = startWord ?? START_WORDS[Math.floor(Math.random() * START_WORDS.length)];
  state.startWord = seed;
  state.current = seed;
  state.chain = [seed];
  state.used = new Set([seed]);
  state.acceptedCount = 0;
  state.score = 0;
  state.invalidGuesses = 0;
  state.hintsUsed = 0;
  state.guess = "";
  state.grownPositions = new Set();
  state.won = false;
  state.over = false;
  state.stars = 0;
  renderHint("");
  hidePanel("end-panel");
  renderAll();
  renderFeedback("info", `A new seed word: ${seed}. Change one letter, or add one letter, to grow it.`);
  el("guess-input").focus();
}

// Screenshot presets: real rounds played through the real rules,
// so the pictures show the game exactly as a player sees it.
const PRESET_PLAY = ["BAT", "BAD", "BAG", "BANG"];
const PRESET_END = ["BAT", "BAD", "BAG", "BAN", "BAR", "BAY", "LAY", "PLAY", "PLAN", "PLANE", "PLANES", "PLANETS"];

function playPreset(words, feedbackText) {
  for (const word of words) {
    const result = checkGuess(state.current, word, state.used, state.acceptedCount);
    if (!result.ok) throw new Error(`Preset word ${word} rejected: ${result.message}`);
    const previous = state.current;
    state.used.add(word);
    state.chain.push(word);
    state.current = word;
    state.acceptedCount += 1;
    state.score += result.points;
    state.grownPositions = result.growth ? new Set([grownIndex(previous, word)]) : new Set();
  }
  state.guess = "";
  renderAll();
  renderFeedback("good", feedbackText);
}

function applyShotPreset() {
  const shot = new URLSearchParams(window.location.search).get("shot");
  if (shot === "play") {
    playPreset(PRESET_PLAY, "🌱 +35! BANG keeps every letter of BAG and adds one — now 4 letters.");
  } else if (shot === "end") {
    playPreset(PRESET_END, "");
    state.won = true;
    state.over = true;
    state.stars = 3;
    state.score += 50;
    renderAll();
    renderEndPanel(state);
    showPanel("end-panel");
    renderFeedback("good", "🌸 PLANETS — the word bloomed! Final score with the bloom bonus.");
  } else if (shot === "start") {
    showPanel("howto-panel");
    renderFeedback("info", "Welcome to Word Sprout! Read how to play, then start growing.");
  }
}

function wireControls() {
  const input = el("guess-input");
  input.addEventListener("input", () => setGuess(input.value));
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submitGuess();
    }
  });
  el("btn-submit").addEventListener("click", submitGuess);
  el("btn-hint").addEventListener("click", showHint);
  el("btn-new").addEventListener("click", () => {
    newRound();
    hidePanel("howto-panel");
  });
  el("btn-howto").addEventListener("click", () => {
    showPanel("howto-panel");
    hidePanel("end-panel");
  });
  el("btn-start").addEventListener("click", () => {
    hidePanel("howto-panel");
    el("guess-input").focus();
  });
  el("btn-again").addEventListener("click", () => {
    newRound(state.startWord);
    hidePanel("howto-panel");
  });
  el("btn-new-seed").addEventListener("click", () => {
    newRound();
    hidePanel("howto-panel");
  });
  buildKeyboard((key) => {
    if (state.over) return;
    if (key === "Enter") submitGuess();
    else if (key === "Backspace") setGuess(state.guess.slice(0, -1));
    else setGuess(state.guess + key);
    el("guess-input").focus();
  });
}

loadBest();
newRound("CAT");
wireControls();
applyShotPreset();
