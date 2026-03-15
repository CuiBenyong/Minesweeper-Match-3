/**
 * 扫雷连连看 - 游戏引擎
 * 处理棋盘生成、连连看路径检测、配对逻辑
 */

/**
 * 生成棋盘
 * @param {Object} config - 关卡配置
 * @returns {Array} 二维数组棋盘
 */
function generateBoard(config) {
  const { rows, cols, tileTypes, mines } = config;
  const totalCells = rows * cols;
  const mineCount = Math.min(mines, totalCells - 2);

  // 可用格子数（去掉地雷）需要是偶数（用于配对）
  let pairSlots = totalCells - mineCount;
  if (pairSlots % 2 !== 0) {
    pairSlots -= 1; // 多留一个空格
  }
  const pairCount = pairSlots / 2;

  // 生成配对数字
  const pairs = [];
  for (let i = 0; i < pairCount; i++) {
    const type = (i % tileTypes) + 1;
    pairs.push(type, type);
  }

  // 添加地雷标记 (-1)
  const allCells = [...pairs];
  for (let i = 0; i < mineCount; i++) {
    allCells.push(-1);
  }
  // 如果还有空位，补空格 (0)
  while (allCells.length < totalCells) {
    allCells.push(0);
  }

  // 洗牌
  shuffle(allCells);

  // 转为二维数组
  const board = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const value = allCells[r * cols + c];
      row.push({
        row: r,
        col: c,
        value: value,         // -1=地雷, 0=空, 1-12=数字
        revealed: false,       // 是否已翻开
        matched: false,        // 是否已配对消除
        flagged: false,        // 是否标记为地雷
        selected: false        // 是否被选中
      });
    }
    board.push(row);
  }

  return board;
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
 * 连连看路径检测 - 检查两个格子之间是否可以用最多2个拐角的路径连接
 * @param {Array} board - 棋盘
 * @param {Object} cellA - 起点 {row, col}
 * @param {Object} cellB - 终点 {row, col}
 * @param {number} rows - 行数
 * @param {number} cols - 列数
 * @returns {Array|null} 路径点数组 或 null（不可连接）
 */
function findPath(board, cellA, cellB, rows, cols) {
  if (cellA.row === cellB.row && cellA.col === cellB.col) return null;

  // 检查格子是否可通行（已消除或为起终点）
  function isPassable(r, c) {
    if (r < -1 || r > rows || c < -1 || c > cols) return false;
    // 棋盘外围是可通行的（虚拟边界）
    if (r === -1 || r === rows || c === -1 || c === cols) return true;
    const cell = board[r][c];
    if (cell.matched) return true;
    if ((r === cellA.row && c === cellA.col) || (r === cellB.row && c === cellB.col)) return true;
    return false;
  }

  // 尝试直线连接（0个拐角）
  const directPath = tryDirectConnect(cellA, cellB, isPassable);
  if (directPath) return directPath;

  // 尝试1个拐角连接
  const oneCornerPath = tryOneCornerConnect(cellA, cellB, isPassable);
  if (oneCornerPath) return oneCornerPath;

  // 尝试2个拐角连接
  const twoCornerPath = tryTwoCornerConnect(cellA, cellB, isPassable, rows, cols);
  if (twoCornerPath) return twoCornerPath;

  return null;
}

/**
 * 直线连接检测
 */
function tryDirectConnect(a, b, isPassable) {
  if (a.row === b.row) {
    const minC = Math.min(a.col, b.col);
    const maxC = Math.max(a.col, b.col);
    for (let c = minC + 1; c < maxC; c++) {
      if (!isPassable(a.row, c)) return null;
    }
    return [{ row: a.row, col: a.col }, { row: b.row, col: b.col }];
  }
  if (a.col === b.col) {
    const minR = Math.min(a.row, b.row);
    const maxR = Math.max(a.row, b.row);
    for (let r = minR + 1; r < maxR; r++) {
      if (!isPassable(r, a.col)) return null;
    }
    return [{ row: a.row, col: a.col }, { row: b.row, col: b.col }];
  }
  return null;
}

/**
 * 一个拐角连接检测
 */
function tryOneCornerConnect(a, b, isPassable) {
  // 拐角点1: (a.row, b.col)
  const corner1 = { row: a.row, col: b.col };
  if (isPassable(corner1.row, corner1.col)) {
    const path1a = tryDirectConnect(a, corner1, isPassable);
    const path1b = tryDirectConnect(corner1, b, isPassable);
    if (path1a && path1b) {
      return [{ row: a.row, col: a.col }, corner1, { row: b.row, col: b.col }];
    }
  }

  // 拐角点2: (b.row, a.col)
  const corner2 = { row: b.row, col: a.col };
  if (isPassable(corner2.row, corner2.col)) {
    const path2a = tryDirectConnect(a, corner2, isPassable);
    const path2b = tryDirectConnect(corner2, b, isPassable);
    if (path2a && path2b) {
      return [{ row: a.row, col: a.col }, corner2, { row: b.row, col: b.col }];
    }
  }

  return null;
}

/**
 * 两个拐角连接检测
 */
function tryTwoCornerConnect(a, b, isPassable, rows, cols) {
  // 水平扫描线
  for (let r = -1; r <= rows; r++) {
    if (isPassable(r, a.col) && isPassable(r, b.col)) {
      const c1 = { row: r, col: a.col };
      const c2 = { row: r, col: b.col };
      const seg1 = tryDirectConnect(a, c1, isPassable);
      const seg2 = tryDirectConnect(c1, c2, isPassable);
      const seg3 = tryDirectConnect(c2, b, isPassable);
      if (seg1 && seg2 && seg3) {
        return [
          { row: a.row, col: a.col },
          c1, c2,
          { row: b.row, col: b.col }
        ];
      }
    }
  }

  // 垂直扫描线
  for (let c = -1; c <= cols; c++) {
    if (isPassable(a.row, c) && isPassable(b.row, c)) {
      const c1 = { row: a.row, col: c };
      const c2 = { row: b.row, col: c };
      const seg1 = tryDirectConnect(a, c1, isPassable);
      const seg2 = tryDirectConnect(c1, c2, isPassable);
      const seg3 = tryDirectConnect(c2, b, isPassable);
      if (seg1 && seg2 && seg3) {
        return [
          { row: a.row, col: a.col },
          c1, c2,
          { row: b.row, col: b.col }
        ];
      }
    }
  }

  return null;
}

/**
 * 查找可用的提示配对
 */
function findHintPair(board, rows, cols) {
  const revealed = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      if (cell.value > 0 && !cell.matched) {
        revealed.push(cell);
      }
    }
  }

  for (let i = 0; i < revealed.length; i++) {
    for (let j = i + 1; j < revealed.length; j++) {
      if (revealed[i].value === revealed[j].value) {
        const path = findPath(board, revealed[i], revealed[j], rows, cols);
        if (path) {
          return { cellA: revealed[i], cellB: revealed[j], path };
        }
      }
    }
  }
  return null;
}

/**
 * 检查是否还有可消除的配对
 */
function hasAvailablePairs(board, rows, cols) {
  return findHintPair(board, rows, cols) !== null;
}

/**
 * 计算得分
 */
function calculateScore(config, stats) {
  const { timeLimit } = config;
  const { matchCount, mineHits, timeUsed, hintsUsed } = stats;

  let score = 100;

  // 踩雷扣分
  score -= mineHits * 10;

  // 时间扣分（如果有时间限制）
  if (timeLimit > 0) {
    const timeRatio = timeUsed / timeLimit;
    if (timeRatio > 0.8) score -= 15;
    else if (timeRatio > 0.6) score -= 10;
    else if (timeRatio > 0.4) score -= 5;
  }

  // 使用提示扣分
  score -= hintsUsed * 5;

  return Math.max(0, Math.min(100, score));
}

/**
 * 获取星级
 */
function getStars(score, starScores) {
  if (score >= starScores[2]) return 3;
  if (score >= starScores[1]) return 2;
  if (score >= starScores[0]) return 1;
  return 0;
}

/**
 * 获取方块显示的图标/emoji
 */
function getTileDisplay(value) {
  const displays = {
    1: '1',
    2: '2',
    3: '3',
    4: '4',
    5: '5',
    6: '6',
    7: '7',
    8: '8',
    9: '9',
    10: '10',
    11: '11',
    12: '12'
  };
  return displays[value] || '?';
}

/**
 * 获取方块的颜色
 */
function getTileColor(value) {
  const colors = {
    1: '#3498db',   // 蓝色
    2: '#2ecc71',   // 绿色
    3: '#e74c3c',   // 红色
    4: '#9b59b6',   // 紫色
    5: '#f39c12',   // 橙色
    6: '#1abc9c',   // 青色
    7: '#e67e22',   // 深橙
    8: '#2c3e50',   // 深蓝
    9: '#16a085',   // 深青
    10: '#c0392b',  // 深红
    11: '#8e44ad',  // 深紫
    12: '#d35400'   // 棕色
  };
  return colors[value] || '#95a5a6';
}

module.exports = {
  generateBoard,
  findPath,
  findHintPair,
  hasAvailablePairs,
  calculateScore,
  getStars,
  getTileDisplay,
  getTileColor
};
