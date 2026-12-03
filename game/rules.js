// WORD SPROUT — the rules of the word chain.
// A round starts at three letters. On every turn the player may
// either change exactly one letter of the current word, or ADD
// one letter anywhere to grow it. Reaching seven letters within
// twelve accepted words wins the round. Growing early is the
// strategy: a longer word is harder to change, but every growth
// earns a bonus, and only growth can win.
import { WORD_SET } from "./words.js";

export const MAX_MOVES = 12;
export const WIN_LENGTH = 7;
export const START_LENGTH = 3;

// The word with one letter removed equals the current word:
// the new word keeps every old letter, in order, plus one more.
export function isOneLetterGrowth(currentWord, guess) {
  if (guess.length !== currentWord.length + 1) return false;
  let skipped = false;
  let j = 0;
  for (let i = 0; i < guess.length; i += 1) {
    if (j < currentWord.length && guess[i] === currentWord[j]) {
      j += 1;
    } else if (!skipped) {
      skipped = true;
    } else {
      return false;
    }
  }
  return skipped && j === currentWord.length;
}

// Same length, exactly one letter different.
export function changedPositions(currentWord, guess) {
  const changed = [];
  for (let i = 0; i < currentWord.length; i += 1) {
    if (currentWord[i] !== guess[i]) changed.push(i);
  }
  return changed;
}

const RARE_BONUS = { Q: 6, Z: 6, J: 5, X: 5, K: 3, F: 2, H: 2, V: 2, W: 2, Y: 2 };

export function scoreGuess(guess, growth) {
  let bonus = 0;
  for (const letter of guess) bonus += RARE_BONUS[letter] ?? 0;
  return 10 + bonus + (growth ? 25 : 0);
}

// Judge one typed guess. Returns { ok, code, message, growth, points }.
// Invalid guesses never cost a move; only accepted words do.
export function checkGuess(currentWord, rawGuess, usedWords, _acceptedCount) {
  const guess = rawGuess.trim().toUpperCase();
  if (guess.length === 0) {
    return { ok: false, code: "empty", message: "Type a word first, then press Enter." };
  }
  if (guess.length !== currentWord.length && guess.length !== currentWord.length + 1) {
    return {
      ok: false,
      code: "length",
      message: `From ${currentWord} you may change one letter (${currentWord.length} letters) or add one letter (${currentWord.length + 1} letters).`,
    };
  }
  if (!WORD_SET.has(guess)) {
    return {
      ok: false,
      code: "not-in-list",
      message: `${guess} is not in this garden's word list — try another word.`,
    };
  }
  if (usedWords.has(guess) || guess === currentWord) {
    return { ok: false, code: "repeat", message: `${guess} is already in your chain — grow a fresh word.` };
  }
  const growth = guess.length === currentWord.length + 1;
  if (growth) {
    if (!isOneLetterGrowth(currentWord, guess)) {
      return {
        ok: false,
        code: "not-growth",
        message: `A grown word keeps every letter of ${currentWord}, in order, plus one new letter.`,
      };
    }
  } else if (changedPositions(currentWord, guess).length !== 1) {
    return {
      ok: false,
      code: "too-many-changes",
      message: `Change exactly ONE letter of ${currentWord}. ${guess} changes more than one.`,
    };
  }
  return { ok: true, code: "ok", growth, points: scoreGuess(guess, growth), message: "" };
}

// Stars for a won round: a clean round with no wrong guesses
// and no hints earns three.
export function starsForRound(invalidGuesses, hintsUsed) {
  if (invalidGuesses === 0 && hintsUsed === 0) return 3;
  if (invalidGuesses <= 3 && hintsUsed <= 1) return 2;
  return 1;
}
