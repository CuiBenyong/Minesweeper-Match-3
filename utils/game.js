/**
 * 扫雷连连看 - 游戏核心引擎
 *
 * 游戏规则：
 * 1. 棋盘上每个格子初始为隐藏状态
 * 2. 点击格子可翻开，显示图案或地雷
 * 3. 翻开两个相同图案的格子，若能通过不超过2次转弯的路径连接，则消除
 * 4. 格子周围的数字提示附近地雷数（扫雷逻辑）
 * 5. 踩到地雷失去一条命
 * 6. 消除所有配对方块即为过关
 */

// 图案符号表 - 用emoji作为方块图案
const TILE_ICONS = ['🍎', '🍊', '🍋', '🍇', '🍉', '🍓', '🫐', '🍑', '🥝', '🍒'];

/**
 * 生成游戏棋盘
 * @param {number} rows 行数
 * @param {number} cols 列数
 * @param {number} mineCount 地雷数
 * @param {number} tileTypes 图案种类数
 * @returns {object} 棋盘数据
 */
function generateBoard(rows, cols, mineCount, tileTypes) {
  const totalCells = rows * cols;
  const nonMineCells = totalCells - mineCount;

  // 确保非雷格子数量为偶数（用于配对）
  let actualMines = mineCount;
  if (nonMineCells % 2 !== 0) {
    actualMines = mineCount + 1;
  }
  const pairCells = totalCells - actualMines;
  const pairCount = pairCells / 2;

  // 生成配对图案
  const tiles = [];
  for (let i = 0; i < pairCount; i++) {
    const type = i % tileTypes;
    tiles.push(type);
    tiles.push(type);
  }

  // 添加地雷标记(-1表示地雷)
  for (let i = 0; i < actualMines; i++) {
    tiles.push(-1);
  }

  // 随机打乱
  shuffle(tiles);

  // 构建棋盘
  const board = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      row.push({
        row: r,
        col: c,
        type: tiles[idx],       // -1 = 地雷, 0~N = 图案类型
        icon: tiles[idx] >= 0 ? TILE_ICONS[tiles[idx]] : '💣',
        revealed: false,        // 是否已翻开
        matched: false,         // 是否已消除
        flagged: false,         // 是否标记为地雷
        mineCount: 0,           // 周围地雷数
        selected: false         // 是否被选中
      });
    }
    board.push(row);
  }

  // 计算每个格子周围的地雷数
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].type === -1) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].type === -1) {
            count++;
          }
        }
      }
      board[r][c].mineCount = count;
    }
  }

  return {
    board,
    rows,
    cols,
    totalPairs: pairCount,
    matchedPairs: 0,
    mineCount: actualMines
  };
}

/**
 * Fisher-Yates 洗牌算法
 */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 检查两个格子之间是否可以连线消除
 * 连连看规则：路径最多包含2个拐点（即最多3段直线）
 *
 * @param {Array} board 棋盘
 * @param {number} rows 行数
 * @param {number} cols 列数
 * @param {object} cell1 格子1 {row, col}
 * @param {object} cell2 格子2 {row, col}
 * @returns {Array|null} 连线路径点数组，或null表示无法连接
 */
function findPath(board, rows, cols, cell1, cell2) {
  if (cell1.row === cell2.row && cell1.col === cell2.col) return null;
  if (board[cell1.row][cell1.col].type !== board[cell2.row][cell2.col].type) return null;

  // 尝试0转弯（直线连接）
  const path0 = tryDirectConnect(board, rows, cols, cell1, cell2);
  if (path0) return path0;

  // 尝试1转弯连接
  const path1 = tryOneCorner(board, rows, cols, cell1, cell2);
  if (path1) return path1;

  // 尝试2转弯连接
  const path2 = tryTwoCorners(board, rows, cols, cell1, cell2);
  if (path2) return path2;

  return null;
}

/**
 * 检查一条直线上两点之间是否畅通（不含端点）
 */
function isLineClear(board, rows, cols, r1, c1, r2, c2) {
  if (r1 === r2) {
    // 水平线
    const minC = Math.min(c1, c2);
    const maxC = Math.max(c1, c2);
    for (let c = minC + 1; c < maxC; c++) {
      if (!isCellPassable(board, rows, cols, r1, c)) return false;
    }
    return true;
  }
  if (c1 === c2) {
    // 垂直线
    const minR = Math.min(r1, r2);
    const maxR = Math.max(r1, r2);
    for (let r = minR + 1; r < maxR; r++) {
      if (!isCellPassable(board, rows, cols, r, c1)) return false;
    }
    return true;
  }
  return false;
}

/**
 * 判断格子是否可通过（已消除或在棋盘外的虚拟边界）
 */
function isCellPassable(board, rows, cols, r, c) {
  // 棋盘外视为可通过（边缘连接）
  if (r < 0 || r >= rows || c < 0 || c >= cols) return true;
  // 已消除的格子可通过
  return board[r][c].matched;
}

/**
 * 判断一个点是否可以作为路径上的节点（可通过或是端点）
 */
function isPointPassable(board, rows, cols, r, c, cell1, cell2) {
  if ((r === cell1.row && c === cell1.col) || (r === cell2.row && c === cell2.col)) return true;
  return isCellPassable(board, rows, cols, r, c);
}

/**
 * 直线连接（0转弯）
 */
function tryDirectConnect(board, rows, cols, cell1, cell2) {
  if (cell1.row === cell2.row || cell1.col === cell2.col) {
    if (isLineClear(board, rows, cols, cell1.row, cell1.col, cell2.row, cell2.col)) {
      return [{ r: cell1.row, c: cell1.col }, { r: cell2.row, c: cell2.col }];
    }
  }
  return null;
}

/**
 * 1转弯连接
 */
function tryOneCorner(board, rows, cols, cell1, cell2) {
  // 尝试两个可能的拐角点
  const corners = [
    { r: cell1.row, c: cell2.col },
    { r: cell2.row, c: cell1.col }
  ];

  for (const corner of corners) {
    if (isPointPassable(board, rows, cols, corner.r, corner.c, cell1, cell2) &&
      isLineClear(board, rows, cols, cell1.row, cell1.col, corner.r, corner.c) &&
      isLineClear(board, rows, cols, corner.r, corner.c, cell2.row, cell2.col)) {
      return [
        { r: cell1.row, c: cell1.col },
        corner,
        { r: cell2.row, c: cell2.col }
      ];
    }
  }
  return null;
}

/**
 * 2转弯连接
 */
function tryTwoCorners(board, rows, cols, cell1, cell2) {
  // 水平扫描线
  for (let r = -1; r <= rows; r++) {
    const corner1 = { r: r, c: cell1.col };
    const corner2 = { r: r, c: cell2.col };
    if (isPointPassable(board, rows, cols, corner1.r, corner1.c, cell1, cell2) &&
      isPointPassable(board, rows, cols, corner2.r, corner2.c, cell1, cell2) &&
      isLineClear(board, rows, cols, cell1.row, cell1.col, corner1.r, corner1.c) &&
      isLineClear(board, rows, cols, corner1.r, corner1.c, corner2.r, corner2.c) &&
      isLineClear(board, rows, cols, corner2.r, corner2.c, cell2.row, cell2.col)) {
      const path = [{ r: cell1.row, c: cell1.col }];
      if (corner1.r !== cell1.row || corner1.c !== cell1.col) path.push(corner1);
      if (corner2.r !== corner1.r || corner2.c !== corner1.c) path.push(corner2);
      path.push({ r: cell2.row, c: cell2.col });
      return path;
    }
  }

  // 垂直扫描线
  for (let c = -1; c <= cols; c++) {
    const corner1 = { r: cell1.row, c: c };
    const corner2 = { r: cell2.row, c: c };
    if (isPointPassable(board, rows, cols, corner1.r, corner1.c, cell1, cell2) &&
      isPointPassable(board, rows, cols, corner2.r, corner2.c, cell1, cell2) &&
      isLineClear(board, rows, cols, cell1.row, cell1.col, corner1.r, corner1.c) &&
      isLineClear(board, rows, cols, corner1.r, corner1.c, corner2.r, corner2.c) &&
      isLineClear(board, rows, cols, corner2.r, corner2.c, cell2.row, cell2.col)) {
      const path = [{ r: cell1.row, c: cell1.col }];
      if (corner1.r !== cell1.row || corner1.c !== cell1.col) path.push(corner1);
      if (corner2.r !== corner1.r || corner2.c !== corner1.c) path.push(corner2);
      path.push({ r: cell2.row, c: cell2.col });
      return path;
    }
  }

  return null;
}

/**
 * 检查棋盘上是否还有可消除的配对
 */
function hasAvailableMatch(board, rows, cols) {
  const revealed = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].revealed && !board[r][c].matched && board[r][c].type >= 0) {
        revealed.push(board[r][c]);
      }
    }
  }

  for (let i = 0; i < revealed.length; i++) {
    for (let j = i + 1; j < revealed.length; j++) {
      if (revealed[i].type === revealed[j].type) {
        const path = findPath(board, rows, cols, revealed[i], revealed[j]);
        if (path) return true;
      }
    }
  }
  return false;
}

/**
 * 提示功能：找到一对可消除的方块
 */
function findHint(board, rows, cols) {
  const revealed = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].revealed && !board[r][c].matched && board[r][c].type >= 0) {
        revealed.push(board[r][c]);
      }
    }
  }

  for (let i = 0; i < revealed.length; i++) {
    for (let j = i + 1; j < revealed.length; j++) {
      if (revealed[i].type === revealed[j].type) {
        const path = findPath(board, rows, cols, revealed[i], revealed[j]);
        if (path) {
          return { cell1: revealed[i], cell2: revealed[j], path };
        }
      }
    }
  }
  return null;
}

module.exports = {
  generateBoard,
  findPath,
  hasAvailableMatch,
  findHint,
  TILE_ICONS
};
