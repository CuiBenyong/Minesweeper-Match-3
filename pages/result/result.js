const app = getApp();

Page({
  data: {
    levelId: 1,
    stars: 0,
    score: 0,
    timeLeft: 0,
    isWin: false,
    reason: '',
    levelName: '',
    hasNextLevel: false
  },

  onLoad(options) {
    const levelId = parseInt(options.level) || 1;
    const stars = parseInt(options.stars) || 0;
    const score = parseInt(options.score) || 0;
    const timeLeft = parseInt(options.time) || 0;
    const reason = options.reason || '';

    const levelConfig = app.globalData.levels.find(l => l.id === levelId);

    this.setData({
      levelId,
      stars,
      score,
      timeLeft,
      isWin: stars > 0,
      reason,
      levelName: levelConfig ? levelConfig.name : '',
      hasNextLevel: levelId < 10
    });
  },

  onRetry() {
    wx.redirectTo({
      url: `/pages/game/game?level=${this.data.levelId}`
    });
  },

  onNextLevel() {
    if (this.data.hasNextLevel) {
      wx.redirectTo({
        url: `/pages/game/game?level=${this.data.levelId + 1}`
      });
    }
  },

  onBackToLevels() {
    wx.navigateTo({
      url: '/pages/levels/levels'
    });
  },

  onBackToHome() {
    wx.reLaunch({
      url: '/pages/index/index'
    });
  }
});
