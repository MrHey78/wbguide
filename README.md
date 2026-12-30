# 色温白平衡助手 · WB Guide

一个离线的安卓摄影光线与色彩查询工具，面向人像摄影：查询各时段、各场景的环境色温与相机白平衡建议，给出「氛围感 + 肤色正常」同时成立的实拍方案；同时提供 HSL 色轮配色与黄金时刻、蓝调时刻的四时段「光影」规划。

界面为单页 WebView 应用（原生 HTML / CSS / JavaScript），APK 通过 GitHub Releases 发布。

> 当前版本 **v1.6.1**（versionCode 8），见 [v1.6.1 Release](https://github.com/MrHey78/wbguide/releases/tag/v1.6.1)。
>
> v1.6.1 更新：新增第五页签「光影」，提供四个摄影时段、日出 / 太阳正午 / 日落、实时状态、拍摄地时区、离线附近城市、可选地图选点与标签复制具体时间段；Android 端启用 WebView 定位权限。来源列表为纯文本，安装包默认不包含任何地图 Key 或安全密钥。

## 功能

- **色温页**：1000K–12000K 滑块与手动输入，实时给出 sRGB 颜色、HEX、视觉特征、最接近的光源；RGB / HEX 点击复制；常用光源速查。
- **场景页**：10 个人像拍摄场景（蓝调时刻、黄金时刻、上午 / 下午、正午阳光、阴天 / 雨天、日落后傍晚、城市夜景、Live House、咖啡店 / 书店、车库）；每个场景给出环境色温、相机白平衡建议与「01 定氛围 → 02 保肤色」两步拍摄法。
- **图鉴页**：24 种常见光源色温图鉴，点击跳回色温页查看对应颜色。
- **色轮页**：首次打开默认展示与暖米色主界面互补的柔和雾蓝 `hsl(207,42%,43%)` / `#40729C`（白字对比 5.12:1，最近 CSS 色名 steelblue，ΔE00 6.3），已保存的个人取色会继续恢复。色环点击 / 拖动与 H（色相）、S（饱和度）、L（明亮度）三套滑块和数字框双向联动；当前颜色区实时显示近似 CSS 标准色名、HSL / HEX / RGB，可复制 HSL。五组推荐配色（单一色、类比色、互补色、分裂互补、三角形）采用层叠卡牌，支持触摸左右滑动、箭头、圆点与键盘切换，点击推荐色可回填为主色。色块角色 / 色名字号对齐「光源速查」主文字 11px，HEX / HSL 对齐其辅助文字 9px；卡牌高 190px、色块高 35px。
- **光影页**：四个摄影惯用时段（默认 -6°/-4°/+6°）、日出 / 太阳正午 / 日落、当前状态、拍照场景联动、拍摄地时区自动识别与手动覆盖、跨日 `+1/−1` 标记；太阳位置与时段计算端上完成，时区识别与定位城市名都使用随包离线数据。自动定位显示「附近城市 · 城市名」与四位小数经纬度；点击每个时段行左侧的「高度角」或「±1 小时」标签，会复制该行具体时间段（如「高度角 06:25 – 06:35」）。底部「口径与计算依据」折叠区列明 PhotoPills 摄影惯例、NOAA 等可复核来源名称，以及 GeoNames 城市数据署名；来源为纯文本，不提供超链接。
- **离线优先**：色温、场景、色轮、光影计算与自动定位的城市名都在端上完成；除点击页脚版本胶囊检查更新，以及用户主动填入自己的 Key 启用可选在线地图 SDK 外，不发起网络请求。定位坐标不上传，无账号、无统计、无后台服务。
- **零 npm 运行时依赖**：页面资源全部是本地文件；时区边界数据（tz-lookup 6.1.25，CC0）与城市地名数据（GeoNames cities15000 派生，CC BY 4.0）随包分发，不从 CDN 拉取。
- **可选地图**：高德 / 腾讯 / 百度 / 天地图四家提供适配；用户可按需在 App 内填写自己申请的 Web 端 Key。安装包默认不含 Key，未配置地图时可直接手输经纬度，离线功能不受影响。
- **更新检查**：点击页脚版本胶囊，读取 GitHub Releases 最新版本；支持 `X.Y` 与 `X.Y.Z` 三位版本号并按数字逐段比较。发现新版本时用系统浏览器打开发布页 / APK 下载链接；网络失败不影响离线使用。

## 光影口径与数据

- 默认高度角口径为蓝调 `-6° → -4°`、黄金 `-4° → +6°`（`-6° / -4° / +6°` 为 PhotoPills 摄影惯例，**不是国家标准**，也不是已核实的巧摄默认值）；可在页面「自定义角度」中调整三个角度与日出日落前后窗口。
- 日出 / 日落按 NOAA / Meeus 公式计算，采用太阳上缘切地平线的 `-0.833°` 折算；太阳正午取太阳中心中天（时角 0），不是高度角峰值。NOAA 给出的理论精度为纬度绝对值 ≤72° 约 1 分钟、>72° 可至 10 分钟；地形遮挡、海拔与逐时大气折射未建模。
- 另有独立的「日出日落前后 1 小时」经验窗口口径，与高度角口径并列显示；默认 ±60 分钟，可调 15～180 分钟。
- 时间按拍摄地时区显示：经纬度经 tz-lookup 离线映射为 IANA 时区，由 `Intl.DateTimeFormat` 处理夏令时；可在「拍摄地时区」手动覆盖。日期表示拍摄地当地日期，跨当地午夜或跨日时标注 `+1` / `−1`。
- 自动定位城市名来自随包 GeoNames cities15000 的离线近似：在 200 km 范围内按距离与人口加权选取附近城市，不代表法定行政区划边界，也不参与太阳和时区计算；200 km 内无城市时回退为「当前位置」。
- 页面底部保留完整口径说明与可复核来源：NOAA 计算详情 / 术语、中国气象局、全国科学技术名词审定委员会、PhotoPills Golden / Blue Hour、GB/T 35231-2017、GeoNames cities15000。

## 下载与安装

- 当前发布版：[v1.6.1 Release](https://github.com/MrHey78/wbguide/releases/tag/v1.6.1) · [下载 wb-guide-1.6.1.apk](https://github.com/MrHey78/wbguide/releases/download/v1.6.1/wb-guide-1.6.1.apk)。
- APK 信息：版本 **1.6.1**（versionCode 8），大小 **919,531 字节**，SHA-256 `F6577EEFDB68D74F63F721FF70B26A94E2C3137174B3D4547F53976CFA40E19C`；包名 `com.mrhey.wbguide`，minSdk 24 / targetSdk 34。
- 下载 APK 后由系统安装器安装；首次安装需要允许「安装未知来源应用」。若手机已安装旧版，安装前请确认签名是否兼容。
- **签名说明**：v1.6.1 使用新生成的本地 debug keystore 签名，与 v1.5.1 的签名不同；如手机已安装 v1.5.1，需要先卸载旧版（会清除应用本地数据，包括已保存的取色、位置与设置），再安装 v1.6.1。后续版本应继续使用同一把 keystore，才能覆盖升级；请自行备份且不要公开该文件。
- 公开 APK 默认不携带地图 Key / 安全密钥。需要使用在线地图时，在「光影」页的「配置地图 Key」中自行填写对应服务商的 Web 端 Key，Key 只保存在本机；不配置时可手输经纬度，其余光影功能不受影响。

## 更新检查机制

- 仅在点击页脚版本胶囊时发起一次请求：`GET https://api.github.com/repos/MrHey78/wbguide/releases/latest`。
- 应用读取最新 Release 的 `tag_name` 与当前版本比较（如 `v1.6.10` > `v1.6.1` > `v1.6`）；若有新版本，展示更新说明，并通过系统浏览器打开发布页或 APK 附件地址。
- 相关配置与文案集中在 `prototype/js/data.js` 的 `update` 字段；更新检查只需 `android.permission.INTERNET`。定位权限仅在用户进入「光影」并自动定位时请求，不用于更新检查。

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
- **文案集中维护**：色温 / 场景 / 图鉴原有文案、色轮文案与光影文案都在 `prototype/js/data.js` 的 `APP_CONFIG`；色轮 HTML 骨架与页面文案由 `js/wheel.js` 按配置生成。

参考：[W3C CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/)、[WCAG 2.2](https://www.w3.org/TR/WCAG22/)。IEC 61966-2-1 为 sRGB 标准，CIEDE2000 对应 ISO/CIE 11664-6:2014（等同 CIE 142-2001）。

## 目录结构

```text
.
├── prototype/                    # 前端源码（纯静态，可直接打开 index.html）
│   ├── index.html                # 单页骨架；可见文案由 data.js 填入
│   ├── css/
│   │   ├── styles.css            # wbguide 暖米色视觉、五个页签共用样式
│   │   ├── wheel.css             # 色轮调色台、当前颜色、层叠卡牌与手机适配
│   │   └── light.css             # 光影状态、位置、四时段网格、来源与地图样式
│   ├── js/
│   │   ├── data.js               # 内容配置：场景 / 文案 / 色名表 / 配色规则 / 更新
│   │   ├── color-core.js         # HSL⇄sRGB、CIEDE2000、WCAG 对比度、配色计算
│   │   ├── version-core.js       # 两位 / 三位版本号解析、比较与下一位规则
│   │   ├── tz-lookup.js          # 随包离线经纬度 → IANA 时区（CC0）
│   │   ├── tz-lookup-LICENSE.txt # tz-lookup 许可文本
│   │   ├── time-core.js          # IANA 时区格式化、夏令时、当地日期 / 日偏移
│   │   ├── solar-core.js         # NOAA / Meeus 太阳位置与四时段计算内核
│   │   ├── city-lookup.js        # GeoNames cities15000 派生的离线附近城市查询
│   │   ├── city-lookup-LICENSE.txt # 城市数据署名、改动说明与 CC BY 4.0 链接
│   │   ├── map-config.js         # 四家地图 Key 占位符；开源构建默认不注入
│   │   ├── light-map.js          # 四家地图 SDK 适配与坐标转换
│   │   ├── light.js              # 光影页交互、定位、时区、复制与地图配置
│   │   ├── app.js                # 色温算法、原有三页签、更新检查、公共提示
│   │   └── wheel.js              # 色环 Canvas、联动输入、剪贴板、推荐配色卡牌
│   ├── assets/
│   │   └── app-icon-192.png      # 网页品牌 mark 与 favicon，和安卓图标同源
│   └── tests/
│       ├── color-core.test.cjs   # 色轮算法与标准参考值测试
│       ├── project-config.test.cjs # 页签 / 配置 / 离线资源 / Key 默认隔离约束
│       ├── version.test.cjs      # 三位版本号比较、自动递增规则
│       ├── icon.test.cjs         # 图标 RGBA 与圆角透明像素校验
│       ├── solar-core.test.cjs   # 太阳时刻、四时段、状态、跨日与坐标转换
│       ├── time-core.test.cjs    # 时区、夏令时、日期变更线
│       └── city-lookup.test.cjs  # 离线城市名、边界、体积与署名
├── android/
│   ├── AndroidManifest.xml
│   ├── next-version.cjs          # 构建用版本号计算（仅输出下一个版本，不写文件）
│   ├── build.sh                  # aapt2 → jar 追加 assets → javac → d8 → zipalign → apksigner
│   ├── secrets.env.example       # 地图 Key 变量名与申请提示；真实 secrets.env 被忽略
│   ├── icon/ic_launcher-512.png  # 启动图标主图
│   ├── src/com/mrhey/wbguide/MainActivity.java # WebView 壳、剪贴板、定位权限
│   └── res/                      # 图标、主题与字符串资源
├── .gitignore                    # 忽略构建产物、签名、地图 Key、内部文档与临时文件
├── LICENSE                       # MIT
└── README.md
```

## 本地运行

直接双击 `prototype/index.html`，或：

```bash
python -m http.server 8080 -d prototype
```

双击打开时，更新检查走浏览器 `fetch`，其余功能与 APK 一致。色轮页与光影页在 `file://` 或静态服务器下均可离线运行；在 Android WebView 内，HSL 复制优先走 `AndroidClipboard` 原生桥，网页环境回退到浏览器剪贴板。光影页复制具体时间段、色温 / 色轮复制颜色值都不需要联网。在线地图需要自行在页面内填写对应服务商的 Web 端 Key，并遵守其域名白名单要求。

## 本地验证

```bash
node --test prototype/tests/*.test.cjs
```

共 44 项测试：色轮算法（CSS Color 4、默认雾蓝、CIEDE2000、139 个标准色名、WCAG）、版本规则、图标 RGBA、太阳时刻 / 四时段 / 极值 / 当前状态、IANA 时区与跨日、离线城市名及边界、配置与离线资源约束。项目约束检查覆盖：第五页签「光影」、文案集中在 `data.js`、只引用本地资源、源码无真实地图 Key、Key 注入默认关闭、来源为纯文本、复制按钮复制具体时间段、运行时无 poline / node_modules。

## 构建 APK

环境要求（脚本按以下路径查找）：

- JDK 17：`.toolchain/jdk/jdk-17.0.2`
- Android SDK：`.toolchain/android-sdk/`，包含 `platforms/android-35/android.jar` 与 `build-tools/35.0.0/`（`aapt2` / `d8` / `zipalign` / `apksigner`、`lib/d8.jar`、`lib/apksigner.jar`）

在 Git Bash / WSL 中执行以下命令（需要 Node.js 计算版本号）。v1.6.1 由 AndroidManifest 的 `1.6.0` / versionCode 7 使用 `--patch` 构建，当前 AndroidManifest 与 `data.js` 均为 **1.6.1 / versionCode 8**。

- 常规更新：`bash android/build.sh` —— 默认第二位 +1；`1.5 -> 1.6`，`1.6.1 -> 1.7`。
- 特别小的更新：`bash android/build.sh --patch` —— 只加第三位；`1.5 -> 1.5.1`，`1.6.1 -> 1.6.2`。
- 第一位不自动修改；`versionCode` 每次构建仍 +1。查看规则而不构建：`bash android/build.sh --help`。

脚本会：

1. 按上述规则把 `AndroidManifest.xml` 的 `versionName` 升级、`versionCode` +1，并回写 `prototype/js/data.js` 的 `APP_CONFIG.version`；
2. 打包 `index.html`、`css/`（含 `wheel.css`、`light.css`）、`assets/`（网页品牌图标）、运行时脚本与随包数据（`solar-core.js`、`time-core.js`、`tz-lookup.js`、`city-lookup.js`、`light.js`、`light-map.js` 等）到 assets；不带测试、临时文件、node_modules 或密钥文件；
3. **默认不注入地图 Key**：`map-config.js` 保持源码占位符，构建日志明确显示「未注入地图 Key」。仅维护者本地自测时可显式设置 `WBGUIDE_INJECT_MAP_KEYS=1` 读取被忽略的 `android/secrets.env`；该产物含可提取的 Key，**不得公开发布**。开源发布请始终使用不带该变量的默认构建；
4. 生成 `android/dist/wb-guide-<versionName>.apk`（debug keystore 签名）并做 `apksigner verify`。v1.6.1 发布产物为 `android/dist/wb-guide-1.6.1.apk`，919,531 字节，SHA-256 `F6577EEFDB68D74F63F721FF70B26A94E2C3137174B3D4547F53976CFA40E19C`；不含地图 Key / 安全密钥。

v1.6.1 的 debug keystore 生成于 2026-12-30，证书 SHA-256 为 `2473db7a8ee46b24d68a18b601f612a72a5b6a3be410d69851be32cfc3bdc9c7`；它与 v1.5.1 的签名不同。该 keystore 不提交仓库，维护者需自行安全备份；后续版本沿用同一签名才能覆盖升级。

## 发布新版本

1. 使用**默认无 Key 构建**得到 `android/dist/wb-guide-<版本号>.apk`，确认 `AndroidManifest.xml` 与 `data.js` 的版本号一致，并校验 APK 的 SHA-256、签名与 `map-config.js` 为占位符。
2. 提交前检查 `git status --short` 与 `git diff --cached`，确认没有把 `android/secrets.env`、`key/`、keystore、`tmp/`、`android/build/`、`android/dist/`、内部文档或任何真实密钥加入版本控制。
3. 提交版本变更并打标签（标签用 `v` + 完整版本号，例如 `v1.6.1`），推送到 `main`：

   ```bash
   git add -A
   git commit -m "release: v1.6.1"
   git tag v1.6.1
   git push origin main --tags
   ```

4. 打开 GitHub 仓库的 **Releases → Draft a new release**：选择对应标签，填写标题与更新说明，上传对应的 `wb-guide-<版本号>.apk` 附件，然后 **Publish release**。
5. 已安装旧版本的用户点击页脚版本胶囊即可发现并下载新版本；未发布 Release 时点击胶囊会提示「暂无发布版本」。

注意：`releases/latest` 只返回已发布（非草稿、非预发布）的最新 Release，所以务必点击 Publish release；标签名中的版本号要与 APK 版本号一致。

## 隐私

- 应用不收集、不上传任何个人数据，不含统计 SDK 与广告。
- 仅在主动点击版本胶囊时，向 `api.github.com` 查询公开的 Release 信息；下载由系统浏览器完成。
- 自动定位的经纬度只在本机用于计算与离线城市查询，不上传。城市名来自随包 GeoNames 数据，不调用在线逆地理编码；Android 定位权限仅在用户进入「光影」并触发自动定位时请求。
- 只有用户主动填写并启用地图 Key 后，页面才会加载对应地图 SDK；Key 只保存在本机。公开 APK 默认不含 Key，离线功能不依赖地图。
- 剪贴板仅在点击色温页的 RGB / HEX 卡片、色轮页的「复制 HSL」或光影页的「高度角」/「±1 小时」标签时写入对应色值或具体时间段；不写入“时段”泛称。

## License

[MIT](LICENSE) © 2026 Mr.Hey

随包第三方数据：

- 时区边界数据来自 [tz-lookup](https://github.com/darkskyapp/tz-lookup-oss) 6.1.25，CC0-1.0；许可文本见 `prototype/js/tz-lookup-LICENSE.txt`。
- 城市地名数据派生自 [GeoNames cities15000](https://download.geonames.org/export/dump/cities15000.zip)，CC BY 4.0；署名、改动说明和许可链接见 `prototype/js/city-lookup-LICENSE.txt`，应用内「可复核来源」也列明 GeoNames。
- OpenCC（opencc-js 1.4.2）只在维护者生成城市数据时用于繁体转简体，不随应用运行；详见城市数据许可文本。
