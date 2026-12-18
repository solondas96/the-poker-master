import { describe, expect, it } from 'vitest';
import { gameReducer, createGame } from '../../engine/reducer';
import { LESSONS, TUTORIAL_CONFIG } from '../lessons';

function startLesson(seed: string) {
  const start = createGame(
    [
      { id: 'hero', name: 'You', stack: 1000 },
      { id: 'bot', name: 'Ruth', stack: 1000 },
    ],
    TUTORIAL_CONFIG.blinds,
    0,
  );
  return gameReducer(start, { type: 'START_HAND', seed });
}

describe('tutorial lessons', () => {
  it('has five lessons with unique ids', () => {
    expect(LESSONS).toHaveLength(5);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(5);
  });

  it('gives advice to the hero on the first decision in the heads-up deal', () => {
    for (const lesson of LESSONS.slice(0, 4)) {
      const game = startLesson(lesson.seed);
      expect(game.hand?.toAct).toBe(0);
      const text = lesson.advice(game);
      expect(text, lesson.id).not.toBeNull();
    }
  });

  it('describes the starting hand with a score in the advice', () => {
    const game = startLesson(LESSONS[1]?.seed ?? '');
    expect(LESSONS[1]?.advice(game)).toMatch(/Starting hand score \d+/);
  });

  it('explains pot odds as a percentage when there is a bet to call', () => {
    const game = startLesson(LESSONS[2]?.seed ?? '');
    expect(LESSONS[2]?.advice(game)).toMatch(/break even/);
  });
});
