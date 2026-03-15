Page({
  data: {
    showHelp: false
  },

  onStart() {
    wx.navigateTo({ url: '/pages/levels/levels' });
  },

  onHelp() {
    this.setData({ showHelp: true });
  },

  onCloseHelp() {
    this.setData({ showHelp: false });
  }
});
