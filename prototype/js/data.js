/* =========================================================
   色温白平衡助手 · 内容配置层
   ---------------------------------------------------------
   修改场景 / 文案 / 预设 / 光源，只改这一个文件。
   HTML 与 app.js 不写死任何场景内容。
   后续可把 APP_CONFIG 换成同结构的 JSON 注入，渲染层不变。
   ========================================================= */

window.APP_CONFIG = {
  /* 版本号：显示在页面最下方「色温白平衡助手 v1.x · Mr.Hey」。
     android/build.sh 每次构建会把这里回写为 AndroidManifest 的 versionName，
     保证页面显示的版本号与 APK 版本号始终一致。 */
  version: '1.6.1',

  kelvinMin: 1000,
  kelvinMax: 12000,
  defaultSceneId: 'golden-hour',
  defaultTab: 'color',
  /* 色温页“色感”名称按环境色温分段；只在这里维护文案与分界。 */
  kelvinNames: [
    { below: 1600, name: '烛火红' },
    { below: 2200, name: '暖橙光' },
    { below: 3000, name: '暖黄光' },
    { below: 4000, name: '暖白光' },
    { below: 5000, name: '中性白光' },
    { below: 6000, name: '日光白' },
    { below: 7000, name: '标准白光' },
    { below: 8000, name: '冷白光' },
    { below: 10000, name: '冷蓝光' },
    { below: 100000, name: '深天蓝' }
  ],

  tabs: [
    { id: 'color', label: '色温', meta: 'COLOR' },
    { id: 'scene', label: '场景', meta: 'SCENE' },
    { id: 'atlas', label: '图鉴', meta: 'ATLAS' },
    { id: 'wheel', label: '色轮', meta: 'WHEEL' },
    { id: 'light', label: '光影', meta: 'LIGHT' }
  ],

  ui: {
    appTitle: '色温白平衡助手',
    appSubtitle: '各时段 · 各场景的拍摄色温指南',
    brandTag: 'WB GUIDE',
    tabbarLabel: '功能页签',
    metaDescription: '色温白平衡助手：查询各时段与场景的环境色温、相机白平衡建议，并用色轮探索标准配色。',
    heroKicker: 'COLOR TEMPERATURE · 色温预览',
    heroRange: '1000 – 12000K',
    sliderTitle: '拖动滑块调整色温',
    tickStart: '1000K',
    tickWarm: '暖',
    tickLowerMid: '4000K',
    tickUpperMid: '6500K',
    tickDaylight: '日光',
    tickEnd: '12000K',
    tickCold: '冷蓝',
    tempUnit: 'K（开尔文）',
    applyLabel: '应用',
    ruleLead: '反直觉的一点：',
    ruleText: '环境 K 值越高，光越蓝；相机白平衡设得比环境高，画面反而更暖。',
    rgbLabel: 'RGB',
    hexLabel: 'HEX 色值',
    feelLabel: '色感',
    nearLabel: '相近光源',
    copyHint: '点击复制',
    adviceKicker: 'SHOOTING NOTES · 拍摄建议',
    switchScene: '切换场景 ↑',
    stepsTitle: '氛围 × 肤色 · 同时成立',
    formula: '拒绝死磕物理色温：把相机 K 值向 5500K 靠拢，用 5600K 裸灯补光，兼顾真实氛围与自然肤色。',
    wbLabel: '相机白平衡设定',
    envLabel: '环境真实色温',
    visualLabel: '视觉特征',
    sceneTitle: '时段 · 场景',
    sceneMeta: '点选看对应建议',
    presetTitle: '光源速查',
    presetMeta: '点一下切换色温',
    atlasTitle: '常见光源色温图鉴',
    atlasHint: '点选后跳到色温页查看',
    atlasCountSuffix: ' 种',
    footerNote: '数据为参考值 · 实拍建议用 RAW 并做白平衡包围',
    footerBrand: '色温白平衡助手',
    footerAuthor: '· Mr.Hey',

    messages: {
      invalidTemp: '请输入 {min} – {max} 之间的色温',
      appliedTemp: '已应用 {kelvin}K · {name}',
      switchedTemp: '已切换至 {kelvin}K · {name}',
      copiedValue: '已复制 {value}',
      sceneEnvSub: '场景环境色温 · {scene}',
      sceneEnvSubPlain: '场景环境色温',
      exploringSub: '自由探索中 · 建议仍为「{scene}」',
      exploringSubPlain: '自由探索色温',
      directionClose: '接近环境色温\n还原现场色彩',
      directionHigh: '比环境高约 {amount}K\n画面更暖',
      directionLow: '比环境低约 {amount}K\n画面更冷'
    },

    /* 色轮页签的全部可见文案；wheel.js 只负责渲染与交互。 */
    wheel: {
      panelAria: '色轮调色与推荐配色',
      studioKicker: 'COLOR WHEEL',
      studioTitle: '调色台',
      wheelTip: '点击或拖动色环取色',
      wheelAria: '色相与饱和度色环',
      wheelHelp: '在色环上点击或拖动可同时选择色相与饱和度：圆心向外饱和度递增，角度代表色相。键盘方向键左右调整色相，上下调整饱和度，按住 Shift 每次调整十。',
      controlsAria: 'HSL 参数调节',
      hueLabel: '色相',
      hueEn: 'HUE',
      hueUnit: '°',
      hueNumberAria: '色相数值，单位度',
      hueRangeAria: '色相滑块',
      saturationLabel: '饱和度',
      saturationEn: 'SATURATION',
      saturationUnit: '%',
      saturationNumberAria: '饱和度数值，单位百分比',
      saturationRangeAria: '饱和度滑块',
      lightnessLabel: '明亮度',
      lightnessEn: 'LIGHTNESS',
      lightnessUnit: '%',
      lightnessNumberAria: '明亮度数值，单位百分比',
      lightnessRangeAria: '明亮度滑块',
      liveBadge: 'LIVE',
      previewKicker: 'LIVE PREVIEW',
      currentTitle: '当前颜色',
      previewTag: '主色 / BASE COLOR',
      nameKicker: '近似标准色名',
      nameSource: 'W3C CSS Color 4 · CIEDE2000',
      nameDistance: 'ΔE00 {distance}',
      copyHsl: '复制 HSL',
      copied: '已复制',
      copyHslAria: '复制 HSL 色值：{value}',
      copiedAria: '已复制 HSL 色值：{value}',
      toastCopiedHsl: 'HSL 色值已复制',
      toastCopyFailed: '未能访问剪贴板，请手动选择 HSL 色值复制',
      harmoniesKicker: 'HARMONY RECIPES',
      harmoniesTitle: '推荐配色',
      harmoniesMeta: '05 组 · 左右滑动',
      harmoniesIntro: '以当前主色为起点，沿色相环展开五组三色搭配。点击任意色块可回填为主色。',
      deckAria: '五组推荐配色，可左右滑动切换',
      previous: '上一组配色',
      next: '下一组配色',
      deckCounter: '{current} / {total}',
      deckStatus: '第 {current} 组，共 {total} 组：{title}',
      swatchApply: '设为主色',
      swatchAria: '{role}，近标准色名 {name}（{hex}），{hsl}。点击设为主色',
      swatchTitle: '{role} · {name} · {hex} · 点击设为主色',
      paletteToasted: '已将「{role}」设为主色',
      paletteNote: '每组第 1 色为当前主色；互补色组另取互补色相的浅调，让三色层次更清楚。',
      standardsSummary: '计算依据',
      standardsBody: 'HSL ⇄ sRGB 按 W3C CSS Color 4；sRGB 传递函数按 IEC 61966-2-1；色名取 W3C CSS named colors 中 CIEDE2000 最接近者；文字深浅按 WCAG 2.2 对比度选择。配色角度与明度步进是经典色相环设计规则，并非国标强制公式，已全部列入 data.js 的 wheel.harmonyRules。',
      wheelCanvasAria: '{label}色环，色相 {h} 度，饱和度 {s}%，明亮度 {l}%'
    },

    /* 光影（黄金 / 蓝调时段）页的全部可见文案；light.js 只负责渲染与交互。 */
    light: {
      panelAria: '黄金时段与蓝调时段查询',
      statusKicker: 'LIGHT STATUS · 高度角口径',
      statusLocalBadge: '拍摄地当地时间',
      statusIn: '正处于 · {period}',
      statusInCarry: '正处于 · {period}（前一日太阳日）',
      statusInRemain: '距离结束还有 {duration}',
      statusNext: '距{period}开始还有 {duration}',
      statusDone: '今日四个时段已结束',
      statusNone: '今日无符合该高度角的光影时段',
      statusOtherDay: '当前查看 {date}，实时状态仅显示今天',
      statusOtherDayAction: '回到今天',
      dateYear: ' 年 ',
      dateMonth: ' 月 ',
      dateDay: ' 日 · 周',
      weekdays: '日一二三四五六',
      durationHoursMinutes: '{hours} 小时 {minutes} 分钟',
      durationHours: '{hours} 小时',
      durationMinutes: '{minutes} 分钟',
      durationLessThanMinute: '不到 1 分钟',
      locateKicker: 'LOCATION · 拍摄位置',
      locateTitle: '拍摄位置',
      locationCurrent: '当前位置',
      locationCity: '附近城市 · {city}',
      locationMap: '地图选点',
      locationManual: '手动坐标',
      btnLocate: '重新定位',
      btnLocating: '定位中…',
      btnMapSetup: '配置地图 Key',
      mapSetupTitle: '地图选点设置',
      mapSetupHint: '选择你常用的地图服务并填入自己申请的 Web 端 Key；Key 仅保存在本机，不上传。留空或关闭则使用手输经纬度。',
      mapProviderLabel: '地图服务',
      mapKeyPlaceholder: '请到所选地图开放平台自行申请 Web 端 Key',
      mapProviderHintFallback: '请选择地图服务并填入对应的浏览器端 Key。',
      btnEnableMap: '启用地图',
      btnDisableMap: '关闭地图',
      mapTip: '拖动地图或点击选点 · 按所选位置重算',
      mapLoading: '地图加载中…',
      mapEnabled: '地图选点已启用 · {provider}',
      mapDisabled: '未启用地图 · 手输经纬度',
      mapError: '地图加载失败：请检查 Key、安全密钥与域名白名单，可继续使用手输经纬度',
      mapFallback: '未启用地图选点，可手动输入经纬度',
      latLabel: '纬度',
      lngLabel: '经度',
      latPlaceholder: '例如 31.2040',
      lngPlaceholder: '例如 121.6010',
      btnApplyCoord: '应用坐标',
      timeZoneLabel: '拍摄地时区',
      timeZoneAuto: '自动 · {zone}',
      timeZoneHintAuto: '按经纬度自动识别（边界为近似值）；可手动选择时区。',
      timeZoneHintManual: '手动时区 · 选择“自动”恢复按经纬度识别。',
      dateLabel: '拍摄日期（拍摄地）',
      btnPrevDay: '前一天',
      btnNextDay: '后一天',
      btnToday: '今天',
      ruleAltitudeLabel: '太阳高度角',
      ruleClockLabel: '日出日落前后 {window}',
      ruleAltitudeShort: '高度角',
      ruleClockHourShort: '±{hours} 小时',
      ruleClockMinuteShort: '±{minutes} 分钟',
      customSummary: '自定义角度 · 蓝调 {blueStart}°～{blueEnd}° / 黄金 {blueEnd}°～{goldEnd}° · ±{window}',
      customHint: '可自定义摄影高度角口径：设蓝调起始、蓝调与黄金分界、黄金结束三个角度及日出日落前后窗口。需满足 蓝调起始 < 分界 < 黄金结束；默认值为摄影惯例，并非国家标准。',
      blueStartLabel: '蓝调起始角',
      blueEndLabel: '分界角',
      goldEndLabel: '黄金结束角',
      clockOffsetLabel: '日出日落前后（分钟）',
      btnApplyRules: '应用口径',
      btnResetRules: '恢复默认',
      periodsTitle: '四个光影时段',
      periodsMeta: '拍摄地时间 · +1 次日 / −1 前日',
      periodNames: {
        'morning-blue': { name: '清晨蓝调', en: 'MORNING BLUE', sceneId: 'blue-hour' },
        'morning-gold': { name: '清晨黄金', en: 'MORNING GOLD', sceneId: 'golden-hour' },
        'evening-gold': { name: '傍晚黄金', en: 'EVENING GOLD', sceneId: 'golden-hour' },
        'evening-blue': { name: '傍晚蓝调', en: 'EVENING BLUE', sceneId: 'blue-hour' }
      },
      periodDuration: '{minutes} 分钟',
      periodAngle: '{from}° → {to}°',
      clockBeforeSunrise: '日出前 {minutes} 分钟 → 日出',
      clockAfterSunrise: '日出 → 日出后 {minutes} 分钟',
      clockBeforeSunset: '日落前 {minutes} 分钟 → 日落',
      clockAfterSunset: '日落 → 日落后 {minutes} 分钟',
      periodUnavailable: '当日无此时段',
      periodReason: {
        'polar-day': '极昼：太阳全天未低于该高度角',
        'polar-night': '极夜：太阳全天未升至该高度角',
        'no-crossing': '该高度角当日未穿越（可能全天高于或低于）'
      },
      periodNameAria: '{name}，点击查看拍摄建议',
      copyRowTemplate: '{label} {time}',
      copyAria: '点击复制：{text}',
      sunTitle: '太阳时刻 · 辅助判断',
      sunLabels: { sunrise: '日出', noon: '太阳正午', sunset: '日落' },
      sunPolarDay: '全天在地平线上',
      sunPolarNight: '全天在地平线下',
      noteSummary: '口径与计算依据',
      noteAltitude: '本页默认口径（PhotoPills 摄影惯例）：蓝调 {blueStart}°～{blueEnd}°、黄金 {blueEnd}°～{goldEnd}°，按太阳中心几何高度角、不含折射；上升为清晨，下降为傍晚。默认的 -6°/-4°/+6° 组合来自 PhotoPills 的 Golden Hour / Blue Hour 定义，不是国家标准，也不是已核实的巧摄默认值。',
      noteStandards: '标准参考：民用晨昏蒙影以太阳中心 -6° 为界限（从 -6° 到日出 / 日没），航海曙暮光 -12°，天文曙暮光 -18°；NOAA、全国科学技术名词审定委员会和中国气象局科普口径一致。本轮检索未找到规定「黄金时刻 / 蓝调时刻」数值的现行国标；GB/T 35231-2017 是辐射观测规范，其可照时数不等于摄影时段。',
      noteClock: '日出日落前后 {window}口径：蓝调为日出前 / 日落后 {window}，黄金为日出后 / 日落前 {window}。属经验窗口，与真实光色可能存在偏差。',
      noteCommon: '计算依据：NOAA Solar Calculator（Meeus），端上离线计算。日出、日落按上缘切地平线折算为太阳中心 -0.833°（约 34′ 标准折射 + 约 16′ 视半径）；太阳正午取太阳中心过当地子午线（中天）的时刻，不是高度角最高时刻，高度角峰值只用于极昼 / 极夜判断。其余角度按几何高度角，未建模逐时折射、气压 / 气温、海拔及山体 / 楼宇遮挡。NOAA 给出的理论精度：纬度绝对值不大于 72° 时一般约 1 分钟内，大于 72° 时可至 10 分钟。界面时间按拍摄地时区（自动识别或手动选择）显示；自动时区边界来自离线近似数据，+1 / −1 表示该时刻相对所选拍摄日期为次日 / 前日。自动定位城市来自随包 GeoNames cities15000，按距离与人口加权取附近城市，为离线近似，不代表法定行政区划边界，也不参与太阳计算。',
      noteSourcesTitle: '可复核来源',
      messages: {
        locateSuccess: '定位成功 · {name}',
        locateFail: '自动定位失败，可在地图上拖动选点或手动输入经纬度',
        locateDenied: '未获得定位权限，可在地图上拖动选点或手动输入经纬度',
        coordInvalid: '请输入合法坐标：纬度 -90～90，经度 -180～180',
        coordApplied: '已按 {lat}，{lng} 重新计算',
        mapKeyRequired: '请填写所选地图服务的浏览器端 Key',
        mapEnabled: '地图选点已启用 · {provider}',
        mapDisabled: '已关闭地图选点，改为手输经纬度',
        rulesInvalid: '角度需在 {min}°～{max}° 且蓝调起始 < 分界 < 黄金结束；窗口 {clockMin}～{clockMax} 分钟',
        rulesApplied: '已按自定义口径重新计算',
        rulesReset: '已恢复默认口径 {blueStart}° / {blueEnd}° / {goldEnd}°',
        timeZoneChanged: '拍摄地时区已切换为 {zone}',
        copyToast: '已复制：{text}',
        todayApplied: '已回到今天'
      }
    }
  },

  /* 版本更新检查：点击页脚版本胶囊时，读取 GitHub 最新 Release。
     只在点击时联网，不后台请求；失败不影响离线使用。
     apiUrl 需与 GitHub 仓库一致（仓库必须公开，未登录才能访问）。 */
  update: {
    repo: 'MrHey78/wbguide',
    apiUrl: 'https://api.github.com/repos/MrHey78/wbguide/releases/latest',
    releasesUrl: 'https://github.com/MrHey78/wbguide/releases',
    timeoutMs: 8000,
    notesMaxLength: 600,
    triggerHint: '点击检查更新',
    checking: '正在检查更新…',
    close: '关闭',
    currentLabel: '当前版本',
    latestLabel: '最新版本',
    notesLabel: '更新说明',
    newTitle: '发现新版本',
    newMessage: '新版本 v{latest} 已发布，当前版本为 v{current}。',
    downloadAction: '前往下载',
    laterAction: '稍后',
    upToDate: '已是最新版本 v{version}',
    noReleaseTitle: '暂无发布版本',
    noReleaseMessage: '仓库还没有发布 Release，当前 v{version} 为最新版本。',
    rateLimitTitle: '暂时无法检查',
    rateLimitMessage: 'GitHub 访问受限或请求过于频繁，请稍后再试，或直接打开发布页查看。',
    failedTitle: '检查更新失败',
    failedMessage: '无法连接 GitHub，请检查网络后重试，或直接打开发布页手动查看。',
    timeoutMessage: '连接 GitHub 超时，请检查网络后重试。',
    openReleaseAction: '打开发布页'
  },

  /* 光影时段配置：默认阈值与可调范围集中维护，计算内核见 js/solar-core.js。
     地图 Key 源码零配置：构建注入见 js/map-config.js，用户自填存在本机。 */
  light: {
    storageKey: 'wb-guide-light-v1',
    refreshMs: 30000,
    defaultLocation: { name: '上海 · 张江', lat: 31.2040, lng: 121.6010 },
    map: {
      zoom: 12,
      minZoom: 4,
      maxZoom: 17,
      keyStorageKey: 'wb-guide-light-map-key-v1',
      defaultProvider: 'amap',
      providers: [
        {
          id: 'amap',
          name: '高德地图',
          keyLabel: 'Web 端 Key',
          keyPlaceholder: '请到高德开放平台自行申请 Web 端 Key',
          codeLabel: '安全密钥',
          codePlaceholder: '2021-12-02 后申请的 Key 需填安全密钥',
          hint: '服务平台选「Web 端 (JS API)」；新 Key 须配合安全密钥，按域名白名单启用。'
        },
        {
          id: 'tmap',
          name: '腾讯地图',
          keyLabel: 'Web 端 Key',
          keyPlaceholder: '请到腾讯位置服务控制台自行申请 Key',
          hint: '创建应用后直接添加 Key（JavaScript API GL），按调试 / 发布域名配置白名单。'
        },
        {
          id: 'baidu',
          name: '百度地图',
          keyLabel: '浏览器端 AK',
          keyPlaceholder: '请到百度地图开放平台自行申请浏览器端 AK',
          hint: '创建应用时选「浏览器端」，开启 JavaScript API 并配置 Referer 白名单。'
        },
        {
          id: 'tianditu',
          name: '天地图',
          keyLabel: '浏览器端 tk',
          keyPlaceholder: '请到天地图控制台自行申请浏览器端 Key',
          hint: '注册开发者并创建应用，选择「浏览器端」获取 tk，按域名白名单启用。'
        }
      ]
    },
    references: [
      'NOAA GML · Solar Calculation Details',
      'NOAA GML · Solar Calculator Glossary',
      '中国气象局 · 极昼与白夜',
      '全国科学技术名词审定委员会 · 民用晨昏蒙影',
      'PhotoPills · Golden Hour',
      'PhotoPills · Blue Hour',
      'GB/T 35231-2017 · 地面气象观测规范 辐射',
      'GeoNames · cities15000（CC BY 4.0，离线城市近似）'
    ],
    rules: {
      altitude: {
        sunriseAltitude: -0.833,
        angles: { blueStart: -6, blueEnd: -4, goldEnd: 6 },
        limits: { min: -18, max: 18, step: 0.5 },
        thresholds: {
          morningBlueStart: -6,
          morningBlueEnd: -4,
          morningGoldStart: -4,
          morningGoldEnd: 6,
          eveningGoldStart: 6,
          eveningGoldEnd: -4,
          eveningBlueStart: -4,
          eveningBlueEnd: -6
        }
      },
      clock: {
        sunriseAltitude: -0.833,
        offsetMinutes: 60,
        limits: { min: 15, max: 180, step: 5 }
      }
    }
  },

  /* 色轮 / 配色配置：
     - namedColors 是 W3C CSS Color 4 的命名色（同义关键词去重）；
     - harmonyRules 是五组配色关系的唯一参数来源，wheel.js 不另写阈值；
     - 颜色换算、色差和对比度算法见 js/color-core.js。 */
  wheel: {
    /* 默认雾蓝：与暖米色主界面（约 H 38°）互补的柔和冷色，
       略压饱和度并用较深明度承接白字；只影响首次 / 重置，不覆盖已保存的取色。 */
    defaultColor: { h: 207, s: 42, l: 43 },
    storageKey: 'wb-guide-wheel-v1',
    ranges: {
      h: { min: 0, max: 360, step: 1 },
      s: { min: 0, max: 100, step: 1 },
      l: { min: 0, max: 100, step: 1 }
    },
    hueLabels: [
      { hue: 0, label: '红' },
      { hue: 60, label: '黄' },
      { hue: 120, label: '绿' },
      { hue: 180, label: '青' },
      { hue: 240, label: '蓝' },
      { hue: 300, label: '品红' }
    ],
    naming: {
      standard: 'W3C CSS Color Module Level 4 named colors',
      difference: 'CIEDE2000 (ISO/CIE 11664-6)'
    },
    namedColors: [
      { name: 'aliceblue', hex: '#F0F8FF' },
      { name: 'antiquewhite', hex: '#FAEBD7' },
      { name: 'aquamarine', hex: '#7FFFD4' },
      { name: 'azure', hex: '#F0FFFF' },
      { name: 'beige', hex: '#F5F5DC' },
      { name: 'bisque', hex: '#FFE4C4' },
      { name: 'black', hex: '#000000' },
      { name: 'blanchedalmond', hex: '#FFEBCD' },
      { name: 'blue', hex: '#0000FF' },
      { name: 'blueviolet', hex: '#8A2BE2' },
      { name: 'brown', hex: '#A52A2A' },
      { name: 'burlywood', hex: '#DEB887' },
      { name: 'cadetblue', hex: '#5F9EA0' },
      { name: 'chartreuse', hex: '#7FFF00' },
      { name: 'chocolate', hex: '#D2691E' },
      { name: 'coral', hex: '#FF7F50' },
      { name: 'cornflowerblue', hex: '#6495ED' },
      { name: 'cornsilk', hex: '#FFF8DC' },
      { name: 'crimson', hex: '#DC143C' },
      { name: 'cyan', hex: '#00FFFF' },
      { name: 'darkblue', hex: '#00008B' },
      { name: 'darkcyan', hex: '#008B8B' },
      { name: 'darkgoldenrod', hex: '#B8860B' },
      { name: 'darkgray', hex: '#A9A9A9' },
      { name: 'darkgreen', hex: '#006400' },
      { name: 'darkkhaki', hex: '#BDB76B' },
      { name: 'darkmagenta', hex: '#8B008B' },
      { name: 'darkolivegreen', hex: '#556B2F' },
      { name: 'darkorange', hex: '#FF8C00' },
      { name: 'darkorchid', hex: '#9932CC' },
      { name: 'darkred', hex: '#8B0000' },
      { name: 'darksalmon', hex: '#E9967A' },
      { name: 'darkseagreen', hex: '#8FBC8F' },
      { name: 'darkslateblue', hex: '#483D8B' },
      { name: 'darkslategray', hex: '#2F4F4F' },
      { name: 'darkturquoise', hex: '#00CED1' },
      { name: 'darkviolet', hex: '#9400D3' },
      { name: 'deeppink', hex: '#FF1493' },
      { name: 'deepskyblue', hex: '#00BFFF' },
      { name: 'dimgray', hex: '#696969' },
      { name: 'dodgerblue', hex: '#1E90FF' },
      { name: 'firebrick', hex: '#B22222' },
      { name: 'floralwhite', hex: '#FFFAF0' },
      { name: 'forestgreen', hex: '#228B22' },
      { name: 'gainsboro', hex: '#DCDCDC' },
      { name: 'ghostwhite', hex: '#F8F8FF' },
      { name: 'gold', hex: '#FFD700' },
      { name: 'goldenrod', hex: '#DAA520' },
      { name: 'gray', hex: '#808080' },
      { name: 'green', hex: '#008000' },
      { name: 'greenyellow', hex: '#ADFF2F' },
      { name: 'honeydew', hex: '#F0FFF0' },
      { name: 'hotpink', hex: '#FF69B4' },
      { name: 'indianred', hex: '#CD5C5C' },
      { name: 'indigo', hex: '#4B0082' },
      { name: 'ivory', hex: '#FFFFF0' },
      { name: 'khaki', hex: '#F0E68C' },
      { name: 'lavender', hex: '#E6E6FA' },
      { name: 'lavenderblush', hex: '#FFF0F5' },
      { name: 'lawngreen', hex: '#7CFC00' },
      { name: 'lemonchiffon', hex: '#FFFACD' },
      { name: 'lightblue', hex: '#ADD8E6' },
      { name: 'lightcoral', hex: '#F08080' },
      { name: 'lightcyan', hex: '#E0FFFF' },
      { name: 'lightgoldenrodyellow', hex: '#FAFAD2' },
      { name: 'lightgray', hex: '#D3D3D3' },
      { name: 'lightgreen', hex: '#90EE90' },
      { name: 'lightpink', hex: '#FFB6C1' },
      { name: 'lightsalmon', hex: '#FFA07A' },
      { name: 'lightseagreen', hex: '#20B2AA' },
      { name: 'lightskyblue', hex: '#87CEFA' },
      { name: 'lightslategray', hex: '#778899' },
      { name: 'lightsteelblue', hex: '#B0C4DE' },
      { name: 'lightyellow', hex: '#FFFFE0' },
      { name: 'lime', hex: '#00FF00' },
      { name: 'limegreen', hex: '#32CD32' },
      { name: 'linen', hex: '#FAF0E6' },
      { name: 'magenta', hex: '#FF00FF' },
      { name: 'maroon', hex: '#800000' },
      { name: 'mediumaquamarine', hex: '#66CDAA' },
      { name: 'mediumblue', hex: '#0000CD' },
      { name: 'mediumorchid', hex: '#BA55D3' },
      { name: 'mediumpurple', hex: '#9370DB' },
      { name: 'mediumseagreen', hex: '#3CB371' },
      { name: 'mediumslateblue', hex: '#7B68EE' },
      { name: 'mediumspringgreen', hex: '#00FA9A' },
      { name: 'mediumturquoise', hex: '#48D1CC' },
      { name: 'mediumvioletred', hex: '#C71585' },
      { name: 'midnightblue', hex: '#191970' },
      { name: 'mintcream', hex: '#F5FFFA' },
      { name: 'mistyrose', hex: '#FFE4E1' },
      { name: 'moccasin', hex: '#FFE4B5' },
      { name: 'navajowhite', hex: '#FFDEAD' },
      { name: 'navy', hex: '#000080' },
      { name: 'oldlace', hex: '#FDF5E6' },
      { name: 'olive', hex: '#808000' },
      { name: 'olivedrab', hex: '#6B8E23' },
      { name: 'orange', hex: '#FFA500' },
      { name: 'orangered', hex: '#FF4500' },
      { name: 'orchid', hex: '#DA70D6' },
      { name: 'palegoldenrod', hex: '#EEE8AA' },
      { name: 'palegreen', hex: '#98FB98' },
      { name: 'paleturquoise', hex: '#AFEEEE' },
      { name: 'palevioletred', hex: '#DB7093' },
      { name: 'papayawhip', hex: '#FFEFD5' },
      { name: 'peachpuff', hex: '#FFDAB9' },
      { name: 'peru', hex: '#CD853F' },
      { name: 'pink', hex: '#FFC0CB' },
      { name: 'plum', hex: '#DDA0DD' },
      { name: 'powderblue', hex: '#B0E0E6' },
      { name: 'purple', hex: '#800080' },
      { name: 'rebeccapurple', hex: '#663399' },
      { name: 'red', hex: '#FF0000' },
      { name: 'rosybrown', hex: '#BC8F8F' },
      { name: 'royalblue', hex: '#4169E1' },
      { name: 'saddlebrown', hex: '#8B4513' },
      { name: 'salmon', hex: '#FA8072' },
      { name: 'sandybrown', hex: '#F4A460' },
      { name: 'seagreen', hex: '#2E8B57' },
      { name: 'seashell', hex: '#FFF5EE' },
      { name: 'sienna', hex: '#A0522D' },
      { name: 'silver', hex: '#C0C0C0' },
      { name: 'skyblue', hex: '#87CEEB' },
      { name: 'slateblue', hex: '#6A5ACD' },
      { name: 'slategray', hex: '#708090' },
      { name: 'snow', hex: '#FFFAFA' },
      { name: 'springgreen', hex: '#00FF7F' },
      { name: 'steelblue', hex: '#4682B4' },
      { name: 'tan', hex: '#D2B48C' },
      { name: 'teal', hex: '#008080' },
      { name: 'thistle', hex: '#D8BFD8' },
      { name: 'tomato', hex: '#FF6347' },
      { name: 'turquoise', hex: '#40E0D0' },
      { name: 'violet', hex: '#EE82EE' },
      { name: 'wheat', hex: '#F5DEB3' },
      { name: 'white', hex: '#FFFFFF' },
      { name: 'whitesmoke', hex: '#F5F5F5' },
      { name: 'yellow', hex: '#FFFF00' },
      { name: 'yellowgreen', hex: '#9ACD32' }
    ],
    harmonyRules: [
      {
        id: 'monochromatic',
        index: '01',
        title: '单一色组合',
        en: 'MONOCHROMATIC',
        description: '同色相，用明度拉开层次。',
        type: 'monochromatic',
        lightnessStep: 20,
        minLightness: 2,
        maxLightness: 98,
        roles: {
          anchor: '主色',
          lighter: '亮调',
          darker: '暗调',
          deeper: '深调',
          paler: '浅调'
        }
      },
      {
        id: 'analogous',
        index: '02',
        title: '类比色组合',
        en: 'ANALOGOUS',
        description: '相邻 ±30° 色相，过渡自然。',
        type: 'hue-offsets',
        hueOffsets: [-30, 30],
        roles: ['主色', '类比色 −30°', '类比色 +30°']
      },
      {
        id: 'complementary',
        index: '03',
        title: '互补色组合',
        en: 'COMPLEMENTARY',
        description: '互补 180° 色相，鲜明对照。',
        type: 'complementary',
        complementAngle: 180,
        tintWhite: 0.3,
        roles: ['主色', '互补色 +180°', '互补浅调']
      },
      {
        id: 'split-complementary',
        index: '04',
        title: '分裂互补组合',
        en: 'SPLIT COMPLEMENTARY',
        description: '互补色两侧各 30°，保留张力。',
        type: 'hue-offsets',
        hueOffsets: [150, 210],
        roles: ['主色', '分裂色 +150°', '分裂色 +210°']
      },
      {
        id: 'triadic',
        index: '05',
        title: '三角形色彩组合',
        en: 'TRIADIC',
        description: '色环三等分，均衡而醒目。',
        type: 'hue-offsets',
        hueOffsets: [120, 240],
        roles: ['主色', '三角色 +120°', '三角色 +240°']
      }
    ]
  },

  scenes: [
    {
      id: 'blue-hour',
      name: '蓝调时刻',
      fullName: '黎明前 / 蓝调时刻',
      icon: '🌌',
      env: [8000, 10000],
      envRep: 9000,
      wb: [6000, 6500],
      wbRep: 6200,
      visual: '天空深蓝，环境极冷',
      takeaway: '别死磕9000K真实色温，WB设为6200K，天空留蓝且肤色不脏。',
      effect: '若相机WB死磕9000K，天空极准，但5600K闪光灯下人脸会严重偏暖发黄。将WB向5500K收到6000–6500K，既保留了深蓝氛围，又让补光后的肤色自然过渡。',
      steps: [
        {
          title: '定氛围',
          text: '以9000K为物理参考，相机WB设为6000–6500K。此时天空依然呈现纯净深蓝。曝光保天空高光，找暖色橱窗或车灯点缀背景。'
        },
        {
          title: '保肤色',
          text: '5600K闪光灯裸灯（不上色片），低功率只打脸。相机在6200K下，5600K的补光相对略偏暖，正好把人物从冷调背景中拉回来。'
        }
      ],
      tip: '蓝调窗口只有20-30分钟。往5500K靠拢（6200K左右），比死磕真实色温更容易直出好看的人像。'
    },
    {
      id: 'golden-hour',
      name: '黄金时刻',
      fullName: '日出 / 黄金时刻',
      icon: '🌅',
      env: [2000, 3500],
      envRep: 2800,
      wb: [5000, 5500],
      wbRep: 5200,
      visual: '阳光金黄、偏红，长阴影',
      takeaway: '死磕2800K会拍成白炽灯，WB设为5200K，留住金调同时稳住肤色。',
      effect: '若严格对准2800K，阳光会被拍得惨白、毫无氛围。将WB向5500K提至5000–5500K，背景保持迷人的金橙色，此时5600K裸灯补脸，肤色依然干净。',
      steps: [
        {
          title: '定氛围',
          text: '以2800K为参考，相机WB提至5000–5500K（切莫越过5500K，否则背景橙到发焦）。逆光或侧逆光拍轮廓，适当减曝光保高光。'
        },
        {
          title: '保肤色',
          text: '5600K裸灯加柔光罩，或白/银反光板补脸。在5200K的WB下，5600K补光微冷，正好中和环境的金橙色，肤色不脏不黄。'
        }
      ],
      tip: '太阳高度10-20°时光线最柔。补光不要太强，否则会冲淡黄金时刻的温暖氛围。'
    },
    {
      id: 'daytime',
      name: '上午/下午',
      fullName: '上午 / 下午',
      icon: '🌤️',
      env: [5000, 5500],
      envRep: 5300,
      wb: [5400, 5500],
      wbRep: 5450,
      visual: '光线明亮，色彩真实',
      takeaway: '环境逼近5500K，WB轻调至5450K，光线标准直出最稳。',
      effect: '环境色温本身已非常接近标准日光，无需大幅偏离。相机WB放在5400–5500K，配合5600K裸灯补脸，色彩完全还原肉眼所见。',
      steps: [
        {
          title: '定氛围',
          text: '相机WB设为5400–5500K，保持肉眼所见的真实色彩。利用侧光、树影或建筑线条构建背景层次，靠光影而非偏色造氛围。'
        },
        {
          title: '保肤色',
          text: '白反光板补下巴阴影；若需闪光灯，5600K裸灯低功率直打，和WB基本匹配。后期只调明暗对比，不碰肤色。'
        }
      ],
      tip: '非常适合旅行和街拍。曝光以高光为准，RAW格式保留1–2 EV的暗部余量。'
    },
    {
      id: 'midday',
      name: '正午阳光',
      fullName: '正午阳光',
      icon: '🌞',
      env: [5500, 5600],
      envRep: 5550,
      wb: [5500, 5600],
      wbRep: 5550,
      visual: '标准白光，光线硬',
      takeaway: '标准日光5500–5600K，WB直接对齐，光影反差比色温更重要。',
      effect: '正午环境色温完美契合闪光灯。相机WB设为5550K左右，人物进阴影区域，用5600K裸灯或反光板补脸，肤色最干净。',
      steps: [
        {
          title: '定氛围',
          text: '相机WB 5500–5600K。别让模特站顶光正下方，躲进树荫或骑楼，保留高反差硬光，让明暗交界线刻画立体感。'
        },
        {
          title: '保肤色',
          text: '5600K闪光灯裸灯+柔光箱，或白板补脸。同温补光不偏黄不偏蓝。控制光比，不要把背景压死黑。'
        }
      ],
      tip: '顶光易产生熊猫眼，可让模特微抬头或高机位俯拍。正午皮肤极易泛黄，后期慎加暖色。'
    },
    {
      id: 'overcast',
      name: '阴天/雨天',
      fullName: '阴天 / 雨天',
      icon: '🌧️',
      env: [6500, 7500],
      envRep: 7000,
      wb: [5500, 6000],
      wbRep: 5800,
      visual: '光线灰暗、发蓝',
      takeaway: '别对着7000K拍出灰头土脸，WB降到5800K净化灰调，稳肤色。',
      effect: '若相机WB严格对准7000K，画面会显脏灰。将WB向5500K拉低至5500–6000K，压住阴天的沉闷感，5600K补光让肤色更透亮。',
      steps: [
        {
          title: '定氛围',
          text: '以7000K为参考，相机WB降到5500–6000K，保留阴天清冷的灰调层次。找彩色雨伞、暖色衣服或秋叶作为画面点缀。'
        },
        {
          title: '保肤色',
          text: '让脸朝天空亮处，白板补阴影；用5600K裸灯在5800K下微暖，刚好祛除阴天带来的青灰感，不上色片。遇荧光灯加M1–M2去绿。'
        }
      ],
      tip: '低机位或长焦压缩背景，非常适合近景人像。雨天找积水拍倒影能出大片。'
    },
    {
      id: 'dusk',
      name: '日落后傍晚',
      fullName: '日落后的傍晚',
      icon: '🌆',
      env: [6000, 8000],
      envRep: 7000,
      wb: [5500, 6000],
      wbRep: 5800,
      visual: '天空泛紫蓝，路灯刚亮',
      takeaway: '傍晚光易发灰，WB收到5800K提炼紫蓝，5600K裸灯保肤色。',
      effect: '若严格对准7000K，天空会呈现毫无生气的灰蓝。将WB向5500K收到5800K，紫蓝色调更纯净；5600K补光与环境形成绝佳的冷暖交织。',
      steps: [
        {
          title: '定氛围',
          text: '以7000K为参考，相机WB设为5500–6000K：天空更蓝，初亮的路灯更暖。利用霓虹灯或车流做冷暖对比背景。'
        },
        {
          title: '保肤色',
          text: '5600K裸灯低功率只打脸。在5800K的WB下补光微暖，正好抵消环境冷光带来的面部阴影。无灯时用白卡反光。'
        }
      ],
      tip: '日落后15-25分钟，天空与路灯亮度最平衡。上三脚架或提高ISO保证安全快门。'
    },
    {
      id: 'night',
      name: '城市夜景',
      fullName: '城市夜景（人造光）',
      icon: '🌃',
      env: [2800, 4000],
      envRep: 3400,
      wb: [5000, 5500],
      wbRep: 5200,
      visual: '路灯、车灯偏黄 / 橙',
      takeaway: '死磕3400K会把路灯拍惨白，WB提至5200K暖橙更浓，稳肤色。',
      effect: '若相机WB对准3400K，原本温馨的暖黄路灯会被洗得发白，且5600K补光下人脸会发蓝。将WB向5500K提至5000–5500K，暖橙氛围更浓，肤色更稳。',
      steps: [
        {
          title: '定氛围',
          text: '以3400K为物理参考，相机WB设为5000–5500K。先定主光源（橱窗或路灯），大光圈把车灯虚成光斑，避免顶光直射脸。'
        },
        {
          title: '保肤色',
          text: '5600K闪光灯裸灯，低功率只打脸，不上CTO。在5200K下补光偏冷，刚好压住环境的黄，保证肤色通透。'
        }
      ],
      tip: '混合光下先确定主光。注意避开头顶路灯直射造成的熊猫眼和油光，务必使用RAW格式。'
    },
    {
      id: 'live-house',
      name: 'Live House',
      fullName: 'Live House / 演出现场',
      icon: '🎤',
      env: [2500, 5000],
      envRep: 3200,
      wb: [5000, 5500],
      wbRep: 5200,
      visual: '舞台灯混色、明暗反差大',
      takeaway: '舞台光极杂，WB设5200K保氛围色彩，5600K裸灯定肤色。',
      effect: '若对准3200K物理色温，闪光灯下的脸会严重发蓝。将WB向5500K提至5000–5500K，既能保留红蓝紫的舞台光斑，又保住了面部肤色。',
      steps: [
        {
          title: '定氛围',
          text: '以3200K为参考，相机WB设为5000–5500K：保留色彩斑斓的光斑，不追求全场中性。点测光对脸，快门1/160以上凝固动作。'
        },
        {
          title: '保肤色',
          text: '5600K裸灯低功率补脸。脸被纯蓝或品红光扫到时立刻换角度，或加大补光压过去。后期单独校正肤色，别全局降饱和。'
        }
      ],
      tip: '大光圈配合高ISO（1600-6400）。抓副歌亮场，补光切忌全功率，否则现场氛围全无。'
    },
    {
      id: 'cafe',
      name: '咖啡店/书店',
      fullName: '咖啡馆 / 书店 / 氛围室内',
      icon: '☕',
      env: [2800, 3800],
      envRep: 3200,
      wb: [4800, 5200],
      wbRep: 5000,
      visual: '暖黄氛围灯、木质调、光线偏暗',
      takeaway: '死磕3200K会拍出惨白病房感，WB提至5000K，留住温馨氛围且肤色通透。',
      effect: '若严格对准3200K物理色温，原本温馨的暖黄灯会被洗成惨白冷光，毫无氛围。将WB向5500K提至4800–5200K，暖黄氛围完美保留；此时5600K裸灯补脸微冷，正好压住黄光，让肤色白皙干净。',
      steps: [
        {
          title: '定氛围',
          text: '以3200K为参考，相机WB提至4800–5200K。保留木质桌椅和暖色壁灯的温馨感。大光圈虚化环境，利用书架、咖啡机或窗边光线构建层次。'
        },
        {
          title: '保肤色',
          text: '5600K裸灯低功率，或打向天花板跳闪柔化光线。在5000K的WB下，5600K补光微偏冷，刚好中和脸部的暖黄，肤色不至于发橘发暗。'
        }
      ],
      tip: '找靠窗的座位借用窗光做主光。避免顶射灯直照头顶（易出黑眼圈和油光），建议f/1.4–f/2.8配合1/80s左右快门，充分吸收环境光。'
    },
    {
      id: 'garage',
      name: '车库',
      fullName: '车库 / 工业风',
      icon: '🚗',
      env: [2800, 4500],
      envRep: 3500,
      wb: [5000, 5500],
      wbRep: 5200,
      visual: '水泥灰、顶灯偏黄绿，明暗硬',
      takeaway: '顶灯黄绿发脏，WB提至5200K强化光池，5600K裸灯净肤色。',
      effect: '死磕3500K会让水泥灰显脏。将WB向5500K提至5000–5500K，既突出了顶灯的暖色池，又拉开了与水泥墙冷灰调的对比，肤色更有质感。',
      steps: [
        {
          title: '定氛围',
          text: '以3500K为参考，相机WB提至5000–5500K。利用立柱、地面线条或车灯构建背景，压暗环境，保留高光处的光池反差。'
        },
        {
          title: '保肤色',
          text: '5600K裸灯低功率只打脸。绝对避开头顶荧光灯直射，避免绿光毁肤色。后期单独护肤，压暗背景。'
        }
      ],
      tip: '注意车辆安全。利用车灯做轮廓光，避开顶光熊猫眼，建议f/1.8、1/125、ISO 800–3200。'
    }
  ],
	
  presets: [
    { name: '烛光', temp: 1900, icon: '🕯️' },
    { name: '暖白LED', temp: 2700, icon: '💡' },
    { name: '钨丝灯', temp: 3200, icon: '🔦' },
    { name: '中性光', temp: 4000, icon: '🪟' },
    { name: '日光', temp: 5500, icon: '🌤️' },
    { name: '标准白光', temp: 6500, icon: '⚪' },
    { name: '阴天', temp: 7000, icon: '☁️' },
    { name: '蓝天阴影', temp: 9000, icon: '🟦' }
  ],

  sources: [
    { name: '炭火余烬', temp: 1000, desc: '炭火余烬，暗红光' },
    { name: '火光', temp: 1500, desc: '篝火、壁炉火焰' },
    { name: '烛光', temp: 1900, desc: '蜡烛、油灯，橘黄色' },
    { name: '日出/日落', temp: 2000, desc: '日出或日落的阳光' },
    { name: '暖白LED', temp: 2700, desc: '家用暖白 LED 灯泡' },
    { name: '标准光源 A', temp: 2856, desc: 'CIE 标准光源 A，白炽灯基准（2856 K）' },
    { name: '卤素灯', temp: 3000, desc: '卤素灯泡光线' },
    { name: '钨丝灯 A', temp: 3200, desc: '摄影钨丝灯 A 型（3200 K，非 CIE 光源 A）' },
    { name: '钨丝灯 B', temp: 3400, desc: '摄影钨丝灯 B 型（3400 K）' },
    { name: '暖白荧光灯', temp: 3500, desc: '暖白色荧光灯管' },
    { name: '中性白荧光灯', temp: 4000, desc: '中性白色荧光灯管（4000 K）' },
    { name: '晨光', temp: 4500, desc: '清晨日出后的柔和日光' },
    { name: 'D50 标准光源', temp: 5003, desc: 'D50 标准日光，印刷 / 校色（5003 K）' },
    { name: '中午阳光', temp: 5200, desc: '晴天正午阳光' },
    { name: '电子闪光灯', temp: 5400, desc: '摄影闪光灯（常见 5400–5600 K）' },
    { name: 'D55 日光', temp: 5503, desc: 'D55 标准日光（5503 K）' },
    { name: '晴天阴影', temp: 6000, desc: '晴天阴影下光线' },
    { name: 'D65 日光', temp: 6504, desc: 'D65 标准日光（6504 K，sRGB 白点）' },
    { name: '阴天', temp: 7000, desc: '阴天散射线' },
    { name: '雾天', temp: 7500, desc: '雾天散射线' },
    { name: '高原蓝天', temp: 8000, desc: '高原晴天蓝天' },
    { name: '蓝天阴影', temp: 9000, desc: '蓝天散射阴影' },
    { name: '深蓝天', temp: 10000, desc: '深蓝色天空' },
    { name: '极地天光', temp: 12000, desc: '极地深蓝天光' }
  ]
};
