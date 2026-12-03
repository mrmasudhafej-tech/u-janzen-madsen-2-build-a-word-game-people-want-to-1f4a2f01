// WORD SPROUT — everything the player sees, drawn from state.
// ui.js never decides a rule: it renders tiles, stats, the chain,
// the keyboard and the panels, and hands clicks and keys back
// to main.js through the callbacks it is given.
import { MAX_MOVES, WIN_LENGTH } from "./rules.js";

const STAGES = [
  { length: 3, icon: "🌱" },
  { length: 4, icon: "🌿" },
  { length: 5, icon: "🌾" },
  { length: 6, icon: "🌻" },
  { length: 7, icon: "🌸" },
];

export function el(id) {
  return document.getElementById(id);
}

export function renderGrowthTrack(currentLength) {
  const track = el("growth-track");
  track.innerHTML = "";
  STAGES.forEach((stage, i) => {
    const span = document.createElement("span");
    span.className = "step" + (currentLength >= stage.length ? " on" : "");
    span.textContent = stage.icon;
    span.title = `${stage.length} letters`;
    track.appendChild(span);
    if (i < STAGES.length - 1) {
      const arrow = document.createElement("span");
      arrow.className = "arrow";
      arrow.textContent = "→";
      track.appendChild(arrow);
    }
  });
}

export function renderCurrentTiles(word, grownPositions) {
  const box = el("current-tiles");
  box.innerHTML = "";
  [...word].forEach((letter, i) => {
    const tile = document.createElement("div");
    tile.className = "tile" + (grownPositions.has(i) ? " grown" : "");
    tile.textContent = letter;
    box.appendChild(tile);
  });
}

// The guess preview: typed letters as tiles, empty slots dashed.
export function renderGuessTiles(guess, targetLength) {
  const box = el("guess-tiles");
  box.innerHTML = "";
  for (let i = 0; i < targetLength; i += 1) {
    const tile = document.createElement("div");
    if (i < guess.length) {
      tile.className = "tile guess-tile";
      tile.textContent = guess[i];
    } else {
      tile.className = "tile empty-tile";
      tile.textContent = "·";
    }
    box.appendChild(tile);
  }
}

export function renderStats(state) {
  el("stat-score").textContent = String(state.score);
  el("stat-moves").textContent = String(MAX_MOVES - state.acceptedCount);
  el("stat-words").textContent = String(state.acceptedCount);
  renderGrowthTrack(state.current.length);
}

export function renderTurnLine(state) {
  if (state.over && state.won) {
    el("turn-line").innerHTML = `The word has <strong>bloomed</strong>! Play again with the same seed, or try a new seed word.`;
  } else if (state.over) {
    el("turn-line").innerHTML = `Out of moves — the word stopped at <strong>${state.current.length} letters</strong>. Try growing earlier next time.`;
  } else {
    const movesLeft = MAX_MOVES - state.acceptedCount;
    el("turn-line").innerHTML =
      `Change <strong>one letter</strong> of <strong>${state.current}</strong>, or ` +
      `add <strong>one letter</strong> to grow it. ` +
      `Reach <strong>${WIN_LENGTH} letters</strong> in <strong>${movesLeft}</strong> move${movesLeft === 1 ? "" : "s"}.`;
  }
  el("board-title").textContent = `Your word — ${state.current.length} letters`;
}

export function renderChain(state) {
  const box = el("chain-chips");
  box.innerHTML = "";
  state.chain.forEach((word, i) => {
    if (i > 0) {
      const arrow = document.createElement("span");
      arrow.className = "chain-arrow";
      arrow.textContent = "→";
      box.appendChild(arrow);
    }
    const chip = document.createElement("span");
    const prev = i === 0 ? null : state.chain[i - 1];
    chip.className = "chip" + (i === 0 ? " seed-chip" : "") + (prev && word.length > prev.length ? " growth-chip" : "");
    chip.textContent = word;
    box.appendChild(chip);
  });
}

export function renderFeedback(kind, text) {
  const box = el("feedback");
  box.className = `feedback ${kind}`;
  box.textContent = text;
  el("status-line").textContent = text;
}

export function renderHint(text) {
  const line = el("hint-line");
  if (text) {
    line.textContent = text;
    line.classList.remove("hidden");
  } else {
    line.textContent = "";
    line.classList.add("hidden");
  }
}

// The on-screen keyboard: three letter rows plus Enter and delete.
export function buildKeyboard(onKey) {
  const board = el("keyboard");
  board.innerHTML = "";
  const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  rows.forEach((row, rowIndex) => {
    const rowEl = document.createElement("div");
    rowEl.className = "key-row";
    if (rowIndex === rows.length - 1) {
      const enter = document.createElement("button");
      enter.type = "button";
      enter.className = "key wide";
      enter.textContent = "⏎ Enter";
      enter.addEventListener("click", () => onKey("Enter"));
      rowEl.appendChild(enter);
    }
    for (const letter of row) {
      const key = document.createElement("button");
      key.type = "button";
      key.className = "key";
      key.textContent = letter;
      key.setAttribute("aria-label", `Letter ${letter}`);
      key.addEventListener("click", () => onKey(letter));
      rowEl.appendChild(key);
    }
    if (rowIndex === rows.length - 1) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "key wide";
      del.textContent = "← Delete";
      del.addEventListener("click", () => onKey("Backspace"));
      rowEl.appendChild(del);
    }
    board.appendChild(rowEl);
  });
}

export function showPanel(id) {
  el(id).classList.remove("hidden");
}

export function hidePanel(id) {
  el(id).classList.add("hidden");
}

export function renderEndPanel(state) {
  el("end-title").textContent = state.won
    ? `🌸 Your word bloomed: ${state.current}!`
    : `The sprout stopped at ${state.current.length} letters`;
  el("end-stars").textContent = state.won ? "★".repeat(state.stars) + "☆".repeat(3 - state.stars) : "☆☆☆";
  el("end-score").textContent = `Final score: ${state.score} · ${state.acceptedCount} words grown`;
  el("end-detail").textContent = state.won
    ? `Chain: ${state.chain.join(" → ")}. A clean round with no wrong guesses and no hints earns three stars.`
    : `Chain: ${state.chain.join(" → ")}. The seed word was ${state.chain[0]} — try growing earlier next time, or take a hint.`;
}
