// ==UserScript==
// @name         PokeCatch Audio Enhancer V2.4 Multi Battle Music
// @namespace    https://pokecatch-online.app/
// @version      2.4.0
// @description  Six distinct battle music styles, exploration themes, auto battle-log detection, weather ambience and move effects.
// @match        https://pokecatch-online.app/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  if (window.__pcaAudioEnhancerV24) return;
  window.__pcaAudioEnhancerV24 = true;

  const CFG = {
    master: .78,
    music: .48,
    battle: .72,
    ui: .34,
    weather: .30,
    enabled: false,
    uiEnabled: true,
    weatherEnabled: true,
    auto: true
  };

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  let ctx, master, musicBus, fxBus, uiBus, weatherBus;
  let musicTimer = null, weatherTimer = null;
  let beat = 0, mode = 'explore', themeIndex = 0;
  let currentWeather = 'clear';
  let panel, statusEl;
  let lastClick = 0, previousBattle = false;
  let lastMove = 0, lastLogMove = '', lastLogMoveAt = 0;

  const THEMES = {
    explore: [
      {
        bpm: 76,
        scale: [261.63,293.66,329.63,392,440,493.88,523.25,587.33],
        chords: [
          [261.63,329.63,392],
          [220,261.63,329.63],
          [174.61,220,261.63],
          [196,246.94,293.66]
        ]
      },
      {
        bpm: 84,
        scale: [293.66,329.63,392,440,493.88,587.33,659.25],
        chords: [
          [293.66,369.99,440],
          [246.94,293.66,369.99],
          [196,246.94,293.66],
          [220,277.18,329.63]
        ]
      },
      {
        bpm: 70,
        scale: [220,261.63,293.66,329.63,392,440,523.25],
        chords: [
          [220,261.63,329.63],
          [196,246.94,293.66],
          [164.81,196,246.94],
          [174.61,220,261.63]
        ]
      }
    ],

    battle: [
      {
        name:'史诗交响',
        style:'epic',
        bpm:124,
        scale:[196,220,261.63,293.66,329.63,392,440,523.25],
        chords:[
          [196,246.94,293.66],
          [174.61,220,261.63],
          [220,261.63,329.63],
          [185,233.08,277.18]
        ]
      },
      {
        name:'热血摇滚',
        style:'rock',
        bpm:148,
        scale:[164.81,196,220,246.94,293.66,329.63,392,440],
        chords:[
          [164.81,207.65,246.94],
          [146.83,185,220],
          [196,246.94,293.66],
          [174.61,220,261.63]
        ]
      },
      {
        name:'电子疾速',
        style:'electro',
        bpm:138,
        scale:[220,261.63,293.66,329.63,392,440,493.88,587.33],
        chords:[
          [220,261.63,329.63],
          [196,246.94,293.66],
          [174.61,220,261.63],
          [196,246.94,329.63]
        ]
      },
      {
        name:'黑暗压迫',
        style:'dark',
        bpm:108,
        scale:[146.83,164.81,196,220,246.94,293.66,329.63,392],
        chords:[
          [146.83,174.61,220],
          [130.81,155.56,196],
          [164.81,196,246.94],
          [138.59,164.81,207.65]
        ]
      },
      {
        name:'高速追击',
        style:'speed',
        bpm:166,
        scale:[196,233.08,261.63,311.13,349.23,392,466.16,523.25],
        chords:[
          [196,233.08,293.66],
          [174.61,207.65,261.63],
          [220,261.63,329.63],
          [185,220,277.18]
        ]
      },
      {
        name:'冠军决战',
        style:'champion',
        bpm:132,
        scale:[174.61,220,261.63,329.63,349.23,440,523.25,587.33],
        chords:[
          [174.61,220,261.63],
          [196,246.94,293.66],
          [220,277.18,329.63],
          [164.81,207.65,246.94]
        ]
      }
    ]
  };

  // 常见招式识别库：按属性分配音色。
  // 不是游戏全部招式，也不是官方原版录音。
  const MOVES = {
    // 一般
    '抓':'normal','乱抓':'normal','劈开':'normal','撞击':'normal',
    '电光一闪':'normal','快速攻击':'normal','必杀门牙':'normal',
    '破坏光线':'normal','大爆炸':'normal','自爆':'normal',
    '百万吨重拳':'normal','百万吨重踢':'normal','高速星星':'normal',
    '泰山压顶':'normal','吼叫':'normal','影子分身':'normal',
    '替身':'normal','拍击':'normal','连环巴掌':'normal',
    '头锤':'normal','猛撞':'normal','终极冲击':'normal',
    '巨声':'normal','巨额金币':'normal',

    // 火
    '火花':'fire','喷射火焰':'fire','大字爆炎':'fire',
    '火焰牙':'fire','蓄能焰袭':'fire','烧尽':'fire',
    '过热':'fire','火焰旋涡':'fire','火焰拳':'fire',
    '闪焰冲锋':'fire','热风':'fire','喷火':'fire',
    '火之誓约':'fire','烈焰溅射':'fire','火焰踢':'fire',
    '燃尽':'fire','火焰弹':'fire','魔法火焰':'fire',
    '火焰轮':'fire','火焰鞭':'fire','爆炸烈焰':'fire',

    // 水
    '水枪':'water','水炮':'water','冲浪':'water',
    '攀瀑':'water','泡沫光线':'water','水流喷射':'water',
    '水流尾':'water','水之波动':'water','热水':'water',
    '喷水':'water','水流环':'water','水炮加农':'water',
    '潮旋':'water','浊流':'water','水流裂破':'water',
    '生命水滴':'water','水之誓约':'water','盐水':'water',
    '贝壳刃':'water','潜水':'water',

    // 电
    '电击':'electric','十万伏特':'electric','打雷':'electric',
    '放电':'electric','电球':'electric','雷电牙':'electric',
    '雷电拳':'electric','电光':'electric','伏特攻击':'electric',
    '疯狂伏特':'electric','电磁炮':'electric','电网':'electric',
    '充电光束':'electric','电气场地':'electric',
    '等离子闪电拳':'electric','电光双击':'electric',
    '抛物面充电':'electric','电磁飘浮':'electric','电磁波':'electric',

    // 草
    '藤鞭':'grass','飞叶快刀':'grass','能量球':'grass',
    '日光束':'grass','叶刃':'grass','疯狂植物':'grass',
    '种子机关枪':'grass','魔法叶':'grass','终极吸取':'grass',
    '寄生种子':'grass','木槌':'grass','强力鞭打':'grass',
    '青草滑梯':'grass','种子炸弹':'grass','青草搅拌器':'grass',
    '叶暴风':'grass','花瓣舞':'grass','光合作用':'grass',
    '青草场地':'grass','木角':'grass','森林咒术':'grass',
    '能量鞭打':'grass',

    // 冰
    '冰冻光束':'ice','暴风雪':'ice','冰冻拳':'ice',
    '冰砾':'ice','冰息':'ice','冰锥':'ice','冰冻牙':'ice',
    '冰柱坠击':'ice','冰雹':'ice','雪崩':'ice',
    '冷冻干燥':'ice','极光束':'ice','冰冻之风':'ice',
    '冰旋':'ice','冰封世界':'ice','冰之牙':'ice',
    '绝对零度':'ice','冰柱针':'ice',

    // 格斗
    '波导弹':'fighting','近身战':'fighting','劈瓦':'fighting',
    '蛮力':'fighting','空手劈':'fighting','真气弹':'fighting',
    '吸取拳':'fighting','飞膝踢':'fighting','飞身重压':'fighting',
    '爆裂拳':'fighting','十字劈':'fighting','增强拳':'fighting',
    '近身拳':'fighting','双倍奉还':'fighting','地球上投':'fighting',
    '真空波':'fighting','健美':'fighting','碎岩':'fighting',
    '下盘踢':'fighting','冲天拳':'fighting','快速防守':'fighting',

    // 毒
    '毒针':'poison','污泥炸弹':'poison','剧毒':'poison',
    '毒击':'poison','污泥波':'poison','毒液冲击':'poison',
    '垃圾射击':'poison','毒尾':'poison','溶解液':'poison',
    '毒液陷阱':'poison','酸液炸弹':'poison','毒菱':'poison',
    '十字毒刃':'poison','毒粉':'poison','溶化':'poison',
    '毒瓦斯':'poison',

    // 地面
    '地震':'ground','挖洞':'ground','大地之力':'ground',
    '重踏':'ground','泥巴射击':'ground','泥巴炸弹':'ground',
    '地裂':'ground','骨头回力镖':'ground','骨棒':'ground',
    '十万马力':'ground','热沙大地':'ground','跺脚':'ground',
    '流沙地狱':'ground','地面之力':'ground','直冲钻':'ground',
    '耕地':'ground','钻头直击':'ground',

    // 飞行
    '起风':'flying','燕返':'flying','空气斩':'flying',
    '暴风':'flying','翅膀攻击':'flying','勇鸟猛攻':'flying',
    '杂技':'flying','飞翔':'flying','弹跳':'flying',
    '啄':'flying','啄钻':'flying','神鸟猛击':'flying',
    '空气利刃':'flying','顺风':'flying','羽栖':'flying',
    '飓风':'flying','飞身重压':'flying',

    // 超能力
    '念力':'psychic','精神强念':'psychic','精神冲击':'psychic',
    '精神利刃':'psychic','预知未来':'psychic',
    '意念头锤':'psychic','精神击破':'psychic',
    '幻象光线':'psychic','精神波':'psychic','辅助力量':'psychic',
    '精神场地':'psychic','精神之剑':'psychic','催眠术':'psychic',
    '精神转移':'psychic','光墙':'psychic','魔法空间':'psychic',
    '宇宙力量':'psychic',

    // 虫
    '虫咬':'bug','十字剪':'bug','虫鸣':'bug','吸血':'bug',
    '虫之抵抗':'bug','超级角击':'bug','连斩':'bug','吐丝':'bug',
    '猛扑':'bug','虫之预感':'bug','吸血攻击':'bug',
    '银色旋风':'bug','双针':'bug','致命针刺':'bug',
    '飞弹针':'bug','迎头一击':'bug','琥珀光':'bug',

    // 岩石
    '落石':'rock','岩崩':'rock','岩石封锁':'rock',
    '尖石攻击':'rock','岩石爆击':'rock','原始之力':'rock',
    '岩石炮':'rock','滚动':'rock','岩石打磨':'rock',
    '宝石光束':'rock','隐形岩':'rock','岩石爆破':'rock',
    '击落':'rock','力量宝石':'rock','岩石利刃':'rock',
    '岩石封印':'rock',

    // 幽灵
    '暗影球':'ghost','暗影爪':'ghost','惊吓':'ghost',
    '暗影拳':'ghost','暗影偷袭':'ghost','祸不单行':'ghost',
    '潜灵奇袭':'ghost','舌舔':'ghost','怨恨':'ghost',
    '黑夜魔影':'ghost','奇异之光':'ghost','怨念':'ghost',
    '暗影骨':'ghost','灵骚':'ghost','灵魂冲击':'ghost',
    '影子球':'ghost','暗影之骨':'ghost',

    // 龙
    '龙息':'dragon','龙爪':'dragon','龙之波动':'dragon',
    '逆鳞':'dragon','流星群':'dragon','龙之舞':'dragon',
    '龙尾':'dragon','龙之俯冲':'dragon','龙星群':'dragon',
    '广域破坏':'dragon','鳞射':'dragon','龙锤':'dragon',
    '龙箭':'dragon','时光咆哮':'dragon','亚空裂斩':'dragon',
    '核心惩罚者':'dragon','巨龙威能':'dragon',

    // 恶
    '咬住':'dark','咬碎':'dark','突袭':'dark',
    '恶之波动':'dark','拍落':'dark','欺诈':'dark',
    '大声咆哮':'dark','暗袭要害':'dark','恶意追击':'dark',
    '围攻':'dark','追打':'dark','以牙还牙':'dark',
    '抛下狠话':'dark','地狱突刺':'dark','DD金勾臂':'dark',
    '移花接木':'dark','黑色目光':'dark','挑衅':'dark',

    // 钢
    '金属爪':'steel','铁头':'steel','子弹拳':'steel',
    '加农光炮':'steel','铁尾':'steel','陀螺球':'steel',
    '重磅冲撞':'steel','彗星拳':'steel','金属音':'steel',
    '钢翼':'steel','铁壁':'steel','镜光射击':'steel',
    '流星闪冲':'steel','钢拳双击':'steel','磁铁炸弹':'steel',
    '齿轮飞盘':'steel','铁蹄光线':'steel','巨力锤':'steel',
    '钢之誓约':'steel',

    // 妖精
    '魔法闪耀':'fairy','月亮之力':'fairy','嬉闹':'fairy',
    '妖精之风':'fairy','吸取之吻':'fairy','撒娇':'fairy',
    '魅惑之声':'fairy','薄雾炸裂':'fairy','薄雾场地':'fairy',
    '魔法火焰':'fairy','自然之怒':'fairy','破灭之光':'fairy',
    '妖精之锁':'fairy','星碎':'fairy','月光':'fairy',
    '妖精之誓约':'fairy'
  };

  function audioInit() {
    if (!ctx) {
      ctx = new AC();

      master = ctx.createGain();
      musicBus = ctx.createGain();
      fxBus = ctx.createGain();
      uiBus = ctx.createGain();
      weatherBus = ctx.createGain();

      master.gain.value = CFG.master;
      musicBus.gain.value = 0;
      fxBus.gain.value = CFG.battle;
      uiBus.gain.value = CFG.ui;
      weatherBus.gain.value = CFG.weather;

      musicBus.connect(master);
      fxBus.connect(master);
      uiBus.connect(master);
      weatherBus.connect(master);
      master.connect(ctx.destination);
    }

    return ctx.state === 'running'
      ? Promise.resolve()
      : ctx.resume().then(() => {
          weatherAmbience();
          if (currentWeather !== 'clear' && CFG.weatherEnabled) {
            weatherTransition(currentWeather);
          }
        });
  }

  function setStatus(s) {
    if (statusEl) statusEl.textContent = s;
  }

  function setGain(bus, val) {
    if (ctx && bus) {
      bus.gain.setTargetAtTime(val, ctx.currentTime, .045);
    }
  }

  function env(g, t, peak, len) {
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
  }

  function note(freq, dur, wave='sine', vol=.05, bus=fxBus, when) {
    if (!ctx) return;

    const t = when ?? ctx.currentTime + .01;
    const o = ctx.createOscillator();
    const g = ctx.createGain();

    o.type = wave;
    o.frequency.setValueAtTime(Math.max(30, freq), t);

    env(g, t, vol, dur);

    o.connect(g);
    g.connect(bus);

    o.start(t);
    o.stop(t + dur + .03);
  }

  function hiss(dur=.16, vol=.05, bus=fxBus, cutoff=1800) {
    if (!ctx) return;

    const n = Math.floor(ctx.sampleRate * dur);
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const a = b.getChannelData(0);

    for (let i = 0; i < n; i++) {
      a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    }

    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();

    s.buffer = b;
    f.type = 'lowpass';
    f.frequency.value = cutoff;

    env(g, ctx.currentTime + .005, vol, dur);

    s.connect(f);
    f.connect(g);
    g.connect(bus);

    s.start();
  }

  function stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
  }

  function pickTheme() {
    const list = THEMES[mode];
    return list[themeIndex % list.length];
  }

  function startMusic() {
    stopMusic();

    if (!CFG.enabled || !ctx || ctx.state !== 'running') return;

    const theme = pickTheme();
    beat = 0;
    const ms = 60000 / theme.bpm / 2;

    musicTimer = setInterval(() => {
      if (!CFG.enabled || !ctx || ctx.state !== 'running') return;

      const t = ctx.currentTime + .018;
      const pos = beat % 16;
      const bar = Math.floor(beat / 16) % 4;
      const chord = theme.chords[bar];

      const battle = mode === 'battle';
      const style = theme.style || 'calm';

      if (pos === 0) {
        chord.forEach((f, i) => {
          note(
            f,
            battle ? .82 : 1.15,
            battle ? 'triangle' : 'sine',
            battle ? .028 / (i + 1) : .022 / (i + 1),
            musicBus,
            t
          );
        });
      }

      if (pos % 2 === 0) {
        const ix = (
          Math.floor(beat / 2) +
          themeIndex * 3 +
          (battle ? 2 : 0)
        ) % theme.scale.length;

        const f = theme.scale[ix];

        const wave =
          style === 'rock' ? 'sawtooth' :
          style === 'electro' ? 'square' :
          style === 'dark' ? 'triangle' :
          style === 'champion' ? 'sine' :
          battle ? 'triangle' : 'sine';

        note(
          f,
          battle ? .19 : .42,
          wave,
          battle ? .038 : .025,
          musicBus,
          t
        );
      }

      if (battle) {
        // 史诗交响 / 冠军决战
        if (style === 'epic' || style === 'champion') {
          if (pos === 0 || pos === 8) {
            note(chord[0] / 2, .34, 'sine', .12, musicBus, t);
            note(chord[1] / 2, .22, 'triangle', .055, musicBus, t + .035);
          }

          if (pos === 4 || pos === 12) {
            note(chord[2] * 1.5, .20, 'triangle', .026, musicBus, t);
            hiss(.07, .018, musicBus, 1900);
          }

          if (pos === 6 || pos === 14) {
            chord.forEach((f, i) => {
              note(f * 2, .16, 'sawtooth', .014 / (i + 1), musicBus, t);
            });
          }
        }

        // 热血摇滚
        else if (style === 'rock') {
          if (pos % 4 === 0) {
            note(chord[0] / 2, .20, 'sawtooth', .105, musicBus, t);
            hiss(.08, .05, musicBus, 700);
          }

          if (pos % 4 === 2) {
            hiss(.07, .045, musicBus, 3200);
            note(chord[1], .10, 'square', .025, musicBus, t);
          }

          if (pos % 2 === 1) {
            note(chord[2] * 1.5, .075, 'sawtooth', .018, musicBus, t);
          }
        }

        // 电子疾速
        else if (style === 'electro') {
          if (pos % 4 === 0) {
            note(chord[0] / 2, .16, 'square', .075, musicBus, t);
          }

          if (pos % 4 === 2) {
            note(chord[1] * 2, .075, 'square', .032, musicBus, t);
            hiss(.055, .025, musicBus, 3800);
          }

          if (pos === 7 || pos === 15) {
            note(chord[2] * 2.5, .10, 'sawtooth', .025, musicBus, t);
          }
        }

        // 黑暗压迫
        else if (style === 'dark') {
          if (pos === 0 || pos === 10) {
            note(chord[0] / 2, .48, 'sine', .13, musicBus, t);
          }

          if (pos === 6 || pos === 14) {
            note(chord[1] * .75, .26, 'triangle', .045, musicBus, t);
            hiss(.16, .025, musicBus, 600);
          }

          if (pos === 4 || pos === 12) {
            note(chord[2] * .75, .22, 'sawtooth', .018, musicBus, t);
          }
        }

        // 高速追击
        else if (style === 'speed') {
          if (pos % 4 === 0) {
            note(chord[0] / 2, .13, 'triangle', .09, musicBus, t);
          }

          if (pos % 2 === 1) {
            hiss(.045, .025, musicBus, 2800);
            note(chord[1] * 1.8, .07, 'square', .018, musicBus, t);
          }

          if (pos === 6 || pos === 14) {
            note(chord[2] * 2, .12, 'triangle', .035, musicBus, t);
          }
        }
      } else {
        if (pos === 8) {
          note(chord[2] * 2, .32, 'sine', .018, musicBus, t);
        }

        if (pos === 4 || pos === 12) {
          note(chord[1] * 1.5, .20, 'triangle', .012, musicBus, t);
        }
      }

      beat++;
    }, ms);
  }

  async function enableMusic() {
    try {
      await audioInit();

      CFG.enabled = true;
      setGain(musicBus, CFG.music);

      startMusic();
      refreshUI();

      setStatus('音乐播放中：' + (mode === 'battle' ? '战斗' : '探索'));
    } catch (e) {
      setStatus('音频启动失败，请再次点击');
    }
  }

  function disableMusic() {
    CFG.enabled = false;
    stopMusic();
    setGain(musicBus, 0);
    refreshUI();
    setStatus('背景音乐已关闭');
  }

  function changeMode(m) {
    mode = m;

    if (CFG.enabled) startMusic();

    refreshUI();

    setStatus(
      '已切换：' + (mode === 'battle' ? '战斗音乐' : '探索音乐')
    );
  }

  function nextTrack() {
    themeIndex = (themeIndex + 1) % THEMES[mode].length;

    if (CFG.enabled) startMusic();

    setStatus(
      '当前曲目：' +
      (pickTheme().name || (mode === 'battle' ? '战斗音乐' : '探索音乐')) +
      '（' + (themeIndex + 1) + '/' + THEMES[mode].length + '）'
    );

    refreshUI();
  }

  const WEATHER_PATTERNS = [
    { id:'rain', re:/下雨|降雨|雨天|大雨|暴雨|rainy|rainfall/i, label:'雨天' },
    { id:'storm', re:/雷雨|暴风雨|雷暴|thunderstorm/i, label:'雷雨' },
    { id:'sun', re:/大晴天|晴朗|烈日|强烈日照|sunny|harsh sunlight/i, label:'晴天' },
    { id:'sand', re:/沙暴|沙尘暴|沙尘|sandstorm/i, label:'沙暴' },
    { id:'snow', re:/下雪|降雪|雪天|冰雹|snowy|hail/i, label:'雪天' },
    { id:'wind', re:/大风|强风|狂风|windy|strong winds/i, label:'大风' },
    { id:'fog', re:/雾天|浓雾|起雾|foggy|mist/i, label:'雾天' }
  ];

  function weatherTransition(id) {
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime + .02;

    if (id === 'rain') {
      hiss(.75, .10, weatherBus, 1500);
      note(620, .22, 'sine', .018, weatherBus, t + .08);
    } else if (id === 'storm') {
      hiss(.9, .14, weatherBus, 950);
      note(58, .65, 'sawtooth', .13, weatherBus, t + .12);
      note(72, .55, 'triangle', .09, weatherBus, t + .28);
    } else if (id === 'sun') {
      [660,830,990].forEach((f,i) => {
        note(f, .28, 'sine', .035, weatherBus, t + i * .09);
      });
    } else if (id === 'sand') {
      hiss(.85, .12, weatherBus, 520);
      note(95, .42, 'triangle', .055, weatherBus, t + .12);
    } else if (id === 'snow') {
      [1250,1560,1880].forEach((f,i) => {
        note(f, .35, 'sine', .022, weatherBus, t + i * .13);
      });
    } else if (id === 'wind') {
      hiss(.9, .09, weatherBus, 780);
      note(190, .55, 'sine', .025, weatherBus, t + .15);
    } else if (id === 'fog') {
      note(330, .65, 'sine', .025, weatherBus, t);
      note(294, .8, 'sine', .02, weatherBus, t + .28);
    } else {
      note(440, .14, 'sine', .018, weatherBus, t);
    }
  }

  function weatherAmbience() {
    if (weatherTimer) clearInterval(weatherTimer);

    weatherTimer = setInterval(() => {
      if (
        !CFG.weatherEnabled ||
        !ctx ||
        ctx.state !== 'running' ||
        currentWeather === 'clear'
      ) return;

      const t = ctx.currentTime + .02;

      if (currentWeather === 'rain' || currentWeather === 'storm') {
        hiss(
          currentWeather === 'storm' ? .65 : .42,
          currentWeather === 'storm' ? .045 : .025,
          weatherBus,
          currentWeather === 'storm' ? 1100 : 1900
        );
      } else if (currentWeather === 'sand' || currentWeather === 'wind') {
        hiss(.7, .035, weatherBus, currentWeather === 'sand' ? 430 : 850);
      } else if (currentWeather === 'snow') {
        note(1450 + Math.random() * 500, .22, 'sine', .008, weatherBus, t);
      } else if (currentWeather === 'sun') {
        note(1500 + Math.random() * 400, .10, 'sine', .006, weatherBus, t);
      } else if (currentWeather === 'fog') {
        note(220, .45, 'sine', .008, weatherBus, t);
      }
    }, 2600);
  }

  function detectWeather() {
    if (!document.body) return;

    const text = (document.body.innerText || '').slice(-10000);
    let found = 'clear';

    for (const w of WEATHER_PATTERNS) {
      if (w.re.test(text)) {
        found = w.id;
        break;
      }
    }

    if (found !== currentWeather) {
      currentWeather = found;

      const label = (
        WEATHER_PATTERNS.find(w => w.id === found) || { label:'天气恢复' }
      ).label;

      setStatus('天气变化：' + label);

      if (CFG.weatherEnabled && ctx && ctx.state === 'running') {
        weatherTransition(found);
      }
    }
  }

  function battleCue() {
    if (!ctx) return;

    const t = ctx.currentTime + .015;

    note(110, .32, 'triangle', .12, fxBus, t);
    note(220, .22, 'sawtooth', .045, fxBus, t + .07);
    hiss(.22, .065, fxBus, 1300);
  }

  function moveCue(name, type) {
    const base = {
      fire:180, water:340, electric:760, grass:480,
      ice:1050, dragon:125, ghost:230, psychic:650,
      steel:900, fighting:155, ground:95, rock:130,
      poison:260, dark:175, fairy:980, normal:420
    }[type] || 420;

    const t = ctx.currentTime + .02;

    let h = 0;
    for (let i = 0; i < name.length; i++) {
      h = (h * 31 + name.charCodeAt(i)) >>> 0;
    }

    const f = base * (.88 + (h % 29) / 100);

    // 蓄力 -> 释放 -> 命中
    note(f * .72, .16, 'sine', .055, fxBus, t);
    note(f * 1.55, .19, type === 'electric' ? 'square' : 'sawtooth', .075, fxBus, t + .12);
    hiss(.13, .055, fxBus, type === 'water' ? 900 : type === 'fire' ? 2400 : 1600);
    note(f * .48, .24, 'triangle', .10, fxBus, t + .25);

    if (type === 'electric') {
      note(f * 2.4, .09, 'square', .065, fxBus, t + .2);
      note(f * 3, .08, 'square', .045, fxBus, t + .29);
    }

    if (type === 'fire') {
      hiss(.24, .06, fxBus, 3000);
    }

    if (type === 'water') {
      hiss(.28, .07, fxBus, 750);
    }

    if (type === 'ice') {
      note(f * 2.8, .18, 'sine', .045, fxBus, t + .18);
      note(f * 3.4, .12, 'sine', .035, fxBus, t + .30);
    }

    if (type === 'grass') {
      hiss(.20, .045, fxBus, 3200);
      note(f * 1.9, .22, 'triangle', .035, fxBus, t + .16);
    }

    if (type === 'dragon') {
      note(f * .55, .32, 'sawtooth', .075, fxBus, t + .08);
      note(f * 2, .15, 'triangle', .035, fxBus, t + .22);
    }

    if (type === 'ghost' || type === 'dark') {
      note(f * .62, .38, 'sine', .055, fxBus, t + .10);
      note(f * 1.25, .24, 'sawtooth', .025, fxBus, t + .23);
    }

    if (type === 'steel' || type === 'rock') {
      note(f * .42, .20, 'square', .075, fxBus, t + .22);
      hiss(.10, .045, fxBus, 650);
    }

    if (type === 'fighting' || type === 'ground') {
      note(58, .25, 'sine', .12, fxBus, t + .20);
    }
  }

  function uiCue(kind) {
    if (!CFG.uiEnabled || !ctx || ctx.state !== 'running') return;

    const sets = {
      menu:[520,680],
      select:[660,880],
      confirm:[523,659,784],
      back:[440,330],
      tab:[740],
      item:[590,740],
      battle:[260,390],
      generic:[620]
    };

    (sets[kind] || sets.generic).forEach((f, i) => {
      note(f, .09, 'sine', .035, uiBus, ctx.currentTime + .008 + i * .045);
    });
  }

  function classify(el) {
    const s = [
      el.innerText,
      el.getAttribute('aria-label'),
      el.getAttribute('title'),
      el.className
    ].filter(Boolean).join(' ').toLowerCase();

    if (/返回|关闭|取消|back|close|cancel/.test(s)) return 'back';
    if (/确认|确定|开始|捕捉|捕获|confirm|submit|start|ok/.test(s)) return 'confirm';
    if (/战斗|攻击|对战|battle|fight|attack/.test(s)) return 'battle';
    if (/背包|道具|物品|item|bag|inventory/.test(s)) return 'item';
    if (/菜单|设置|选项|menu|setting|option/.test(s)) return 'menu';
    if (/标签|分页|tab|导航/.test(s)) return 'tab';
    if (/宝可梦|精灵|队伍|选择|pokemon|party|select/.test(s)) return 'select';

    return 'generic';
  }

  function findMove(s) {
    let found = '';

    for (const n of Object.keys(MOVES)) {
      if (s.includes(n) && n.length > found.length) found = n;
    }

    return found ? { name:found, type:MOVES[found] } : null;
  }

  function clickHandler(e) {
    const el = e.target?.closest(
      'button,[role="button"],a,[tabindex]:not([tabindex="-1"])'
    );

    if (
      !el ||
      el.closest('#pca-v2-panel') ||
      el.disabled ||
      el.getAttribute('aria-disabled') === 'true'
    ) return;

    if (!ctx || ctx.state !== 'running') {
      audioInit().catch(() => {});
      return;
    }

    const now = Date.now();
    if (now - lastClick < 70) return;
    lastClick = now;

    const text = [
      el.innerText,
      el.textContent,
      el.getAttribute('aria-label'),
      el.getAttribute('title')
    ].filter(Boolean).join(' ').trim();

    // 自动攻击模式：点击技能后等待战斗日志确认发动。
    const mv = findMove(text);

    if (mv) {
      setStatus('已选择技能：' + mv.name + '，等待游戏战斗日志确认发动');
      return;
    }

    uiCue(classify(el));
  }

  function detectMoveInNewText(raw) {
    if (!raw || raw.length > 1200) return;

    const text = raw.replace(/\s+/g, ' ').trim();
    if (!text) return;

    const mv = findMove(text);
    if (!mv) return;

    const usage = /(使用了|使出了|使出|发动了|发动|释放了|释放|攻击了|used|uses|used the move|casts|attacks)/i.test(text);

    // 避免静态技能列表触发音效。
    if (!usage && !previousBattle) return;

    const now = Date.now();

    if (
      now - lastLogMoveAt < 520 ||
      (lastLogMove === mv.name && now - lastLogMoveAt < 1100)
    ) return;

    lastLogMove = mv.name;
    lastLogMoveAt = now;
    lastMove = now;

    if (ctx && ctx.state === 'running') {
      moveCue(mv.name, mv.type);
      setStatus('自动识别发动技能：' + mv.name + '（' + mv.type + '）');
    } else {
      setStatus('识别到技能：' + mv.name + '；点一次音乐开关启用音效');
    }
  }

  const ICONS = [
    [/音乐|music|audio|sound/i,'♫'],
    [/设置|setting|option/i,'⚙'],
    [/探索|explore/i,'🧭'],
    [/战斗|battle|fight/i,'⚔'],
    [/音量|volume/i,'🔊'],
    [/技能|招式|move|skill/i,'✨'],
    [/测试|test/i,'▶'],
    [/关闭|返回|close|back/i,'✕'],
    [/背包|道具|物品|bag|item/i,'🎒'],
    [/宝可梦|精灵|pokemon|party/i,'◈']
  ];

  function addIcons() {
    document.querySelectorAll('button,[role="button"],a').forEach(el => {
      if (el.dataset.pcaV2Icon) return;

      const label = [
        el.innerText,
        el.getAttribute('aria-label'),
        el.getAttribute('title')
      ].filter(Boolean).join(' ').trim();

      if (!label || label.length > 36 || el.querySelector('img,svg')) return;

      const hit = ICONS.find(([re]) => re.test(label));

      if (hit && !/^[♫⚙🧭⚔🔊✨▶✕🎒◈]/.test(label)) {
        el.insertAdjacentText('afterbegin', hit[1] + ' ');
      }

      el.dataset.pcaV2Icon = '1';
    });
  }

  function refreshUI() {
    if (!panel) return;

    panel.querySelector('#pca-power').textContent =
      CFG.enabled ? '♫ 背景音乐：开' : '♫ 背景音乐：关';

    panel.querySelector('#pca-mode').textContent =
      (mode === 'battle' ? '⚔ ' : '🧭 ') +
      (pickTheme().name || (mode === 'battle' ? '战斗音乐' : '探索音乐'));

    panel.querySelector('#pca-auto').checked = CFG.auto;

    panel.querySelector('#pca-ui-toggle').textContent =
      CFG.uiEnabled ? '🔔 界面音效：开' : '🔕 界面音效：关';

    panel.querySelector('#pca-weather-toggle').textContent =
      CFG.weatherEnabled ? '🌦 天气音效：开' : '🌦 天气音效：关';
  }

  function addPanel() {
    if (panel || !document.body) return;

    panel = document.createElement('div');
    panel.id = 'pca-v2-panel';

    panel.innerHTML = `
      <button id="pca-open">♫ 音效设置</button>

      <section id="pca-box">
        <header>
          <b>PokeCatch Audio V2.4</b>
          <button id="pca-close">✕</button>
        </header>

        <button id="pca-power" class="wide">♫ 背景音乐：关</button>

        <div class="row">
          <button id="pca-explore">🧭 探索</button>
          <button id="pca-battle">⚔ 战斗</button>
        </div>

        <small id="pca-mode">🧭 探索音乐</small>

        <div class="row">
          <button id="pca-next">⏭ 换一段音乐</button>
          <button id="pca-test">▶ 测试音效</button>
        </div>

        <label>
          <input type="checkbox" id="pca-auto" checked>
          自动识别战斗状态并切换音乐
        </label>

        <button id="pca-ui-toggle" class="wide">🔔 界面音效：开</button>
        <button id="pca-weather-toggle" class="wide">🌦 天气音效：开</button>

        <label>
          总音量
          <input id="pca-master" type="range" min="0" max="100" value="78">
          <output>78%</output>
        </label>

        <label>
          背景音乐
          <input id="pca-music" type="range" min="0" max="100" value="48">
          <output>48%</output>
        </label>

        <label>
          战斗/技能音效
          <input id="pca-fx" type="range" min="0" max="100" value="72">
          <output>72%</output>
        </label>

        <label>
          界面点击音
          <input id="pca-ui" type="range" min="0" max="100" value="34">
          <output>34%</output>
        </label>

        <label>
          天气环境音
          <input id="pca-weather" type="range" min="0" max="100" value="30">
          <output>30%</output>
        </label>

        <small id="pca-status">
          战斗音乐含6种风格；自动攻击技能识别等待战斗日志；首次播放请点背景音乐开关
        </small>
      </section>
    `;

    const style = document.createElement('style');

    style.textContent = `
      #pca-v2-panel {
        position:fixed;
        right:12px;
        bottom:62px;
        z-index:2147483647;
        color:#fff;
        font:13px system-ui
      }

      #pca-v2-panel button {
        border:0;
        border-radius:10px;
        padding:9px 11px;
        margin:3px;
        background:#34486d;
        color:white;
        font-weight:650
      }

      #pca-v2-panel #pca-open {
        border-radius:22px;
        background:#b84255
      }

      #pca-box {
        display:none;
        position:absolute;
        right:0;
        bottom:44px;
        width:min(320px,calc(100vw - 28px));
        box-sizing:border-box;
        background:#171b2b;
        border:1px solid #ffffff25;
        border-radius:15px;
        padding:12px;
        box-shadow:0 8px 25px #0009
      }

      #pca-box.open { display:block }

      #pca-box header,
      #pca-box .row {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:5px
      }

      #pca-box .row button { flex:1 }

      #pca-box .wide { width:calc(100% - 6px) }

      #pca-box label {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:6px;
        margin:11px 3px;
        font-size:12px
      }

      #pca-box input[type=range] {
        width:115px;
        accent-color:#e65b68
      }

      #pca-box output {
        width:35px;
        text-align:right
      }

      #pca-status {
        display:block;
        color:#cbd3e8;
        font-size:11px;
        margin:9px 3px 2px
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(panel);

    statusEl = panel.querySelector('#pca-status');

    const box = panel.querySelector('#pca-box');

    panel.querySelector('#pca-open').onclick = () => {
      box.classList.toggle('open');
    };

    panel.querySelector('#pca-close').onclick = () => {
      box.classList.remove('open');
    };

    panel.querySelector('#pca-power').onclick = () => {
      CFG.enabled ? disableMusic() : enableMusic();
    };

    panel.querySelector('#pca-explore').onclick = () => {
      changeMode('explore');
    };

    panel.querySelector('#pca-battle').onclick = () => {
      changeMode('battle');
    };

    panel.querySelector('#pca-next').onclick = async () => {
      await audioInit();
      nextTrack();
    };

    panel.querySelector('#pca-test').onclick = async () => {
      await audioInit();
      uiCue('confirm');
      battleCue();
      setStatus('测试：界面提示音与战斗冲击音');
    };

    panel.querySelector('#pca-auto').onchange = e => {
      CFG.auto = e.target.checked;

      if (CFG.auto) detectBattle(true);

      setStatus(
        CFG.auto ? '自动切换已开启' : '自动切换已关闭'
      );
    };

    panel.querySelector('#pca-ui-toggle').onclick = () => {
      CFG.uiEnabled = !CFG.uiEnabled;
      refreshUI();

      if (CFG.uiEnabled) uiCue('confirm');
    };

    panel.querySelector('#pca-weather-toggle').onclick = () => {
      CFG.weatherEnabled = !CFG.weatherEnabled;

      setGain(
        weatherBus,
        CFG.weatherEnabled ? CFG.weather : 0
      );

      refreshUI();

      if (CFG.weatherEnabled) {
        detectWeather();
        weatherTransition(currentWeather);
      }

      setStatus(
        CFG.weatherEnabled ? '天气音效已开启' : '天气音效已关闭'
      );
    };

    [
      ['master','master'],
      ['music','music'],
      ['fx','battle'],
      ['ui','ui'],
      ['weather','weather']
    ].forEach(([id, key]) => {
      const input = panel.querySelector('#pca-' + id);
      const out = input.parentElement.querySelector('output');

      input.addEventListener('input', () => {
        const v = Number(input.value) / 100;

        CFG[key] = v;
        out.textContent = input.value + '%';

        if (key === 'master') setGain(master, v);
        if (key === 'music') setGain(musicBus, CFG.enabled ? v : 0);
        if (key === 'battle') setGain(fxBus, v);
        if (key === 'ui') setGain(uiBus, v);
        if (key === 'weather') {
          setGain(weatherBus, CFG.weatherEnabled ? v : 0);
        }
      });
    });

    refreshUI();
  }

  function detectBattle(force = false) {
    if (!CFG.auto) return;

    const text = (document.body?.innerText || '').slice(-7000);

    const active =
      /正在战斗|进入战斗|野生.{0,20}(出现|袭来)|对手.{0,20}(出现|派出)|选择招式|使用了.{0,15}(攻击|技能)|battle started|wild .*appeared/i.test(text);

    if (force || active !== previousBattle) {
      previousBattle = active;

      changeMode(active ? 'battle' : 'explore');

      if (active && ctx && ctx.state === 'running') {
        battleCue();
      }
    }
  }

  function boot() {
    addPanel();
    addIcons();

    document.addEventListener('click', clickHandler, true);

    const observer = new MutationObserver(records => {
      addIcons();
      detectWeather();

      for (const rec of records) {
        if (rec.type === 'characterData') {
          detectMoveInNewText(rec.target?.textContent || '');
        }

        for (const node of rec.addedNodes || []) {
          if (node.nodeType === Node.TEXT_NODE) {
            detectMoveInNewText(node.textContent || '');
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            const t = (node.innerText || node.textContent || '').trim();

            if (t && t.length <= 1200) {
              detectMoveInNewText(t);
            }
          }
        }
      }
    });

    observer.observe(document.body, {
      childList:true,
      subtree:true,
      characterData:true
    });

    weatherAmbience();
    detectWeather();

    setInterval(() => {
      detectBattle(false);
      detectWeather();
    }, 1800);

    document.addEventListener('visibilitychange', () => {
      if (
        !document.hidden &&
        CFG.enabled &&
        ctx &&
        ctx.state !== 'running'
      ) {
        setStatus('返回游戏后请点背景音乐开关恢复声音');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once:true });
  } else {
    boot();
  }
})();