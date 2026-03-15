const { getTileColor } = require('../../utils/game-engine');

Page({
  data: {
    showRules: false,
    hasProgress: false,
    decoItems: []
  },

  onLoad() {
    this.generateDecoItems();
  },

  onShow() {
    // 检查是否有进行中的游戏
    const savedLevel = wx.getStorageSync('currentLevel');
    this.setData({ hasProgress: !!savedLevel });
  },

  generateDecoItems() {
    const items = [];
    const texts = ['1', '2', '💣', '3', '🚩', '4', '5', '💣', '6', '7', '🔗', '8', '💣', '9', '🚩', '10'];
    for (let i = 0; i < 16; i++) {
      items.push({
        text: texts[i],
        color: texts[i] === '💣' ? '#e74c3c' :
               texts[i] === '🚩' ? '#f39c12' :
               texts[i] === '🔗' ? '#9b59b6' :
               getTileColor(parseInt(texts[i]) || 1),
        delay: (i * 0.15).toFixed(2)
      });
    }
    this.setData({ decoItems: items });
  },

  onStartGame() {
    const app = getApp();
    const level = app.globalData.unlockedLevels;
    wx.navigateTo({
      url: `/pages/game/game?level=${Math.min(level, 10)}`
    });
  },

  onContinue() {
    const savedLevel = wx.getStorageSync('currentLevel');
    if (savedLevel) {
      wx.navigateTo({
        url: `/pages/game/game?level=${savedLevel}`
      });
    }
  },

  onSelectLevel() {
    wx.navigateTo({
      url: '/pages/levels/levels'
    });
  },

  onShowRules() {
    this.setData({ showRules: true });
  },

  onCloseRules() {
    this.setData({ showRules: false });
  }
});
