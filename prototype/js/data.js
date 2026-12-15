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
  version: '1.4',

  kelvinMin: 1000,
  kelvinMax: 12000,
  defaultSceneId: 'golden-hour',
  defaultTab: 'color',

  tabs: [
    { id: 'color', label: '色温', meta: 'COLOR' },
    { id: 'scene', label: '场景', meta: 'SCENE' },
    { id: 'atlas', label: '图鉴', meta: 'ATLAS' }
  ],

  ui: {
    appTitle: '色温白平衡助手',
    appSubtitle: '各时段 · 各场景的拍摄色温指南',
    brandTag: 'WB GUIDE',
    tabbarLabel: '功能页签',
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
    footerNote: '数据为参考值 · 实拍建议用 RAW 并做白平衡包围',
    footerBrand: '色温白平衡助手',
    footerAuthor: '· Mr.Hey'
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
