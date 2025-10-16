# 万圣节生存者 - Halloween Survivors 3D

这是一款融合Vampire Survivors玩法与3D体素风格的万圣节主题肉鸽生存游戏。

## 项目概述

**游戏类型**: 3D类Roguelike生存游戏  
**核心玩法**: Vampire Survivors风格（自动攻击、经验升级、武器系统）  
**视觉呈现**: Three.js 3D场景 + 万圣节恐怖氛围  
**控制方式**: 
- PC端: WASD键盘控制
- 移动端: 陀螺仪倾斜控制

## 技术栈

- **前端框架**: React 18 + TypeScript
- **3D引擎**: Three.js 0.179.1
- **状态管理**: Zustand 4.4.7
- **构建工具**: Vite 7.0.0
- **样式系统**: Tailwind CSS 3.4.17

## 游戏系统

### 核心系统

1. **3D场景系统** (`src/components/Game3DScene.tsx`)
   - 万圣节主题的3D环境（紫色夜空、南瓜、墓碑装饰）
   - 动态光照系统（月光+橙色点光源）
   - 体素风格角色和敌人模型

2. **玩家控制系统** (`src/components/PlayerController.tsx`)
   - PC端WASD/方向键控制
   - 移动端陀螺仪控制（自动检测并请求权限）
   - 移动边界限制

3. **游戏引擎** (`src/components/GameEngine.tsx`)
   - 敌人生成系统（基于时间动态调整生成率）
   - 自动武器射击系统
   - 碰撞检测（弹道-敌人、敌人-玩家）
   - 经验宝石掉落和吸引机制

4. **升级系统** (`src/store/gameStore.ts`)
   - 经验值收集和等级提升
   - 武器升级和新武器解锁
   - 属性升级（伤害、速度、攻速、射程、范围）

5. **UI系统**
   - HUD (`src/components/GameHUD.tsx`): 血量、经验、时间、击杀数
   - 升级界面 (`src/components/LevelUpScreen.tsx`): 3选1升级选项
   - 主菜单 (`src/components/MenuScreen.tsx`)
   - 游戏结束 (`src/components/GameOverScreen.tsx`): 统计数据展示

### 武器系统

可用武器:
- ⚡ 吸血鬼杀手 (WHIP): 初始武器
- 🪄 魔法杖 (WAND)
- 🔪 飞刀 (KNIFE)
- 🪓 战斧 (AXE)
- 🧄 大蒜光环 (GARLIC)
- ✝️ 圣十字 (CROSS)

每个武器可升级至8级

### 敌人类型

- 👻 幽灵 (GHOST): 基础敌人，半透明效果
- 🧛 吸血鬼 (VAMPIRE): 中等难度，带斗篷
- 🎃 南瓜BOSS (PUMPKIN_BOSS): 60秒后出现的Boss
- 🧛‍♂️ 吸血鬼领主 (VAMPIRE_LORD): 高级Boss

## 项目结构

```
src/
├── types/
│   └── game.ts           # 游戏核心类型定义
├── store/
│   └── gameStore.ts      # Zustand状态管理
├── components/
│   ├── Game3DScene.tsx   # 3D场景渲染
│   ├── PlayerController.tsx  # 玩家控制
│   ├── GameEngine.tsx    # 游戏逻辑引擎
│   ├── GameHUD.tsx       # 游戏HUD
│   ├── MenuScreen.tsx    # 主菜单
│   ├── LevelUpScreen.tsx # 升级界面
│   └── GameOverScreen.tsx # 游戏结束
└── App.tsx               # 主应用组件
```

## 开发命令

- `npm install` - 安装依赖
- `npm run dev` - 开发服务器
- `npm run build` - 构建生产版本
- `npm run preview` - 预览构建

## 移动端适配

### 陀螺仪控制
- 自动检测移动设备（屏幕宽度 < 768px）
- iOS 13+ 需要用户授权DeviceOrientation权限
- 倾斜范围: ±20度映射到移动方向
- 倾斜阈值: 5度（减少误触）

### 安全区域
所有UI元素使用`env(safe-area-inset-*)`适配刘海屏设备

## 性能优化

- Three.js场景使用阴影优化（PCFSoftShadowMap）
- 像素比限制为2（`Math.min(window.devicePixelRatio, 2)`）
- 构建输出包含代码分割警告（主包659KB，可进一步优化）

## 游戏设计特色

1. **万圣节氛围**: 紫黑色调、橙色光照、南瓜墓碑装饰
2. **3D视角**: 固定45度俯视角跟随玩家
3. **自动战斗**: 玩家专注移动躲避，武器自动瞄准最近敌人
4. **成长曲线**: 随时间增加敌人生成速率，玩家通过升级应对
5. **肉鸽体验**: 每局随机升级选项，不同武器组合策略

## 国际化（i18n）

- 集成 i18next + react-i18next + i18next-browser-languagedetector。
- 初始化于 src/i18n.ts，并在入口 main.tsx 通过 `import './i18n'` 加载。
- 支持语言：en / zh / ja，未匹配时回退到 en；开启 nonExplicitSupportedLngs 以映射 zh-CN/zh-TW → zh。
- 语言检测顺序：localStorage → querystring → navigator → htmlTag，结果缓存至 localStorage（键：i18nextLng）。
- 开始页面（MenuScreen）右上角提供语言切换（中文 / 日本語 / English），调用 `i18n.changeLanguage('zh'|'ja'|'en')` 并持久化。
- 文案获取规范：默认命名空间 `translation`。菜单 `t('menu.xxx')`，HUD/战斗内、升级、结算、武器、属性等均在 `combat.*` 与 `levelUp.*` path 下，调用示例 `t('combat.hp')`、`t('levelUp.badge.weapon')`。
- 文案键约定：weapon/stat 选项在 store 层使用 key（`nameKey`/`descriptionKey`），UI 端通过 `t(option.nameKey, option.nameParams)` 渲染；新增武器/属性时需同步定义多语言键值。
- 扩展新语言：在 resources 中新增语言块，或后续迁移为按语言拆分的 JSON 资源文件。
- 当前覆盖范围：主菜单 + 战斗 HUD（血量/经验/时间/击杀、音频开关、武器等级）+ 升级界面（标题、提示、徽章、选项内容）+ 游戏结算（统计、按钮）。其余界面可按需追加。

## 未来优化建议

1. **代码分割**: 当前主bundle较大，建议使用动态导入
2. **音效系统**: 可添加背景音乐和武器/击杀音效
3. **更多内容**: 
   - 额外的武器和敌人类型
   - 被动技能系统
   - 成就系统
4. **性能优化**: 
   - 敌人数量过多时使用对象池
   - LOD系统（距离远的敌人降低细节）
