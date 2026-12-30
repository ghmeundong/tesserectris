const GAME_MODES = ['real', 'endless'];
const STORAGE_KEY_PREFIX = 'tesserectris.high-score.';

function getStorageKey(mode) {
  if (!GAME_MODES.includes(mode)) {
    throw new RangeError(`Unknown game mode: ${mode}`);
  }
  return `${STORAGE_KEY_PREFIX}${mode}`;
}

function readHighScore(mode, storage) {
  const stored = storage.getItem(getStorageKey(mode));
  if (stored === null) {
    return null;
  }

  const score = Number(stored);
  if (!Number.isSafeInteger(score) || score < 0) {
    throw new Error(`Invalid saved high score for ${mode}.`);
  }
  return score;
}

export function loadHighScores(storage = globalThis.localStorage) {
  const highScores = {};
  for (const mode of GAME_MODES) {
    const score = readHighScore(mode, storage);
    if (score !== null) {
      highScores[mode] = score;
    }
  }
  return highScores;
}

export function recordHighScore(mode, score, storage = globalThis.localStorage) {
  if (!Number.isSafeInteger(score) || score < 0) {
    throw new RangeError('High score must be a non-negative integer.');
  }

  const previous = readHighScore(mode, storage);
  const highest = previous === null ? score : Math.max(previous, score);
  if (highest !== previous) {
    storage.setItem(getStorageKey(mode), String(highest));
  }
  return highest;
}
