# 色温白平衡助手 · WB Guide

一个离线的安卓色温 / 白平衡查询工具，面向人像摄影：查询各时段、各场景的环境色温与相机白平衡建议，并给出「氛围感 + 肤色正常」同时成立的实拍方案。

界面为单页 WebView 应用（原生 HTML / CSS / JavaScript），APK 通过 GitHub Releases 发布。

## 功能

- **色温页**：1000K–12000K 滑块与手动输入，实时给出 sRGB 颜色、HEX、视觉特征、最接近的光源；RGB / HEX 点击复制；常用光源速查。
- **场景页**：10 个人像拍摄场景（蓝调时刻、黄金时刻、上午 / 下午、正午阳光、阴天 / 雨天、日落后傍晚、城市夜景、Live House、咖啡店 / 书店、车库）；每个场景给出环境色温、相机白平衡建议与「01 定氛围 → 02 保肤色」两步拍摄法。
- **图鉴页**：24 种常见光源色温图鉴，点击跳回色温页查看对应颜色。
- **离线优先**：除「点击页脚版本胶囊检查更新」外不发起任何网络请求，无账号、无统计、无后台服务。
- **更新检查**：点击页脚 `v1.x` 胶囊，读取 GitHub Releases 最新版本；发现新版本时用系统浏览器打开发布页 / APK 下载链接；网络失败不影响离线使用。

## 下载与安装

- 发布版本（APK）见 [Releases](https://github.com/MrHey78/wbguide/releases)。
- 下载 APK 后由系统安装器安装；首次安装需要允许「安装未知来源应用」。
- 后续版本沿用同一签名即可覆盖升级。构建默认使用本地 `android/keystore/debug.keystore` 签名，**请自行备份该文件且不要公开**；丢失后旧版本无法直接覆盖升级。

## 更新检查机制

- 仅在点击页脚版本胶囊时发起一次请求：`GET https://api.github.com/repos/MrHey78/wbguide/releases/latest`。
- 应用读取最新 Release 的 `tag_name` 与当前版本比较（如 `v1.5` > `v1.4`）；若有新版本，展示更新说明，并通过系统浏览器打开发布页或 APK 附件地址。
- 未登录 GitHub 的 API 有每小时 60 次的 IP 限额；仓库必须为 **Public**，否则匿名请求会得到 404。
- Android 端通过原生桥 `AndroidUpdate` 使用 `HttpURLConnection` 请求（绕开 WebView `file://` 跨域限制），并只允许打开 `https://github.com/...` 链接；网页原型直接打开时走浏览器 `fetch` 回退。
- 相关配置与文案集中在 `prototype/js/data.js` 的 `update` 字段；原生权限仅新增 `android.permission.INTERNET`。

## 色温口径

- 色温 → 颜色遵循 **CIE 15:2004 Colorimetry**：色温定义为 Planck 辐射体温度；黑体色度由 CIE 1931 2° 标准色度观察者（360–830 nm，5 nm）对 Planck 定律积分得到，第二辐射常数 `c2 = 1.4388e-2 m·K`。
- 由 CIE xy 转 XYZ，再按 IEC 61966-2-1 转 sRGB（D65 白点；线性 RGB 按最大通道归一化后做 sRGB 传递函数）。
- 运行时使用 1000–12000K、每 50K 的 CIE xy 查找表并线性插值。
- 参考值：`2800K = #FFB060 / rgb(255,176,96)`；`2856K（CIE 标准光源 A）= #FFB264`；`4000K = #FFD3A5 / rgb(255,211,165)`。
- CIE 标准光源色温：A = 2856K、D50 = 5003K、D55 = 5503K、D65 = 6504K、D75 = 7504K；摄影钨丝灯 A 型 3200K / B 型 3400K 为摄影标准，不是 CIE 光源 A。
- 建议区遵循「以真实还原为起点，向 5500K 微调」，补光以 5600K 裸灯 / 可调色温 LED / 反光板为主，不使用 CTO 色片。

## 目录结构

```text
.
├── prototype/                 # 前端原型（纯静态，可直接打开 index.html）
│   ├── index.html
│   ├── css/styles.css
│   ├── js/data.js             # 全部内容配置（场景 / 文案 / 预设 / 光源 / 更新配置）
│   ├── js/app.js              # 色温算法、渲染、交互、更新检查
│   └── screenshots/           # 本地验收截图（旧版，待刷新）
├── android/
│   ├── AndroidManifest.xml
│   ├── build.sh               # aapt2 → jar 追加 assets → javac → d8 → zipalign → apksigner
│   ├── src/com/mrhey/wbguide/MainActivity.java
│   ├── res/
│   ├── build/                 # 构建中间产物（不提交）
│   ├── keystore/              # 本地签名（不提交）
│   └── dist/                  # APK 产物（不提交，发布到 Releases）
├── .toolchain/                # 本地 JDK 17 / Android SDK（不提交）
└── LICENSE
```

## 本地运行

直接双击 `prototype/index.html`，或：

```bash
python -m http.server 8080 -d prototype
```

双击打开时，更新检查走浏览器 `fetch`，其余功能与 APK 一致。

## 构建 APK

环境要求（脚本按以下路径查找）：

- JDK 17：`.toolchain/jdk/jdk-17.0.2`
- Android SDK：`.toolchain/android-sdk/`，包含 `platforms/android-35/android.jar` 与 `build-tools/35.0.0/`（`aapt2` / `d8` / `zipalign` / `apksigner`、`lib/d8.jar`、`lib/apksigner.jar`）

在 Git Bash / WSL 中执行：

```bash
bash android/build.sh
```

脚本会：

1. 自动把 `AndroidManifest.xml` 的 `versionName` 小版本 +1、`versionCode` +1，并回写 `prototype/js/data.js` 的 `CONFIG.version`；
2. 仅打包 `index.html`、`css/`、`js/data.js`、`js/app.js` 到 assets；
3. 生成 `android/dist/wb-guide-<versionName>.apk`（debug keystore 签名）并做 `apksigner verify`。

> 构建前请确认命令与版本递增符合预期；首次构建缺少 keystore 时脚本会自动生成 `android/keystore/debug.keystore`。

## 发布新版本

1. 构建得到 `android/dist/wb-guide-1.x.apk`，确认 `AndroidManifest.xml` 与 `data.js` 的版本号一致。
2. 提交版本变更并打标签（标签建议用 `v` + 版本号，例如 `v1.4`），推送到 `main`：

   ```bash
   git add -A
   git commit -m "release: v1.4"
   git tag v1.4
   git push origin main --tags
   ```

3. 打开 GitHub 仓库的 **Releases → Draft a new release**：选择标签 `v1.4`，填写标题与更新说明，上传对应的 `wb-guide-1.4.apk` 附件，然后 **Publish release**。
4. 已安装旧版本的用户点击页脚版本胶囊即可发现并下载新版本；未发布 Release 时点击胶囊会提示「暂无发布版本」。

注意：`releases/latest` 只返回已发布（非草稿、非预发布）的最新 Release，所以务必点击 Publish release；标签名中的版本号要与 APK 版本号一致。

## 隐私

- 应用不收集、不上传任何个人数据，不含统计 SDK 与广告。
- 仅当你主动点击版本胶囊时，向 `api.github.com` 查询公开的 Release 信息；下载由系统浏览器完成。
- 剪贴板仅在点击 RGB / HEX 卡片时写入对应色值。

## License

[MIT](LICENSE) © 2026 Mr.Hey
