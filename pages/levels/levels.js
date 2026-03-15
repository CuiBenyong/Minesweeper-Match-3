const { LEVELS } = require('../../utils/levels');

Page({
  data: {
    levels: []
  },

  onShow() {
    this.loadLevels();
  },

  loadLevels() {
    const app = getApp();
    const unlocked = app.globalData.unlockedLevels;

    const levels = LEVELS.map(level => {
      const bestScore = wx.getStorageSync(`level_${level.id}_score`) || 0;
      const stars = wx.getStorageSync(`level_${level.id}_stars`) || 0;
      return {
        ...level,
        unlocked: level.id <= unlocked,
        bestScore,
        stars
      };
    });

    this.setData({ levels });
  },

  onSelectLevel(e) {
    const levelId = e.currentTarget.dataset.level;
    const app = getApp();
    const unlocked = app.globalData.unlockedLevels;

    if (levelId > unlocked) {
      wx.showToast({
        title: '请先通过前面的关卡',
        icon: 'none'
      });
      return;
    }

    wx.navigateTo({
      url: `/pages/game/game?level=${levelId}`
    });
  }
});
