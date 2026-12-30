import assert from 'node:assert/strict';
import test from 'node:test';
import { loadHighScores, recordHighScore } from '../src/ui/high-scores.js';

function createStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('high scores stay hidden until a mode has a game-over record', () => {
  const storage = createStorage();

  assert.deepEqual(loadHighScores(storage), {});
  assert.equal(recordHighScore('real', 0, storage), 0);
  assert.deepEqual(loadHighScores(storage), { real: 0 });
  assert.throws(() => recordHighScore('practice', 0, storage), /Unknown game mode/);
});

test('high scores are kept independently per mode and only increase', () => {
  const storage = createStorage();

  assert.equal(recordHighScore('real', 300, storage), 300);
  assert.equal(recordHighScore('real', 200, storage), 300);
  assert.equal(recordHighScore('endless', 500, storage), 500);
  assert.deepEqual(loadHighScores(storage), { real: 300, endless: 500 });
});
