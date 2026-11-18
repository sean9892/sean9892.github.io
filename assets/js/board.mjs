export const SHAPES = ['I', 'O', 'S', 'Z', 'J', 'L', 'T'];

const initialCells = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]]
};

const orientations = Object.fromEntries(SHAPES.map(type => {
  const states = [initialCells[type]];
  for (let turn = 1; turn < 4; turn++) {
    states.push(type === 'O' ? states[0] : states[turn - 1].map(([x, y]) => [
      (type === 'I' ? 3 : 2) - y, x
    ]));
  }
  return [type, states];
}));

// SRS quarter-turn kicks, with positive y pointing down the screen.
const kicks = {
  '01': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '10': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '12': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '21': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '23': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '32': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '30': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '03': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
};
const iKicks = {
  '01': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '10': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '12': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '21': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '23': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '32': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '30': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '03': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
};

function validSize(cols, rows) {
  return Number.isInteger(cols) && Number.isInteger(rows) &&
    cols > 0 && rows > 0 && cols <= 256 && rows <= 256 && cols * rows <= 16384;
}

export function createBoard(cols, rows) {
  if (!validSize(cols, rows)) throw new RangeError('Invalid board dimensions');
  return { cols, rows, cells: Array(cols * rows).fill(0) };
}

export function parseBoard(raw) {
  if (typeof raw !== 'string' || raw.length > 100000) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || !validSize(value.cols, value.rows) || !Array.isArray(value.cells) ||
        value.cells.length !== value.cols * value.rows ||
        !value.cells.every(cell => cell === 0 || SHAPES.includes(cell))) return null;
    return { cols: value.cols, rows: value.rows, cells: value.cells };
  } catch {
    return null;
  }
}

export function resizeBoard(board, cols, rows) {
  const resized = createBoard(cols, rows);
  for (let bottom = 0; bottom < Math.min(rows, board.rows); bottom++) {
    for (let x = 0; x < Math.min(cols, board.cols); x++) {
      resized.cells[(rows - 1 - bottom) * cols + x] =
        board.cells[(board.rows - 1 - bottom) * board.cols + x];
    }
  }
  return resized;
}

export function pieceCells(piece) {
  return orientations[piece.type][piece.rotation].map(([x, y]) => [x + piece.x, y + piece.y]);
}

export function fits(board, piece) {
  return pieceCells(piece).every(([x, y]) => x >= 0 && x < board.cols && y < board.rows &&
    (y < 0 || board.cells[y * board.cols + x] === 0));
}

export function move(board, piece, dx, dy) {
  const moved = { ...piece, x: piece.x + dx, y: piece.y + dy };
  return fits(board, moved) ? moved : null;
}

export function rotate(board, piece, direction) {
  const rotation = (piece.rotation + direction + 4) % 4;
  const offsets = piece.type === 'O' ? [[0, 0]] :
    (piece.type === 'I' ? iKicks : kicks)[`${piece.rotation}${rotation}`];
  for (const [dx, dy] of offsets) {
    const rotated = { ...piece, rotation, x: piece.x + dx, y: piece.y + dy };
    if (fits(board, rotated)) return rotated;
  }
  return null;
}

export function shuffleBag(random = Math.random) {
  const bag = SHAPES.slice();
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function seedBoard(cols, rows, random = Math.random) {
  const board = createBoard(cols, rows);
  const top = Math.ceil(rows / 2);
  const skyline = Array(cols).fill(rows);
  const rowCounts = Array(rows).fill(0);
  const maxPieces = Math.floor(cols * (rows - top) / 4);
  let bag = [], placed = 0, misses = 0;
  while (placed < maxPieces && misses < 7) {
    if (!bag.length) bag = shuffleBag(random);
    const type = bag.pop();
    let best = null, bestScore = -Infinity, ties = 0;
    for (const cells of orientations[type]) {
      const minX = Math.min(...cells.map(([x]) => x));
      const maxX = Math.max(...cells.map(([x]) => x));
      const minY = Math.min(...cells.map(([, y]) => y));
      const rowAdds = new Map();
      for (const [, y] of cells) rowAdds.set(y, (rowAdds.get(y) || 0) + 1);
      const addedRows = [...rowAdds];
      const sumY = cells.reduce((sum, [, y]) => sum + y, 0);
      for (let x = -minX; x < cols - maxX; x++) {
        let y = rows;
        for (const [dx, dy] of cells) y = Math.min(y, skyline[x + dx] - dy - 1);
        if (y + minY < top) continue;
        // Leave incomplete rows so the next ordinary lock cannot clear the initial pile.
        if (addedRows.some(([dy, count]) => rowCounts[y + dy] + count === cols)) continue;
        const score = 4 * y + sumY;
        if (score < bestScore) continue;
        if (score > bestScore) { bestScore = score; ties = 0; }
        if (random() < 1 / ++ties) best = { cells, x, y };
      }
    }
    if (!best) { misses++; continue; }
    for (const [dx, dy] of best.cells) {
      const x = best.x + dx, y = best.y + dy;
      board.cells[y * cols + x] = type;
      skyline[x] = Math.min(skyline[x], y);
      rowCounts[y]++;
    }
    placed++;
    misses = 0;
  }
  return board;
}

export function spawn(board, type, random = Math.random) {
  const rotation = Math.floor(random() * 4);
  const cells = orientations[type][rotation];
  const minX = Math.min(...cells.map(([x]) => x));
  const maxX = Math.max(...cells.map(([x]) => x));
  if (maxX - minX >= board.cols) return null;
  const piece = {
    type, rotation,
    x: Math.floor(random() * (board.cols - maxX + minX)) - minX,
    y: -Math.min(...cells.map(([, y]) => y))
  };
  return fits(board, piece) ? piece : null;
}

export function hardDrop(board, piece) {
  let landed = piece;
  let next;
  while ((next = move(board, landed, 0, 1))) landed = next;
  return landed;
}

export function settle(board, piece) {
  const cells = pieceCells(piece);
  if (!fits(board, piece) || cells.some(([, y]) => y < 0)) {
    return { board, cleared: 0, toppedOut: true };
  }
  const next = { ...board, cells: board.cells.slice() };
  for (const [x, y] of cells) next.cells[y * board.cols + x] = piece.type;
  const remaining = [];
  for (let y = 0; y < board.rows; y++) {
    const row = next.cells.slice(y * board.cols, (y + 1) * board.cols);
    if (row.includes(0)) remaining.push(...row);
  }
  const cleared = (next.cells.length - remaining.length) / board.cols;
  next.cells = Array(cleared * board.cols).fill(0).concat(remaining);
  return { board: next, cleared, toppedOut: false };
}
