const app = getApp();

Page({
  data: {
    levels: [],
    unlockedLevels: [],
    bestScores: {}
  },

  onShow() {
    const unlockedLevels = wx.getStorageSync('unlockedLevels') || [1];
    const bestScores = wx.getStorageSync('bestScores') || {};
    this.setData({
      levels: app.globalData.levels,
      unlockedLevels,
      bestScores
    });
  },

  onSelectLevel(e) {
    const levelId = e.currentTarget.dataset.id;
    if (!this.data.unlockedLevels.includes(levelId)) {
      wx.showToast({ title: '关卡未解锁', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: `/pages/game/game?level=${levelId}` });
  },

  isUnlocked(levelId) {
    return this.data.unlockedLevels.includes(levelId);
  },

  getStars(levelId) {
    return this.data.bestScores[levelId] || 0;
  }
});
