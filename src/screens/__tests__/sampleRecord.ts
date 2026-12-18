import { legalActions } from '../../engine/betting';
import { createGame, gameReducer } from '../../engine/reducer';
import { makeRecord } from '../../stats/record';

export /** A real hand played by check-or-call, so the record has genuine events and a replayable seed. */
function sampleRecord() {
  const start = createGame(
    [1, 2, 3].map((n) => ({ id: `p${String(n)}`, name: `P${String(n)}`, stack: 1000 })),
    { small: 5, big: 10 },
    0,
  );
  let g = gameReducer(start, { type: 'START_HAND', seed: 'screen-test' });
  for (let i = 0; i < 300 && g.hand?.status === 'betting'; i++) {
    const seat = g.hand.toAct;
    if (seat === null) break;
    const legal = legalActions(g, seat);
    if (!legal) break;
    g = gameReducer(g, {
      type: 'PLAYER_ACTION',
      seat,
      action: { type: legal.canCheck ? 'check' : 'call' },
    });
  }
  const record = makeRecord(start, g, 'cash', Date.parse('2026-01-01'), 7);
  if (!record) throw new Error('no record');
  return record;
}
