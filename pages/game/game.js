const app = getApp();
const { generateBoard, findPath, hasAvailableMatch, findHint, TILE_ICONS } = require('../../utils/game');

Page({
  data: {
    levelId: 1,
    levelConfig: null,
    board: [],
    rows: 0,
    cols: 0,
    totalPairs: 0,
    matchedPairs: 0,
    lives: 3,
    timeLeft: 0,
    score: 0,
    combo: 0,
    selectedCell: null,
    gameState: 'playing', // playing, paused, won, lost
    showPath: false,
    pathPoints: [],
    cellSize: 80,
    hintCount: 3,
    shuffleCount: 2,
    revealedCount: 0
  },

  timer: null,

  onLoad(options) {
    const levelId = parseInt(options.level) || 1;
    const levelConfig = app.globalData.levels.find(l => l.id === levelId);
    if (!levelConfig) {
      wx.showToast({ title: '关卡不存在', icon: 'none' });
      wx.navigateBack();
      return;
    }

    // 根据列数计算格子大小
    const sysInfo = wx.getSystemInfoSync();
    const screenWidth = sysInfo.windowWidth;
    const padding = 20;
    const cellSize = Math.floor((screenWidth - padding * 2) / levelConfig.cols);

    this.setData({
      levelId,
      levelConfig,
      timeLeft: levelConfig.timeLimit,
      cellSize: Math.min(cellSize, 80)
    });

    this.initGame();
  },

  onUnload() {
    this.stopTimer();
  },

  initGame() {
    const { levelConfig } = this.data;
    const gameData = generateBoard(
      levelConfig.rows,
      levelConfig.cols,
      levelConfig.mines,
      levelConfig.tileTypes
    );

    this.setData({
      board: gameData.board,
      rows: gameData.rows,
      cols: gameData.cols,
      totalPairs: gameData.totalPairs,
      matchedPairs: 0,
      lives: 3,
      score: 0,
      combo: 0,
      selectedCell: null,
      gameState: 'playing',
      showPath: false,
      pathPoints: [],
      timeLeft: levelConfig.timeLimit,
      hintCount: 3,
      shuffleCount: 2,
      revealedCount: 0
    });

    this.startTimer();
  },

  startTimer() {
    this.stopTimer();
    this.timer = setInterval(() => {
      if (this.data.gameState !== 'playing') return;
      const timeLeft = this.data.timeLeft - 1;
      if (timeLeft <= 0) {
        this.gameOver('time');
        return;
      }
      this.setData({ timeLeft });
    }, 1000);
  },

  stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  },

  /**
   * 点击格子
   */
  onCellTap(e) {
    if (this.data.gameState !== 'playing') return;

    const { row, col } = e.currentTarget.dataset;
    const cell = this.data.board[row][col];

    // 已消除的格子不可点击
    if (cell.matched) return;

    // 未翻开的格子 - 翻开它
    if (!cell.revealed) {
      this.revealCell(row, col);
      return;
    }

    // 已翻开的格子 - 选择或配对
    if (cell.type < 0) return; // 地雷格子不可选择

    const { selectedCell } = this.data;

    if (!selectedCell) {
      // 第一次选择
      this.selectCell(row, col);
    } else if (selectedCell.row === row && selectedCell.col === col) {
      // 取消选择
      this.deselectCell();
    } else {
      // 尝试配对
      this.tryMatch(selectedCell, { row, col });
    }
  },

  /**
   * 翻开格子
   */
  revealCell(row, col) {
    const cell = this.data.board[row][col];

    if (cell.type === -1) {
      // 踩到地雷！
      const key = `board[${row}][${col}].revealed`;
      this.setData({ [key]: true });

      wx.vibrateShort({ type: 'heavy' });

      const lives = this.data.lives - 1;
      this.setData({ lives, combo: 0 });

      if (lives <= 0) {
        this.gameOver('mine');
      } else {
        wx.showToast({ title: `踩到地雷！剩余 ${lives} 条命`, icon: 'none' });
        // 短暂显示后标记为已消除（地雷被"排除"）
        setTimeout(() => {
          const matchKey = `board[${row}][${col}].matched`;
          this.setData({ [matchKey]: true });
        }, 800);
      }
      return;
    }

    // 普通格子 - 翻开
    const key = `board[${row}][${col}].revealed`;
    this.setData({
      [key]: true,
      revealedCount: this.data.revealedCount + 1
    });

    // 自动选中刚翻开的格子
    this.selectCell(row, col);
  },

  /**
   * 选中格子
   */
  selectCell(row, col) {
    const { selectedCell, board } = this.data;
    const updates = {};

    // 取消之前的选择
    if (selectedCell) {
      updates[`board[${selectedCell.row}][${selectedCell.col}].selected`] = false;
    }

    updates[`board[${row}][${col}].selected`] = true;
    updates.selectedCell = { row, col };
    this.setData(updates);
  },

  /**
   * 取消选择
   */
  deselectCell() {
    const { selectedCell } = this.data;
    if (selectedCell) {
      this.setData({
        [`board[${selectedCell.row}][${selectedCell.col}].selected`]: false,
        selectedCell: null
      });
    }
  },

  /**
   * 尝试配对两个格子
   */
  tryMatch(cell1, cell2) {
    const { board, rows, cols } = this.data;
    const tile1 = board[cell1.row][cell1.col];
    const tile2 = board[cell2.row][cell2.col];

    // 类型不同，切换选择
    if (tile1.type !== tile2.type) {
      this.selectCell(cell2.row, cell2.col);
      return;
    }

    // 寻找连接路径
    const path = findPath(board, rows, cols, cell1, cell2);

    if (!path) {
      // 无法连线，切换选择
      wx.showToast({ title: '无法连线', icon: 'none', duration: 800 });
      this.selectCell(cell2.row, cell2.col);
      return;
    }

    // 配对成功！显示连线动画
    this.setData({
      showPath: true,
      pathPoints: path,
      [`board[${cell2.row}][${cell2.col}].selected`]: true
    });

    // 延迟消除
    setTimeout(() => {
      const combo = this.data.combo + 1;
      const baseScore = 100;
      const comboBonus = combo > 1 ? combo * 20 : 0;
      const score = this.data.score + baseScore + comboBonus;
      const matchedPairs = this.data.matchedPairs + 1;

      this.setData({
        [`board[${cell1.row}][${cell1.col}].matched`]: true,
        [`board[${cell1.row}][${cell1.col}].selected`]: false,
        [`board[${cell2.row}][${cell2.col}].matched`]: true,
        [`board[${cell2.row}][${cell2.col}].selected`]: false,
        selectedCell: null,
        showPath: false,
        pathPoints: [],
        matchedPairs,
        score,
        combo
      });

      if (combo > 1) {
        wx.showToast({ title: `${combo}连击！+${comboBonus}`, icon: 'none', duration: 600 });
      }

      // 检查是否过关
      if (matchedPairs >= this.data.totalPairs) {
        this.gameWin();
      }
    }, 400);
  },

  /**
   * 长按标记地雷
   */
  onCellLongPress(e) {
    if (this.data.gameState !== 'playing') return;
    const { row, col } = e.currentTarget.dataset;
    const cell = this.data.board[row][col];
    if (cell.revealed || cell.matched) return;

    const key = `board[${row}][${col}].flagged`;
    this.setData({ [key]: !cell.flagged });
    wx.vibrateShort({ type: 'light' });
  },

  /**
   * 使用提示
   */
  onHint() {
    if (this.data.hintCount <= 0) {
      wx.showToast({ title: '提示次数已用完', icon: 'none' });
      return;
    }

    const { board, rows, cols } = this.data;
    const hint = findHint(board, rows, cols);

    if (hint) {
      this.setData({
        hintCount: this.data.hintCount - 1,
        showPath: true,
        pathPoints: hint.path,
        [`board[${hint.cell1.row}][${hint.cell1.col}].selected`]: true,
        [`board[${hint.cell2.row}][${hint.cell2.col}].selected`]: true
      });

      setTimeout(() => {
        this.setData({
          showPath: false,
          pathPoints: [],
          [`board[${hint.cell1.row}][${hint.cell1.col}].selected`]: false,
          [`board[${hint.cell2.row}][${hint.cell2.col}].selected`]: false
        });
      }, 1500);
    } else {
      wx.showToast({ title: '没有可消除的配对，请翻开更多方块', icon: 'none' });
    }
  },

  /**
   * 重新开始
   */
  onRestart() {
    wx.showModal({
      title: '重新开始',
      content: '确定要重新开始本关吗？',
      success: (res) => {
        if (res.confirm) {
          this.stopTimer();
          this.initGame();
        }
      }
    });
  },

  /**
   * 游戏胜利
   */
  gameWin() {
    this.stopTimer();
    this.setData({ gameState: 'won' });

    const { timeLeft, levelConfig, score, levelId } = this.data;
    let stars = 1;
    if (timeLeft >= levelConfig.stars[1]) stars = 2;
    if (timeLeft >= levelConfig.stars[2]) stars = 3;

    const finalScore = score + timeLeft * 5;

    // 保存成绩
    const bestScores = wx.getStorageSync('bestScores') || {};
    if (!bestScores[levelId] || stars > bestScores[levelId]) {
      bestScores[levelId] = stars;
      wx.setStorageSync('bestScores', bestScores);
    }

    // 解锁下一关
    if (levelId < 10) {
      const unlocked = wx.getStorageSync('unlockedLevels') || [1];
      if (!unlocked.includes(levelId + 1)) {
        unlocked.push(levelId + 1);
        wx.setStorageSync('unlockedLevels', unlocked);
      }
    }

    setTimeout(() => {
      wx.redirectTo({
        url: `/pages/result/result?level=${levelId}&stars=${stars}&score=${finalScore}&time=${timeLeft}`
      });
    }, 500);
  },

  /**
   * 游戏失败
   */
  gameOver(reason) {
    this.stopTimer();
    this.setData({ gameState: 'lost' });

    const reasonText = reason === 'mine' ? '生命值耗尽' : '时间到';

    setTimeout(() => {
      wx.redirectTo({
        url: `/pages/result/result?level=${this.data.levelId}&stars=0&score=${this.data.score}&time=0&reason=${reasonText}`
      });
    }, 800);
  },

  /**
   * 格式化时间
   */
  formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }
});
