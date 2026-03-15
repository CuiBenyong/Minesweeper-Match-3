/**
 * 扫雷连连看 - 十关关卡配置
 *
 * 游戏规则：
 * 1. 棋盘上有成对的数字方块和隐藏的地雷
 * 2. 玩家点击方块翻开，找到相同数字的配对
 * 3. 两个相同数字方块之间可以用最多两个拐角的路径连接则消除
 * 4. 点到地雷扣生命值，生命值为0则游戏失败
 * 5. 消除所有数字方块则过关
 *
 * 关卡设计思路：
 * - 第1-3关：入门，小棋盘、少地雷、多生命
 * - 第4-6关：进阶，中棋盘、适量地雷、有时间限制
 * - 第7-9关：挑战，大棋盘、多地雷、严格时间
 * - 第10关：终极，最大棋盘、最多地雷、最严时间
 */

const LEVELS = [
  // 第1关 - 初识扫雷连连看
  {
    id: 1,
    name: '初识扫雷',
    description: '熟悉基本操作，找出所有配对',
    rows: 4,
    cols: 4,
    tileTypes: 3,       // 使用的数字种类 (1-3)
    mines: 1,           // 地雷数量
    lives: 5,           // 生命值
    timeLimit: 0,        // 0 表示无时间限制
    hintCount: 3,       // 提示次数
    coverAll: false,     // false=部分翻开, true=全部覆盖
    starScores: [60, 80, 95]  // 1/2/3星分数线
  },

  // 第2关 - 小试牛刀
  {
    id: 2,
    name: '小试牛刀',
    description: '稍大的棋盘，更多配对',
    rows: 4,
    cols: 6,
    tileTypes: 4,
    mines: 2,
    lives: 5,
    timeLimit: 0,
    hintCount: 3,
    coverAll: false,
    starScores: [60, 80, 95]
  },

  // 第3关 - 渐入佳境
  {
    id: 3,
    name: '渐入佳境',
    description: '全部覆盖，考验记忆力',
    rows: 4,
    cols: 6,
    tileTypes: 5,
    mines: 2,
    lives: 4,
    timeLimit: 120,
    hintCount: 2,
    coverAll: true,
    starScores: [55, 75, 90]
  },

  // 第4关 - 雷区边缘
  {
    id: 4,
    name: '雷区边缘',
    description: '地雷增多，小心翼翼',
    rows: 6,
    cols: 6,
    tileTypes: 6,
    mines: 4,
    lives: 4,
    timeLimit: 150,
    hintCount: 2,
    coverAll: true,
    starScores: [50, 70, 88]
  },

  // 第5关 - 步步惊心
  {
    id: 5,
    name: '步步惊心',
    description: '更大的挑战等待着你',
    rows: 6,
    cols: 6,
    tileTypes: 7,
    mines: 5,
    lives: 3,
    timeLimit: 150,
    hintCount: 2,
    coverAll: true,
    starScores: [50, 70, 85]
  },

  // 第6关 - 迷雾重重
  {
    id: 6,
    name: '迷雾重重',
    description: '地雷密布，谨慎行事',
    rows: 6,
    cols: 8,
    tileTypes: 8,
    mines: 7,
    lives: 3,
    timeLimit: 180,
    hintCount: 1,
    coverAll: true,
    starScores: [45, 65, 82]
  },

  // 第7关 - 排雷专家
  {
    id: 7,
    name: '排雷专家',
    description: '考验你的眼力和记忆',
    rows: 6,
    cols: 8,
    tileTypes: 9,
    mines: 8,
    lives: 3,
    timeLimit: 180,
    hintCount: 1,
    coverAll: true,
    starScores: [40, 60, 80]
  },

  // 第8关 - 生死时速
  {
    id: 8,
    name: '生死时速',
    description: '时间紧迫，分秒必争',
    rows: 8,
    cols: 8,
    tileTypes: 10,
    mines: 10,
    lives: 2,
    timeLimit: 200,
    hintCount: 1,
    coverAll: true,
    starScores: [35, 55, 78]
  },

  // 第9关 - 终极考验
  {
    id: 9,
    name: '终极考验',
    description: '只有真正的高手才能通过',
    rows: 8,
    cols: 8,
    tileTypes: 11,
    mines: 12,
    lives: 2,
    timeLimit: 210,
    hintCount: 1,
    coverAll: true,
    starScores: [30, 50, 75]
  },

  // 第10关 - 扫雷大师
  {
    id: 10,
    name: '扫雷大师',
    description: '最终关卡，荣耀之巅',
    rows: 8,
    cols: 10,
    tileTypes: 12,
    mines: 15,
    lives: 2,
    timeLimit: 240,
    hintCount: 0,
    coverAll: true,
    starScores: [25, 45, 70]
  }
];

module.exports = {
  LEVELS,
  getLevelConfig(levelId) {
    return LEVELS.find(l => l.id === levelId) || LEVELS[0];
  }
};
