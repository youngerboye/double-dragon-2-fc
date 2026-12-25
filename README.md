# 双截龙 II：复仇（Double Dragon II: The Revenge）— FC 7关像素重制版

基于 **TypeScript + Vite + HTML5 Canvas + Web Audio API (2A03)** 构建的模块化现代复古清版动作游戏，零外部 CDN 依赖，支持离线运行、键盘双打、触控手柄与 USB/蓝牙手柄直连。

## 目录结构

```text
dd2-ts/
├── index.html             # 语义化入口页（纯离线，无外链 CDN）
├── package.json           # Vite + TypeScript 脚本配置
├── tsconfig.json          # 严格模式 TypeScript 配置
├── vite.config.ts         # 相对路径打包配置（兼容静态托管与桌面壳）
├── public/assets/         # 18 张独立 PNG/JPG 像素素材（支持浏览器独立缓存）
│   ├── bg_*.jpg           # 标题画与 5 套舞台背景
│   └── spr_*.png          # 12 套角色/杂兵/Boss 精灵图集
└── src/
    ├── types.ts           # 全量 TypeScript 数据结构定义
    ├── constants.ts       # 画布尺寸、走道边界与敌人属性表
    ├── assets.ts          # 独立图片加载器 + 白闪受击剪影预烘焙
    ├── font.ts            # 5x7 FC 像素位图字体渲染器
    ├── audio.ts           # Web Audio 2A03 芯片音频合成器（128步多段编曲 + 27种音效）
    ├── missions.ts        # 7 大经典关卡配置（含天花板尖刺、飞刺、消失浮台、过关大门）
    ├── input.ts           # 键盘 + 触控 + 标准 Gamepad API 手柄输入
    ├── state.ts           # 游戏状态、地形/机关判定、粒子/残影生成器
    ├── combat.ts          # 角色动作机、必杀技、格挡防反、敌人夹击与炸药 AI
    ├── renderer.ts        # 场景、机关、角色、HUD、剧情过场渲染器
    ├── style.css          # 纯离线暗色街机 UI 与 CRT 扫描线样式
    └── main.ts            # 60 FPS 固定步长主循环与界面事件绑定
```

## Windows 11 本地开发与运行

前提：本机已安装 [Node.js 20+](https://nodejs.org/)。

```powershell
# 1. 进入项目目录
cd G:\dd2-ts

# 2. 安装依赖（仅 vite 和 typescript）
npm install

# 3. 启动热更新开发服务器（自动打开浏览器 http://localhost:5173）
npm run dev

# 4. 类型检查 + 生产构建（输出到 dist/）
npm run build

# 5. 本地预览生产构建结果
npm run preview
```

## 打包成 Win11 原生单文件 `.exe`

本项目已内置零外部 DLL 依赖的 **Win11 原生 WebView2 桌面外壳**（`desktop/main.go`，已预编译产物在 `release/DoubleDragon2_FC_Win11.exe`，约 6.8 MB，直接双击即可运行，无浏览器地址栏和黑框终端，高分自动持久化保存在 `%AppData%\DoubleDragon2FC`）。

如果修改了 `src/` 代码需要重新生成 `.exe`（本机安装 [Go 1.22+](https://go.dev/) 即可）：

```powershell
npm run build:exe
```

也可以按需改用 Tauri v2（`npm install -D @tauri-apps/cli && npx tauri init && npx tauri build`）打包。
