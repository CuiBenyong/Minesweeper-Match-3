App({
  onLaunch() {
    // 初始化关卡解锁状态
    const unlocked = wx.getStorageSync('unlockedLevels');
    if (!unlocked) {
      wx.setStorageSync('unlockedLevels', [1]);
    }
    // 初始化最佳成绩
    const bestScores = wx.getStorageSync('bestScores');
    if (!bestScores) {
      wx.setStorageSync('bestScores', {});
    }
  },

  globalData: {
    // 10关配置
    levels: [
      {
        id: 1,
        name: '初识雷区',
        desc: '4×4棋盘，2个地雷，轻松入门',
        rows: 4,
        cols: 4,
        mines: 2,
        tileTypes: 3,
        timeLimit: 120,
        stars: [120, 90, 60]
      },
      {
        id: 2,
        name: '小心翼翼',
        desc: '4×6棋盘，3个地雷，注意数字提示',
        rows: 4,
        cols: 6,
        mines: 3,
        tileTypes: 4,
        timeLimit: 150,
        stars: [150, 110, 70]
      },
      {
        id: 3,
        name: '暗流涌动',
        desc: '5×6棋盘，5个地雷，连线开始变难',
        rows: 5,
        cols: 6,
        mines: 5,
        tileTypes: 5,
        timeLimit: 180,
        stars: [180, 130, 80]
      },
      {
        id: 4,
        name: '步步惊心',
        desc: '6×6棋盘，6个地雷，地雷更密集',
        rows: 6,
        cols: 6,
        mines: 6,
        tileTypes: 5,
        timeLimit: 200,
        stars: [200, 150, 100]
      },
      {
        id: 5,
        name: '危机四伏',
        desc: '6×6棋盘，8个地雷，需要策略',
        rows: 6,
        cols: 6,
        mines: 8,
        tileTypes: 6,
        timeLimit: 220,
        stars: [220, 170, 110]
      },
      {
        id: 6,
        name: '雷海求生',
        desc: '6×8棋盘，10个地雷，难度升级',
        rows: 6,
        cols: 8,
        mines: 10,
        tileTypes: 6,
        timeLimit: 250,
        stars: [250, 190, 130]
      },
      {
        id: 7,
        name: '绝境逢生',
        desc: '7×8棋盘，12个地雷，考验推理',
        rows: 7,
        cols: 8,
        mines: 12,
        tileTypes: 7,
        timeLimit: 280,
        stars: [280, 210, 140]
      },
      {
        id: 8,
        name: '九死一生',
        desc: '8×8棋盘，14个地雷，高手挑战',
        rows: 8,
        cols: 8,
        mines: 14,
        tileTypes: 7,
        timeLimit: 320,
        stars: [320, 240, 160]
      },
      {
        id: 9,
        name: '生死抉择',
        desc: '8×10棋盘，18个地雷，极限考验',
        rows: 8,
        cols: 10,
        mines: 18,
        tileTypes: 8,
        timeLimit: 360,
        stars: [360, 270, 180]
      },
      {
        id: 10,
        name: '终极雷神',
        desc: '8×10棋盘，22个地雷，最终挑战',
        rows: 8,
        cols: 10,
        mines: 22,
        tileTypes: 8,
        timeLimit: 420,
        stars: [420, 320, 200]
      }
    ]
  }
});
