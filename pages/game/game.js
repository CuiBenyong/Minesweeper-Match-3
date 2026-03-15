const { getLevelConfig } = require('../../utils/levels');
const {
  generateBoard,
  findPath,
  findHintPair,
  hasAvailablePairs,
  calculateScore,
  getStars,
  getTileDisplay,
  getTileColor
} = require('../../utils/game-engine');

Page({
  data: {
    levelId: 1,
    levelConfig: null,
    flatBoard: [],
    lives: 0,
    livesArray: [],
    hintCount: 0,
    timeLeft: 0,
    timeDisplay: '0:00',
    remainingPairs: 0,
    totalPairs: 0,
    progressPercent: 0,
    paused: false,
    gameWon: false,
    gameLost: false,
    loseReason: '',
    finalScore: 0,
    stars: 0,
    mineHits: 0,
    timeUsedDisplay: '0:00',
    showPath: false,
    canvasWidth: 0,
    canvasHeight: 0,
    canvasLeft: 0,
    canvasTop: 0
  },

  // 内部状态（不放在 data 中以提高性能）
  board: null,
  selectedCell: null,
  timer: null,
  startTime: 0,
  timeUsed: 0,
  matchCount: 0,
  hintsUsed: 0,
  isProcessing: false,

  onLoad(options) {
    const levelId = parseInt(options.level) || 1;
    const config = getLevelConfig(levelId);

    this.setData({
      levelId,
      levelConfig: config,
      hintCount: config.hintCount
    });

    wx.setNavigationBarTitle({ title: `第${levelId}关 - ${config.name}` });
    wx.setStorageSync('currentLevel', levelId);

    this.initGame();
  },

  onUnload() {
    this.stopTimer();
    wx.removeStorageSync('currentLevel');
  },

  /**
   * 初始化游戏
   */
  initGame() {
    const config = this.data.levelConfig;

    // 生成棋盘
    this.board = generateBoard(config);

    // 如果不需要全覆盖，翻开一些方块
    if (!config.coverAll) {
      this.revealSomeTiles();
    }

    // 计算配对数
    let pairCount = 0;
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        if (this.board[r][c].value > 0) {
          pairCount++;
        }
      }
    }
    pairCount = Math.floor(pairCount / 2);

    this.selectedCell = null;
    this.matchCount = 0;
    this.hintsUsed = 0;
    this.isProcessing = false;
    this.timeUsed = 0;

    const livesArr = [];
    for (let i = 0; i < config.lives; i++) {
      livesArr.push(true);
    }

    this.setData({
      lives: config.lives,
      livesArray: livesArr,
      hintCount: config.hintCount,
      timeLeft: config.timeLimit,
      remainingPairs: pairCount,
      totalPairs: pairCount,
      progressPercent: 0,
      paused: false,
      gameWon: false,
      gameLost: false,
      mineHits: 0,
      showPath: false
    });

    this.updateTimeDisplay();
    this.updateFlatBoard();

    // 启动计时器
    this.startTime = Date.now();
    this.startTimer();
  },

  /**
   * 对于非全覆盖关卡，随机翻开一些安全方块
   */
  revealSomeTiles() {
    const config = this.data.levelConfig;
    const totalCells = config.rows * config.cols;
    const revealCount = Math.floor(totalCells * 0.3);

    const safeCells = [];
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        if (this.board[r][c].value > 0) {
          safeCells.push(this.board[r][c]);
        }
      }
    }

    // 随机翻开一些
    for (let i = safeCells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [safeCells[i], safeCells[j]] = [safeCells[j], safeCells[i]];
    }

    const toReveal = Math.min(revealCount, safeCells.length);
    for (let i = 0; i < toReveal; i++) {
      safeCells[i].revealed = true;
    }
  },

  /**
   * 将二维棋盘展平为一维数组（用于渲染）
   */
  updateFlatBoard() {
    const config = this.data.levelConfig;
    const flat = [];
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        const cell = this.board[r][c];
        flat.push({
          row: cell.row,
          col: cell.col,
          value: cell.value,
          revealed: cell.revealed,
          matched: cell.matched,
          flagged: cell.flagged,
          selected: cell.selected,
          exploded: cell.exploded || false,
          hinted: cell.hinted || false,
          display: cell.value > 0 ? getTileDisplay(cell.value) : '',
          color: cell.value > 0 ? getTileColor(cell.value) : ''
        });
      }
    }
    this.setData({ flatBoard: flat });
  },

  /**
   * 点击方块
   */
  onCellTap(e) {
    if (this.isProcessing || this.data.paused || this.data.gameWon || this.data.gameLost) return;

    const row = e.currentTarget.dataset.row;
    const col = e.currentTarget.dataset.col;
    const cell = this.board[row][col];

    // 已消除或已标记的不处理
    if (cell.matched || cell.flagged) return;

    // 清除提示高亮
    this.clearHints();

    // 如果方块未翻开，先翻开
    if (!cell.revealed) {
      cell.revealed = true;

      // 踩到地雷
      if (cell.value === -1) {
        this.handleMineHit(cell);
        return;
      }

      // 空格子
      if (cell.value === 0) {
        cell.matched = true;
        this.updateFlatBoard();
        return;
      }
    }

    // 数字方块的选择/配对逻辑
    if (cell.value <= 0) return;

    if (!this.selectedCell) {
      // 第一次选择
      cell.selected = true;
      this.selectedCell = cell;
      this.updateFlatBoard();
    } else if (this.selectedCell.row === row && this.selectedCell.col === col) {
      // 取消选择
      cell.selected = false;
      this.selectedCell = null;
      this.updateFlatBoard();
    } else {
      // 第二次选择 - 尝试配对
      this.tryMatch(this.selectedCell, cell);
    }
  },

  /**
   * 长按标记地雷
   */
  onCellLongPress(e) {
    if (this.data.paused || this.data.gameWon || this.data.gameLost) return;

    const row = e.currentTarget.dataset.row;
    const col = e.currentTarget.dataset.col;
    const cell = this.board[row][col];

    if (cell.revealed || cell.matched) return;

    cell.flagged = !cell.flagged;
    wx.vibrateShort({ type: 'light' });
    this.updateFlatBoard();
  },

  /**
   * 尝试配对两个方块
   */
  tryMatch(cellA, cellB) {
    this.isProcessing = true;
    const config = this.data.levelConfig;

    if (cellA.value !== cellB.value || cellA.value <= 0) {
      // 数字不同，配对失败
      cellB.selected = true;
      this.updateFlatBoard();

      setTimeout(() => {
        cellA.selected = false;
        cellB.selected = false;
        this.selectedCell = null;
        this.isProcessing = false;
        this.updateFlatBoard();
      }, 400);
      return;
    }

    // 数字相同，检查路径
    const path = findPath(this.board, cellA, cellB, config.rows, config.cols);

    if (!path) {
      // 无法连通
      cellB.selected = true;
      this.updateFlatBoard();

      wx.showToast({ title: '无法连通', icon: 'none', duration: 800 });

      setTimeout(() => {
        cellA.selected = false;
        cellB.selected = false;
        this.selectedCell = null;
        this.isProcessing = false;
        this.updateFlatBoard();
      }, 500);
      return;
    }

    // 配对成功！
    cellB.selected = true;
    this.updateFlatBoard();

    // 显示连接线动画（简化为短暂高亮）
    wx.vibrateShort({ type: 'medium' });

    setTimeout(() => {
      cellA.matched = true;
      cellA.selected = false;
      cellB.matched = true;
      cellB.selected = false;
      this.selectedCell = null;
      this.matchCount++;

      const remaining = this.data.remainingPairs - 1;
      const progress = ((this.data.totalPairs - remaining) / this.data.totalPairs) * 100;

      this.setData({
        remainingPairs: remaining,
        progressPercent: progress
      });

      this.updateFlatBoard();
      this.isProcessing = false;

      // 检查是否胜利
      if (remaining <= 0) {
        this.handleWin();
        return;
      }

      // 检查是否还有可用配对
      if (!hasAvailablePairs(this.board, config.rows, config.cols)) {
        // 自动重排
        this.doShuffle();
      }
    }, 300);
  },

  /**
   * 处理踩雷
   */
  handleMineHit(cell) {
    cell.exploded = true;
    this.updateFlatBoard();

    wx.vibrateLong();

    const newLives = this.data.lives - 1;
    const mineHits = this.data.mineHits + 1;
    const livesArr = this.data.livesArray.slice();
    livesArr[newLives] = false;

    this.setData({
      lives: newLives,
      livesArray: livesArr,
      mineHits
    });

    if (newLives <= 0) {
      setTimeout(() => {
        this.handleLose('生命值耗尽');
      }, 500);
      return;
    }

    wx.showToast({
      title: `踩到地雷！剩余 ${newLives} 条命`,
      icon: 'none',
      duration: 1000
    });

    // 地雷爆炸后标记为已消除
    setTimeout(() => {
      cell.matched = true;
      cell.exploded = false;
      this.updateFlatBoard();
    }, 800);
  },

  /**
   * 处理胜利
   */
  handleWin() {
    this.stopTimer();
    this.timeUsed = Math.floor((Date.now() - this.startTime) / 1000);

    const config = this.data.levelConfig;
    const stats = {
      matchCount: this.matchCount,
      mineHits: this.data.mineHits,
      timeUsed: this.timeUsed,
      hintsUsed: this.hintsUsed
    };

    const score = calculateScore(config, stats);
    const stars = getStars(score, config.starScores);

    // 保存最高分
    const prevScore = wx.getStorageSync(`level_${this.data.levelId}_score`) || 0;
    if (score > prevScore) {
      wx.setStorageSync(`level_${this.data.levelId}_score`, score);
      wx.setStorageSync(`level_${this.data.levelId}_stars`, stars);
    }

    // 解锁下一关
    const app = getApp();
    if (this.data.levelId >= app.globalData.unlockedLevels && this.data.levelId < 10) {
      app.globalData.unlockedLevels = this.data.levelId + 1;
    }

    const minutes = Math.floor(this.timeUsed / 60);
    const seconds = this.timeUsed % 60;
    const timeUsedDisplay = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    this.setData({
      gameWon: true,
      finalScore: score,
      stars,
      timeUsedDisplay
    });

    wx.removeStorageSync('currentLevel');
  },

  /**
   * 处理失败
   */
  handleLose(reason) {
    this.stopTimer();

    this.setData({
      gameLost: true,
      loseReason: reason
    });

    wx.removeStorageSync('currentLevel');
  },

  /**
   * 提示功能
   */
  onHint() {
    if (this.data.hintCount <= 0 || this.data.paused || this.data.gameWon || this.data.gameLost) return;

    const config = this.data.levelConfig;

    // 先翻开所有未翻开的数字方块（提示需要看到所有方块）
    const hint = findHintPair(this.board, config.rows, config.cols);

    if (!hint) {
      wx.showToast({ title: '没有可用配对，将自动重排', icon: 'none' });
      this.doShuffle();
      return;
    }

    this.hintsUsed++;
    this.clearSelection();

    // 高亮提示的两个方块
    hint.cellA.revealed = true;
    hint.cellB.revealed = true;
    hint.cellA.hinted = true;
    hint.cellB.hinted = true;

    this.setData({
      hintCount: this.data.hintCount - 1
    });

    this.updateFlatBoard();

    // 3秒后清除高亮
    setTimeout(() => {
      this.clearHints();
    }, 3000);
  },

  /**
   * 重排功能
   */
  onShuffle() {
    if (this.data.paused || this.data.gameWon || this.data.gameLost) return;
    this.doShuffle();
  },

  doShuffle() {
    const config = this.data.levelConfig;
    this.clearSelection();

    // 收集未消除的数字方块的值
    const values = [];
    const positions = [];

    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        const cell = this.board[r][c];
        if (!cell.matched && cell.value > 0) {
          values.push(cell.value);
          positions.push({ row: r, col: c });
        }
      }
    }

    // 洗牌
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }

    // 重新分配
    for (let i = 0; i < positions.length; i++) {
      const { row, col } = positions[i];
      this.board[row][col].value = values[i];
      // 重排后重新覆盖
      if (config.coverAll) {
        this.board[row][col].revealed = false;
      }
    }

    this.updateFlatBoard();
    wx.showToast({ title: '已重新排列', icon: 'none', duration: 800 });
  },

  /**
   * 清除选择状态
   */
  clearSelection() {
    if (this.selectedCell) {
      this.selectedCell.selected = false;
      this.selectedCell = null;
    }
  },

  /**
   * 清除提示高亮
   */
  clearHints() {
    const config = this.data.levelConfig;
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        this.board[r][c].hinted = false;
      }
    }
  },

  /**
   * 暂停
   */
  onPause() {
    if (this.data.gameWon || this.data.gameLost) return;
    this.stopTimer();
    this.setData({ paused: true });
  },

  /**
   * 继续
   */
  onResume() {
    this.setData({ paused: false });
    this.startTime = Date.now() - (this.timeUsed * 1000);
    this.startTimer();
  },

  /**
   * 重新开始
   */
  onRestart() {
    this.stopTimer();
    this.initGame();
  },

  /**
   * 下一关
   */
  onNextLevel() {
    const nextLevel = this.data.levelId + 1;
    if (nextLevel > 10) return;

    this.stopTimer();
    const config = getLevelConfig(nextLevel);

    this.setData({
      levelId: nextLevel,
      levelConfig: config,
      hintCount: config.hintCount
    });

    wx.setNavigationBarTitle({ title: `第${nextLevel}关 - ${config.name}` });
    wx.setStorageSync('currentLevel', nextLevel);

    this.initGame();
  },

  /**
   * 退出游戏
   */
  onQuit() {
    this.stopTimer();
    wx.navigateBack();
  },

  /**
   * 计时器
   */
  startTimer() {
    const config = this.data.levelConfig;

    this.timer = setInterval(() => {
      this.timeUsed = Math.floor((Date.now() - this.startTime) / 1000);

      if (config.timeLimit > 0) {
        const timeLeft = Math.max(0, config.timeLimit - this.timeUsed);
        this.setData({ timeLeft });
        this.updateTimeDisplay();

        if (timeLeft <= 0) {
          this.handleLose('时间耗尽');
        }
      } else {
        this.updateTimeDisplay();
      }
    }, 1000);
  },

  stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  },

  updateTimeDisplay() {
    const config = this.data.levelConfig;
    let seconds;

    if (config.timeLimit > 0) {
      seconds = this.data.timeLeft;
    } else {
      seconds = this.timeUsed;
    }

    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    this.setData({
      timeDisplay: `${m}:${s.toString().padStart(2, '0')}`
    });
  }
});
