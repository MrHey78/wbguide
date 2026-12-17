# 色温白平衡助手 · WB Guide

一个离线的安卓色温 / 白平衡 / HSL色轮查询工具，面向人像摄影：查询各时段、各场景的环境色温与相机白平衡建议，并给出「氛围感 + 肤色正常」同时成立的实拍方案，支持从色轮上查询HSL，并推荐类比色、互补色。

界面为单页 WebView 应用（原生 HTML / CSS / JavaScript），APK 通过 GitHub Releases 发布。

> 当前版本 **v1.5.1**（versionCode 7），见 [v1.5.1 Release](https://github.com/MrHey78/wbguide/releases/tag/v1.5.1)。
>
> 本次小版本更新：环形色谱图标、透明圆角、默认雾蓝与三位版本号规则。

## 功能

- **色温页**：1000K–12000K 滑块与手动输入，实时给出 sRGB 颜色、HEX、视觉特征、最接近的光源；RGB / HEX 点击复制；常用光源速查。
- **场景页**：10 个人像拍摄场景（蓝调时刻、黄金时刻、上午 / 下午、正午阳光、阴天 / 雨天、日落后傍晚、城市夜景、Live House、咖啡店 / 书店、车库）；每个场景给出环境色温、相机白平衡建议与「01 定氛围 → 02 保肤色」两步拍摄法。
- **图鉴页**：24 种常见光源色温图鉴，点击跳回色温页查看对应颜色。
- **色轮页**：首次打开默认展示与暖米色主界面互补的柔和雾蓝 `hsl(207,42%,43%)` / `#40729C`（白字对比 5.12:1，最近 CSS 色名 steelblue，ΔE00 6.3），已保存的个人取色会继续恢复。色环点击 / 拖动与 H（色相）、S（饱和度）、L（明亮度）三套滑块和数字框双向联动；当前颜色区实时显示近似 CSS 标准色名、HSL / HEX / RGB，可复制 HSL。五组推荐配色（单一色、类比色、互补色、分裂互补、三角形）采用层叠卡牌，支持触摸左右滑动、箭头、圆点与键盘切换，点击推荐色可回填为主色。色块角色 / 色名字号对齐「光源速查」主文字 11px，HEX / HSL 对齐其辅助文字 9px；卡牌高 190px、色块高 35px（按反馈较初稿放大约 20%）。
- **应用图标**：暖纸色圆角方块内是粗环形色谱，沿环清晰分出绿 → 黄 → 珊瑚橙红 → 洋红 → 蓝紫 → 青的连续过渡段落，中心保留品牌红点；圆角之外及图像最外圈完全透明，深色背景不会露出白色方角。各密度启动图标、网页品牌 mark 与 favicon 同源。
- **离线优先**：除「点击页脚版本胶囊检查更新」外不发起任何网络请求，无账号、无统计、无后台服务。色轮不加载外部资源。
- **零依赖**：前端不加载任何 npm 包或第三方资源。
- **更新检查**：点击页脚版本胶囊，读取 GitHub Releases 最新版本；支持 `X.Y` 与 `X.Y.Z` 三位版本号并按数字逐段比较。发现新版本时用系统浏览器打开发布页 / APK 下载链接；网络失败不影响离线使用。

## 下载与安装

- 当前发布版：[v1.5.1 Release](https://github.com/MrHey78/wbguide/releases/tag/v1.5.1) · [下载 wb-guide-1.5.1.apk](https://github.com/MrHey78/wbguide/releases/download/v1.5.1/wb-guide-1.5.1.apk)。APK 大小 185,772 字节，SHA-256 `4E0A66470E887560FE2E7287FC390DE1AFE0639BAA56403FA19635EB1030B324`。
- 下载 APK 后由系统安装器安装；首次安装需要允许「安装未知来源应用」。
- 后续版本沿用同一签名即可覆盖升级。构建默认使用本地 `android/keystore/debug.keystore` 签名，**请自行备份该文件且不要公开**；丢失后旧版本无法直接覆盖升级。

## 更新检查机制

- 仅在点击页脚版本胶囊时发起一次请求：`GET https://api.github.com/repos/MrHey78/wbguide/releases/latest`。
- 应用读取最新 Release 的 `tag_name` 与当前版本比较（如 `v1.5.10` > `v1.5.1` > `v1.5`）；若有新版本，展示更新说明，并通过系统浏览器打开发布页或 APK 附件地址。
- 相关配置与文案集中在 `prototype/js/data.js` 的 `update` 字段；原生权限仅新增 `android.permission.INTERNET`。

## 色温口径

- 色温 → 颜色遵循 **CIE 15:2004 Colorimetry**：色温定义为 Planck 辐射体温度；黑体色度由 CIE 1931 2° 标准色度观察者（360–830 nm，5 nm）对 Planck 定律积分得到，第二辐射常数 `c2 = 1.4388e-2 m·K`。
- 由 CIE xy 转 XYZ，再按 IEC 61966-2-1 转 sRGB（D65 白点；线性 RGB 按最大通道归一化后做 sRGB 传递函数）。
- 运行时使用 1000–12000K、每 50K 的 CIE xy 查找表并线性插值。
- 参考值：`2800K = #FFB060 / rgb(255,176,96)`；`2856K（CIE 标准光源 A）= #FFB264`；`4000K = #FFD3A5 / rgb(255,211,165)`。
- CIE 标准光源色温：A = 2856K、D50 = 5003K、D55 = 5503K、D65 = 6504K、D75 = 7504K；摄影钨丝灯 A 型 3200K / B 型 3400K 为摄影标准，不是 CIE 光源 A。
- 建议区遵循「以真实还原为起点，向 5500K 微调」，补光以 5600K 裸灯 / 可调色温 LED / 反光板为主，不使用 CTO 色片。

## 色轮口径与可维护规则

色轮是 sRGB 屏幕配色工具，色温页是 CIE 黑体 / 标准光源查询；两者采用同一套 8-bit sRGB 表达（RGB 写作 `rgb(r,g,b)`、HEX 大写 6 位）。不会把某一种色温近似当作任意 HSL 颜色的「名称」。

- **HSL ⇄ sRGB**：W3C CSS Color Module Level 4。`H=0°/360°` 为红、`120°` 为绿、`240°` 为蓝；S、L 为 0–100。sRGB 编码传递函数按 IEC 61966-2-1。
- **色名**：`prototype/js/data.js` 的 `wheel.namedColors` 收录 W3C CSS Color 4 的命名色（同义关键词去重后 139 个）。界面显示与当前颜色在 CIE L*a*b*（D65）下 CIEDE2000 距离最近的 CSS 色名，同时显示 ΔE00；它是「近似标准色名」，不会被包装成国标传统色名。W3C CSS 命名色官方只有英文关键词，没有配套中文名，因此界面保留英文关键词，不另造中文译名。
- **文字对比度**：WCAG 2.2；在黑白中选与底色对比度更高者（最差情况仍 ≥ 4.58:1）。
- **配色思路**：保留经典色相环的五种关系——单一色（同 H/S，L 向两侧移动 ±20 个百分点）、类比色（±30°）、互补色（180°）、分裂互补（+150° / +210°）、三角形（+120° / +240°）。互补色组第 3 色为互补色与白色在 sRGB 中混入 30% 的浅调。**以上角度与步进是配色设计规则，不是国标强制公式**；所有数值都集中在 `wheel.harmonyRules`，没有藏在渲染代码里。
- **不做随机配色**：每次推荐只由当前 HSL 与 `wheel.harmonyRules` 确定；每组第 1 色恒为主色，结果可复算。
- **文案集中维护**：色温 / 场景 / 图鉴原有文案和新增色轮文案都在 `prototype/js/data.js` 的 `APP_CONFIG`；色轮 HTML 骨架与页面文案由 `js/wheel.js` 按配置生成。

参考：[W3C CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/)、[WCAG 2.2](https://www.w3.org/TR/WCAG22/)。IEC 61966-2-1 为 sRGB 标准，CIEDE2000 对应 ISO/CIE 11664-6:2014（等同 CIE 142-2001）。

## 目录结构

```text
.
├── prototype/                    # 前端设计稿（纯静态，可直接打开 index.html）
│   ├── index.html                # 单页骨架；可见文案由 data.js 填入
│   ├── css/
│   │   ├── styles.css            # wbguide 暖米色视觉、四个页签共用样式
│   │   └── wheel.css             # 色轮调色台、当前颜色、层叠卡牌与手机适配
│   ├── js/
│   │   ├── data.js               # 内容配置：场景 / 文案 / 色名表 / 配色规则 / 更新
│   │   ├── color-core.js         # HSL⇄sRGB、CIEDE2000、WCAG 对比度、配色计算
│   │   ├── version-core.js       # 两位 / 三位版本号解析、比较与下一位规则
│   │   ├── app.js                # 色温算法、原有三页签、更新检查、公共提示
│   │   └── wheel.js              # 色环 Canvas、联动输入、剪贴板、推荐配色卡牌
│   ├── assets/
│   │   └── app-icon-192.png      # 网页品牌 mark 与 favicon，和安卓图标同源
│   └── tests/
│       ├── color-core.test.cjs   # 算法与标准参考值测试
│       ├── project-config.test.cjs # 页签 / 配置 / 离线资源 / 依赖约束检查
│       ├── version.test.cjs       # 三位版本号比较、自动递增规则
│       └── icon.test.cjs          # 图标 RGBA 与圆角透明像素校验
├── android/
│   ├── AndroidManifest.xml
│   ├── next-version.cjs          # 构建用版本号计算（仅输出下一个版本，不写文件）
│   ├── build.sh                  # aapt2 → jar 追加 assets → javac → d8 → zipalign → apksigner
│   ├── src/com/mrhey/wbguide/MainActivity.java
│   └── res/
└── LICENSE
```

## 本地运行

直接双击 `prototype/index.html`，或：

```bash
python -m http.server 8080 -d prototype
```

双击打开时，更新检查走浏览器 `fetch`，其余功能与 APK 一致。色轮页在 `file://` 或静态服务器下均可离线运行；在 Android WebView 内，HSL 复制优先走 `AndroidClipboard` 原生桥，网页环境回退到浏览器剪贴板。

## 本地验证

```bash
node --test prototype/tests/color-core.test.cjs prototype/tests/project-config.test.cjs prototype/tests/version.test.cjs prototype/tests/icon.test.cjs
```

色轮算法测试覆盖：CSS Color 4 基础色与参考色 `#A1E633`、默认雾蓝 `#40729C`（互补色相、白字对比 ≥ 4.5:1）、RGB/HSL 往返、CIEDE2000 已发表参考对、139 个标准色名唯一性、明度极值下三色仍不同、五组色相角与 sRGB 浅调、WCAG 对比度。项目约束检查覆盖：第四页签位置、默认色配置、文案仅在 data.js、只引用本地资源、运行时无 poline / node_modules、无独立「色环研究所」页面。另有版本测试（`1.5.1 < 1.5.2 < 1.5.10 < 1.6 < 2.0`、自动递增）及启动图标 / favicon 的真实 RGBA 像素测试（四角与最外圈 alpha = 0）。

## 构建 APK

环境要求（脚本按以下路径查找）：

- JDK 17：`.toolchain/jdk/jdk-17.0.2`
- Android SDK：`.toolchain/android-sdk/`，包含 `platforms/android-35/android.jar` 与 `build-tools/35.0.0/`（`aapt2` / `d8` / `zipalign` / `apksigner`、`lib/d8.jar`、`lib/apksigner.jar`）

在 Git Bash / WSL 中执行以下命令（需要 Node.js 计算版本号，当前环境已具备）。当前 v1.5.1 已用 `--patch` 构建。

- 常规更新：`bash android/build.sh` —— 默认第二位 +1；`1.5 -> 1.6`，`1.5.1 -> 1.6`。
- 特别小的更新：`bash android/build.sh --patch` —— 说明后只加第三位；`1.5 -> 1.5.1`，`1.5.1 -> 1.5.2`。
- 第一位不自动修改；`versionCode` 每次构建仍 +1。查看规则而不构建：`bash android/build.sh --help`。

脚本会：

1. 按上述规则把 `AndroidManifest.xml` 的 `versionName` 升级、`versionCode` +1，并回写 `prototype/js/data.js` 的 `APP_CONFIG.version`；
2. 打包 `index.html`、`css/`（含 `wheel.css`）、`assets/`（网页品牌图标）与运行时脚本 `js/data.js`、`js/app.js`、`js/color-core.js`、`js/version-core.js`、`js/wheel.js` 到 assets；不带测试、临时文件或任何 `node_modules`；
3. 生成 `android/dist/wb-guide-<versionName>.apk`（debug keystore 签名）并做 `apksigner verify`。最近一次已构建产物为 `android/dist/wb-guide-1.5.1.apk`。

## 发布新版本

1. 构建得到 `android/dist/wb-guide-<版本号>.apk`，确认 `AndroidManifest.xml` 与 `data.js` 的版本号一致。
2. 提交版本变更并打标签（标签用 `v` + 完整版本号，例如 `v1.5.1`），推送到 `main`：

   ```bash
   git add -A
   git commit -m "release: v1.5.1"
   git tag v1.5.1
   git push origin main --tags
   ```

3. 打开 GitHub 仓库的 **Releases → Draft a new release**：选择对应标签，填写标题与更新说明，上传对应的 `wb-guide-<版本号>.apk` 附件，然后 **Publish release**。
4. 已安装旧版本的用户点击页脚版本胶囊即可发现并下载新版本；未发布 Release 时点击胶囊会提示「暂无发布版本」。

注意：`releases/latest` 只返回已发布（非草稿、非预发布）的最新 Release，所以务必点击 Publish release；标签名中的版本号要与 APK 版本号一致。

## 隐私

- 应用不收集、不上传任何个人数据，不含统计 SDK 与广告。
- 仅当你主动点击版本胶囊时，向 `api.github.com` 查询公开的 Release 信息；下载由系统浏览器完成。
- 剪贴板仅在点击色温页的 RGB / HEX 卡片或色轮页的「复制 HSL」时写入对应色值。

## License

[MIT](LICENSE) © 2026 Mr.Hey
