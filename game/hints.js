// WORD SPROUT — the hint finder.
// Depth-first search over the same word list the game accepts:
// from the current word it finds a chain of legal turns that
// reaches seven letters, never reusing a word already in the
// chain. Dead states are remembered, so the search stays fast
// even though the used-words set travels with every path.
import { WORDS_BY_LENGTH } from "./words.js";
import { changedPositions, isOneLetterGrowth, MAX_MOVES, WIN_LENGTH } from "./rules.js";

function nextWords(currentWord, usedWords) {
  const out = [];
  const same = WORDS_BY_LENGTH[currentWord.length] ?? [];
  for (const word of same) {
    if (usedWords.has(word) || word === currentWord) continue;
    if (changedPositions(currentWord, word).length === 1) out.push(word);
  }
  if (currentWord.length < WIN_LENGTH) {
    const longer = WORDS_BY_LENGTH[currentWord.length + 1] ?? [];
    for (const word of longer) {
      if (usedWords.has(word)) continue;
      if (isOneLetterGrowth(currentWord, word)) out.push(word);
    }
  }
  return out;
}

// The full winning chain from here (not counting the current
// word), or null when the moves left cannot reach seven letters.
export function findWinningChain(currentWord, acceptedCount, usedWords) {
  const dead = new Set();
  const chain = [];

  function search(word, count, used) {
    if (word.length === WIN_LENGTH) return true;
    if (count >= MAX_MOVES) return false;
    if (MAX_MOVES - count < WIN_LENGTH - word.length) return false;
    const key = `${word}|${count}|${[...used].sort().join(",")}`;
    if (dead.has(key)) return false;
    for (const next of nextWords(word, used)) {
      used.add(next);
      chain.push(next);
      if (search(next, count + 1, used)) return true;
      chain.pop();
      used.delete(next);
    }
    dead.add(key);
    return false;
  }

  const used = new Set(usedWords);
  used.add(currentWord);
  return search(currentWord, acceptedCount, used) ? [...chain] : null;
}

// One suggested next word, or null when no winning chain remains.
export function hintFor(currentWord, acceptedCount, usedWords) {
  const chain = findWinningChain(currentWord, acceptedCount, usedWords);
  return chain ? chain[0] : null;
}

export { nextWords };
