// 首页和「关于我」共用 name，inscription 为首页青色竖排小字。
const profile = {
  logo: 2,              // 1 龙脊，2 逐月，3 龙印，4 折锋，5 灵枢
  previewLogos: false,   // 确定标志后设为 false 可隐藏试用功能
  name: 'Huh',
  inscription: 'ULTIMATE TECH',
  role: '创意开发者',
  role2: '视觉设计师',
  tagline: '用代码画山水，用交互讲故事。',
  story: '我目前有两个游戏工具项目。塔科夫地图用来查看地形、规划路线，战争雷霆研发计算器用来估算目标载具还需要多少研发点。',
  invitation: '欢迎在 GitHub 上查看我的项目，交流使用体验。',
  email: '',
  github: 'Huh-DIETHGOD',           // 填写 GitHub 用户名即可在联系区显示个人主页链接
  projects: [
    { title: '塔科夫地图', type: '逃离塔科夫 · 地图工具', note: '为《逃离塔科夫》玩家制作的地图工具，方便在进图前熟悉地形，规划从出生点到撤离点的路线。' },
    { title: '战争雷霆研发计算器', type: '战争雷霆 · 研发规划', note: '为《战争雷霆》玩家制作的研发规划工具，用于估算解锁目标载具还差多少研发点，安排接下来的研发计划。' }
  ]
};

