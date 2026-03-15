App({
  onLaunch() {
    // 初始化关卡解锁数据
    const unlockedLevels = wx.getStorageSync('unlockedLevels');
    if (!unlockedLevels) {
      wx.setStorageSync('unlockedLevels', 1);
    }
  },

  globalData: {
    // 最高解锁关卡
    get unlockedLevels() {
      return wx.getStorageSync('unlockedLevels') || 1;
    },
    set unlockedLevels(val) {
      wx.setStorageSync('unlockedLevels', val);
    }
  }
});
