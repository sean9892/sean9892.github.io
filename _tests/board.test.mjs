import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHAPES, createBoard, parseBoard, resizeBoard, pieceCells, fits,
  move, rotate, shuffleBag, seedBoard, spawn, hardDrop, settle
} from '../assets/js/board.mjs';

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

test('resize anchors the left edge and bottom, discarding cropped cells', () => {
  const board = { cols: 4, rows: 3, cells: [
    'I', 0, 0, 'O',
    'S', 'Z', 'J', 'L',
    'T', 'I', 'O', 'S'
  ] };
  const small = resizeBoard(board, 2, 2);
  assert.deepEqual(small.cells, ['S', 'Z', 'T', 'I']);
  assert.deepEqual(resizeBoard(small, 4, 3).cells, [
    0, 0, 0, 0,
    'S', 'Z', 0, 0,
    'T', 'I', 0, 0
  ]);
  assert.equal(board.cells[3], 'O');
});

test('storage rejects malformed, oversized, unknown, and incomplete data', () => {
  const board = createBoard(4, 4);
  board.cells[0] = 'T';
  assert.deepEqual(parseBoard(JSON.stringify(board)), board);
  for (const raw of [null, '', '{', 'null', '[]', 'x'.repeat(100001),
    JSON.stringify({ ...board, cols: 1.5 }),
    JSON.stringify({ cols: 257, rows: 1, cells: [] }),
    JSON.stringify({ cols: 256, rows: 256, cells: [] }),
    JSON.stringify({ ...board, cells: [0] }),
    JSON.stringify({ ...board, cells: Array(16).fill('X') }),
    JSON.stringify({ ...board, cells: Array(16).fill(null) })]) {
    assert.equal(parseBoard(raw), null);
  }
  assert.throws(() => createBoard(100000, 1), RangeError);
  assert.throws(() => createBoard(0, 4), RangeError);
});

test('movement obeys walls, floor, and settled cells without mutation', () => {
  const board = createBoard(6, 8);
  const piece = { type: 'O', rotation: 0, x: -1, y: 0 };
  assert.equal(move(board, piece, -1, 0), null);
  assert.equal(move(board, piece, 0, 1).y, 1);
  board.cells[2 * 6] = 'T';
  assert.equal(move(board, piece, 0, 1), null);
  const landed = hardDrop(board, { ...piece, x: 2 });
  assert.equal(landed.y, 6);
  assert.equal(move(board, landed, 0, 1), null);
  assert.equal(piece.y, 0);
});

test('each shape has four cells and rotates back to its original state', () => {
  const board = createBoard(10, 20);
  for (const type of SHAPES) {
    const original = { type, rotation: 0, x: 3, y: 5 };
    let piece = original;
    for (let i = 0; i < 4; i++) {
      assert.equal(new Set(pieceCells(piece).map(cell => cell.join(','))).size, 4);
      piece = rotate(board, piece, 1);
    }
    assert.deepEqual(piece, original);
    assert.deepEqual(rotate(board, rotate(board, original, -1), 1), original);
  }
});

test('SRS kicks T away from the left wall and up from the floor', () => {
  const board = createBoard(10, 20);
  const wall = { type: 'T', rotation: 1, x: -1, y: 5 };
  assert.ok(fits(board, wall));
  assert.deepEqual(rotate(board, wall, -1), { ...wall, rotation: 0, x: 0 });
  const floor = { type: 'T', rotation: 0, x: 3, y: 18 };
  assert.deepEqual(rotate(board, floor, 1), { ...floor, rotation: 1, x: 2, y: 17 });
});

test('I uses its own SRS wall and floor kicks', () => {
  const board = createBoard(10, 20);
  const wall = { type: 'I', rotation: 1, x: -2, y: 4 };
  assert.ok(fits(board, wall));
  assert.deepEqual(rotate(board, wall, -1), { ...wall, rotation: 0, x: 0 });
  const floor = { type: 'I', rotation: 0, x: 3, y: 18 };
  assert.deepEqual(rotate(board, floor, 1), { ...floor, rotation: 1, x: 4, y: 16 });
});

test('rotation fails when every SRS candidate is obstructed', () => {
  const board = createBoard(10, 20);
  board.cells.fill('O');
  const piece = { type: 'T', rotation: 0, x: 3, y: 5 };
  for (const [x, y] of pieceCells(piece)) board.cells[y * board.cols + x] = 0;
  assert.ok(fits(board, piece));
  assert.equal(rotate(board, piece, 1), null);
  assert.equal(rotate(board, piece, -1), null);
});

test('seven-piece bags contain each shape once without mutating the shape list', () => {
  const original = SHAPES.slice();
  const first = shuffleBag(seeded(42));
  assert.deepEqual(first, shuffleBag(seeded(42)));
  assert.notDeepEqual(first, shuffleBag(seeded(43)));
  const random = seeded(123);
  for (let i = 0; i < 50; i++) {
    const bag = shuffleBag(random);
    assert.equal(bag.length, 7);
    assert.equal(new Set(bag).size, 7);
    assert.deepEqual(bag.slice().sort(), original.slice().sort());
  }
  first.pop();
  assert.deepEqual(SHAPES, original);
});

test('initial piles stay in the lower half with complete pieces and no full rows', () => {
  const started = performance.now();
  for (const [cols, rows] of [[4, 4], [10, 20], [30, 20], [128, 128]]) {
    for (const seed of [1, 42, 719]) {
      const board = seedBoard(cols, rows, seeded(seed));
      const filled = board.cells.filter(Boolean).length;
      assert.deepEqual(parseBoard(JSON.stringify(board)), board);
      assert.ok(filled / board.cells.length >= (cols === 4 ? 0.25 : 0.30));
      assert.ok(filled / board.cells.length <= 0.5);
      assert.ok(board.cells.slice(0, cols * Math.ceil(rows / 2)).every(cell => !cell));
      for (let y = 0; y < rows; y++) assert.ok(board.cells.slice(y * cols, (y + 1) * cols).includes(0));
      for (const type of SHAPES) assert.equal(board.cells.filter(cell => cell === type).length % 4, 0);
      assert.ok(Math.floor(board.cells.findIndex(Boolean) / cols) <= Math.ceil(rows / 2) + 3);
    }
  }
  assert.ok(performance.now() - started < 5000, 'seeding must remain bounded on large boards');
});

test('seeding is deterministic with a seed and leaves empty-board creation unchanged', () => {
  const empty = createBoard(30, 20);
  assert.deepEqual(seedBoard(30, 20, seeded(42)), seedBoard(30, 20, seeded(42)));
  assert.notDeepEqual(seedBoard(30, 20, seeded(42)), seedBoard(30, 20, seeded(43)));
  assert.ok(empty.cells.every(cell => cell === 0));
  assert.deepEqual(createBoard(30, 20), empty);
});

test('spawn uses the chosen shape and randomizes orientation and fitting column', () => {
  const board = createBoard(10, 20);
  const values = [0.99, 0.99];
  const piece = spawn(board, 'T', () => values.shift());
  assert.equal(piece.type, 'T');
  assert.equal(piece.rotation, 3);
  assert.equal(Math.max(...pieceCells(piece).map(([x]) => x)), 9);
  assert.equal(Math.min(...pieceCells(piece).map(([, y]) => y)), 0);
  assert.ok(fits(board, piece));
  assert.ok(board.cells.every(cell => cell === 0));
  board.cells.fill('O');
  assert.equal(spawn(board, 'I', () => 0), null);
  assert.equal(spawn(createBoard(1, 1), 'I', () => 0), null);
});

test('settling clears multiple rows and moves remaining cells downward', () => {
  const board = createBoard(4, 4);
  board.cells[4] = 'T';
  board.cells[10] = board.cells[11] = board.cells[14] = board.cells[15] = 'J';
  const result = settle(board, { type: 'O', rotation: 0, x: -1, y: 2 });
  assert.equal(result.cleared, 2);
  assert.equal(result.toppedOut, false);
  assert.deepEqual(result.board.cells, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'T', 0, 0, 0]);
  assert.equal(board.cells[8], 0);
});

test('topout and invalid overlap do not overwrite settled cells', () => {
  const board = createBoard(6, 8);
  const high = { type: 'T', rotation: 0, x: 1, y: -1 };
  assert.equal(settle(board, high).toppedOut, true);
  board.cells[2] = 'O';
  const overlap = settle(board, { ...high, y: 0 });
  assert.equal(overlap.toppedOut, true);
  assert.equal(overlap.board, board);
  assert.equal(board.cells[2], 'O');
});
