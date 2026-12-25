// ==UserScript==
// @name         PokeCatch Sound Enhancer V4.2
// @namespace    https://pokecatch-online.app/
// @version      4.2.0
// @description  可切换探索/战斗音乐，独立音量控制及宝可梦技能音效
// @match        https://pokecatch-online.app/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
'use strict';

if (window.__pokeCatchAudioV42) return;
window.__pokeCatchAudioV42 = true;

const AC = window.AudioContext || window.webkitAudioContext;
if (!AC) return;

const CFG = {
  master: 0.75,
  music: 0.45,
  sfx: 0.80
};

let ctx, master, musicGain, sfxGain;
let enabled = false;
let mode = 'explore';
let autoMode = true;
let timer = null;
let step = 0;
let ui = null;

const MOVE_TYPES = {
  '抓':'normal','乱抓':'normal','劈开':'normal','撞击':'normal',
  '火花':'fire','喷射火焰':'fire','大字爆炎':'fire','火焰旋涡':'fire',
  '火焰牙':'fire','火焰拳':'fire','闪焰冲锋':'fire','蓄能焰袭':'fire',
  '烧尽':'fire','热风':'fire','过热':'fire','喷火':'fire',
  '水枪':'water','水炮':'water','冲浪':'water','热水':'water',
  '水流喷射':'water','攀瀑':'water','泡沫光线':'water',
  '电击':'electric','十万伏特':'electric','打雷':'electric',
  '放电':'electric','电球':'electric','雷电牙':'electric',
  '藤鞭':'grass','飞叶快刀':'grass','能量球':'grass',
  '日光束':'grass','疯狂植物':'grass','叶刃':'grass',
  '冰冻光束':'ice','暴风雪':'ice','冰冻拳':'ice','冰砾':'ice',
  '空手劈':'fighting','近身战':'fighting','波导弹':'fighting',
  '劈瓦':'fighting','蛮力':'fighting',
  '毒针':'poison','污泥炸弹':'poison','剧毒':'poison','毒击':'poison',
  '地震':'ground','挖洞':'ground','大地之力':'ground','重踏':'ground',
  '起风':'flying','燕返':'flying','空气斩':'flying','暴风':'flying',
  '念力':'psychic','精神强念':'psychic','精神冲击':'psychic',
  '虫咬':'bug','十字剪':'bug','虫鸣':'bug','吸血':'bug',
  '落石':'rock','岩崩':'rock','岩石封锁':'rock',
  '暗影球':'ghost','暗影爪':'ghost','惊吓':'ghost',
  '龙息':'dragon','龙爪':'dragon','龙之波动':'dragon','逆鳞':'dragon',
  '咬住':'dark','咬碎':'dark','突袭':'dark','恶之波动':'dark',
  '金属爪':'steel','铁头':'steel','子弹拳':'steel','加农光炮':'steel',
  '魔法闪耀':'fairy','月亮之力':'fairy','嬉闹':'fairy'
};

const PROFILE = {
  normal:{wave:'triangle',base:420,filter:'highpass',cut:1500},
  fire:{wave:'sawtooth',base:180,filter:'lowpass',cut:1250},
  water:{wave:'sine',base:320,filter:'lowpass',cut:900},
  electric:{wave:'square',base:880,filter:'highpass',cut:2600},
  grass:{wave:'triangle',base:520,filter:'bandpass',cut:1300},
  ice:{wave:'sine',base:1250,filter:'highpass',cut:3200},
  fighting:{wave:'square',base:145,filter:'lowpass',cut:700},
  poison:{wave:'sawtooth',base:240,filter:'bandpass',cut:650},
  ground:{wave:'triangle',base:95,filter:'lowpass',cut:420},
  flying:{wave:'sine',base:760,filter:'highpass',cut:1800},
  psychic:{wave:'sine',base:660,filter:'bandpass',cut:1700},
  bug:{wave:'sawtooth',base:390,filter:'bandpass',cut:2100},
  rock:{wave:'square',base:115,filter:'lowpass',cut:500},
  ghost:{wave:'sine',base:210,filter:'bandpass',cut:800},
  dragon:{wave:'sawtooth',base:75,filter:'lowpass',cut:1000},
  dark:{wave:'sawtooth',base:130,filter:'lowpass',cut:580},
  steel:{wave:'square',base:980,filter:'highpass',cut:3600},
  fairy:{wave:'sine',base:1040,filter:'highpass',cut:2400}
};

const THEMES = {
  explore: {
    name:'探索音乐',
    bpm:76,
    chords:[
      [261.63,329.63,392,493.88],
      [220,261.63,329.63,392],
      [174.61,220,261.63,349.23],
      [196,246.94,293.66,392]
    ],
    melody:[
      523.25,659.25,587.33,493.88,
      440,392,440,523.25,
      587.33,523.25,440,392,
      349.23,392,440,493.88
    ]
  },
  battle: {
    name:'战斗音乐',
    bpm:112,
    chords:[
      [196,246.94,293.66,369.99],
      [164.81,207.65,246.94,329.63],
      [220,261.63,329.63,392],
      [185,233.08,277.18,369.99]
    ],
    melody:[
      587.33,659.25,783.99,659.25,
      523.25,587.33,698.46,783.99,
      880,783.99,698.46,587.33,
      523.25,587.33,659.25,783.99
    ]
  }
};

function initAudio() {
  if (!ctx) {
    ctx = new AC();

    master = ctx.createGain();
    musicGain = ctx.createGain();
    sfxGain = ctx.createGain();

    master.gain.value = CFG.master;
    musicGain.gain.value = 0;
    sfxGain.gain.value = CFG.sfx;

    musicGain.connect(master);
    sfxGain.connect(master);
    master.connect(ctx.destination);
  }

  if (ctx.state !== 'running') return ctx.resume();
  return Promise.resolve();
}

function envelope(g, at, peak, duration) {
  g.gain.cancelScheduledValues(at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.015);
  g.gain.exponentialRampToValueAtTime(
    0.0001,
    at + duration
  );
}

function tone(freq,duration,wave,volume,dest,at) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = wave || 'sine';
  osc.frequency.setValueAtTime(Math.max(20,freq),at);

  envelope(gain,at,volume || 0.06,duration);

  osc.connect(gain);
  gain.connect(dest || sfxGain);

  osc.start(at);
  osc.stop(at + duration + 0.05);
}

function noise(duration,volume,filter,cut,at) {
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1,length,ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for(let i=0;i<length;i++) {
    data[i] = (Math.random()*2-1)*(1-i/length);
  }

  const source = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  source.buffer = buffer;
  f.type = filter;
  f.frequency.value = cut;

  envelope(gain,at,volume,duration);

  source.connect(f);
  f.connect(gain);
  gain.connect(sfxGain);
  source.start(at);
}

function stopMusic() {
  if(timer) clearInterval(timer);
  timer = null;
}

function startMusic() {
  if(!enabled || !ctx || ctx.state !== 'running') return;

  stopMusic();
  step = 0;

  const theme = THEMES[mode];
  const interval = 60000 / theme.bpm / 2;

  timer = setInterval(() => {
    if(!enabled || !ctx || ctx.state !== 'running') return;

    const at = ctx.currentTime + 0.025;
    const i = step % 16;
    const bar = Math.floor(step / 16) % 4;

    if(i === 0) {
      theme.chords[bar].forEach((n,j) => {
        tone(n,1.2,'sine',0.025/(j+1),musicGain,at);
      });
    }

    if(i % 2 === 0) {
      tone(
        theme.melody[i],
        mode === 'battle' ? 0.32 : 0.55,
        'triangle',
        mode === 'battle' ? 0.055 : 0.035,
        musicGain,
        at
      );
    }

    if(mode === 'battle' && i % 4 === 0) {
      tone(theme.chords[bar][0]/2,0.25,'sine',0.045,musicGain,at);
    }

    step++;
  },interval);
}

async function enableAudio() {
  try {
    enabled = true;
    await initAudio();

    musicGain.gain.setTargetAtTime(
      CFG.music,
      ctx.currentTime,
      0.08
    );

    startMusic();
    updateStatus('音乐已开启');
    updateButton();
  } catch(e) {
    console.error(e);
    updateStatus('音频启动失败，请再次点击');
  }
}

function disableAudio() {
  enabled = false;
  stopMusic();

  if(ctx) {
    musicGain.gain.setTargetAtTime(0,ctx.currentTime,0.05);
  }

  updateStatus('音乐已关闭');
  updateButton();
}

function switchMusic(nextMode) {
  mode = nextMode;

  const label = ui.querySelector('#pca-mode-name');
  if(label) label.textContent = THEMES[mode].name;

  if(enabled) startMusic();

  updateStatus('当前音乐：' + THEMES[mode].name);
}

function setVolume(type,value) {
  CFG[type] = Number(value)/100;

  if(!ctx) return;

  const target = {
    master:master,
    music:musicGain,
    sfx:sfxGain
  }[type];

  if(target) {
    target.gain.setTargetAtTime(
      CFG[type],
      ctx.currentTime,
      0.04
    );
  }
}

async function testSound() {
  await initAudio();

  const at = ctx.currentTime + 0.03;

  tone(523.25,0.25,'sine',0.18,sfxGain,at);
  tone(659.25,0.25,'sine',0.18,sfxGain,at+0.28);
  tone(783.99,0.4,'sine',0.2,sfxGain,at+0.56);

  updateStatus('测试声音已播放');
}

function hash(s) {
  let h = 2166136261;

  for(let i=0;i<s.length;i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h,16777619);
  }

  return h >>> 0;
}

async function playMove(name,type) {
  if(!enabled) return;

  await initAudio();

  const p = PROFILE[type] || PROFILE.normal;
  const seed = hash(name);
  const base = p.base * (0.82 + (seed%1000)/2500);
  const at = ctx.currentTime + 0.02;

  tone(base*2,0.22,p.wave,0.07,sfxGain,at);
  tone(base*1.3,0.28,'sine',0.06,sfxGain,at+0.12);
  noise(0.18,0.07,p.filter,p.cut,at);

  if(type === 'fire') {
    tone(base*3,0.35,'sawtooth',0.09,sfxGain,at+0.08);
  }

  if(type === 'electric') {
    tone(base*4,0.12,'square',0.1,sfxGain,at+0.05);
    tone(base*5,0.12,'square',0.08,sfxGain,at+0.16);
  }

  if(type === 'water') {
    noise(0.3,0.09,'lowpass',900,at+0.08);
  }

  if(type === 'ground' || type === 'rock' || type === 'fighting') {
    tone(65,0.3,'sine',0.12,sfxGain,at+0.1);
  }

  updateStatus('技能音效：' + name);
}

function findMove(text) {
  let best = '';

  for(const name of Object.keys(MOVE_TYPES)) {
    if(text.includes(name) && name.length > best.length) {
      best = name;
    }
  }

  return best ? {name:best,type:MOVE_TYPES[best]} : null;
}

let lastMoveTime = 0;

function handleGameClick(e) {
  const el = e.target.closest(
    'button,[role="button"],[class*="move"],[class*="skill"],[class*="attack"],[class*="card"]'
  );

  if(!el || el.closest('#pca42')) return;

  const text = (el.innerText || el.textContent || '').trim();
  const move = findMove(text);

  if(move && Date.now()-lastMoveTime > 250) {
    lastMoveTime = Date.now();
    playMove(move.name,move.type);
  }
}

function updateButton() {
  const b = ui && ui.querySelector('#pca-toggle');
  if(b) b.textContent = enabled ? '♫ 音乐已开启' : '♫ 音乐已关闭';
}

function updateStatus(text) {
  const el = ui && ui.querySelector('#pca-status');
  if(el) el.textContent = text;
}

function addUI() {
  if(ui || !document.body) return;

  ui = document.createElement('div');
  ui.id = 'pca42';

  ui.innerHTML = `
    <button id="pca-toggle">♫ 音乐已关闭</button>
    <button id="pca-settings">⚙ 设置</button>

    <section id="pca-panel">
      <header>
        <b>PokeCatch Audio 4.2</b>
        <button id="pca-close">×</button>
      </header>

      <p>音乐切换</p>
      <div class="pca-row">
        <button id="pca-explore">🌿 探索音乐</button>
        <button id="pca-battle">⚔ 战斗音乐</button>
      </div>

      <p id="pca-mode-name">探索音乐</p>

      <label class="pca-auto">
        <input type="checkbox" id="pca-auto" checked>
        自动切换探索/战斗音乐
      </label>

      <button id="pca-test">▶ 测试声音</button>

      <p>音量调节</p>

      <label>
        总音量
        <input id="pca-master" type="range" min="0" max="100" value="75">
        <span id="pca-master-value">75%</span>
      </label>

      <label>
        背景音乐
        <input id="pca-music" type="range" min="0" max="100" value="45">
        <span id="pca-music-value">45%</span>
      </label>

      <label>
        技能音效
        <input id="pca-sfx" type="range" min="0" max="100" value="80">
        <span id="pca-sfx-value">80%</span>
      </label>

      <small id="pca-status">等待启动</small>
    </section>
  `;

  const style = document.createElement('style');

  style.textContent = `
    #pca42 {
      position:fixed;
      right:12px;
      bottom:100px;
      z-index:2147483647;
      font-family:system-ui,sans-serif;
      color:white;
    }

    #pca42 button {
      border:0;
      border-radius:12px;
      padding:10px 13px;
      margin:3px;
      background:#34486d;
      color:white;
      font-weight:700;
      cursor:pointer;
    }

    #pca-toggle {
      background:#d94e58!important;
      border-radius:24px!important;
    }

    #pca-panel {
      display:none;
      position:absolute;
      right:0;
      bottom:48px;
      width:min(310px,calc(100vw - 32px));
      box-sizing:border-box;
      padding:15px;
      border-radius:16px;
      background:#171b2b;
      box-shadow:0 8px 28px #0009;
    }

    #pca-panel.open { display:block; }

    #pca-panel header {
      display:flex;
      justify-content:space-between;
      align-items:center;
    }

    #pca-panel p {
      font-size:13px;
      color:#a9caff;
      margin:13px 0 7px;
    }

    #pca-panel label {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:7px;
      font-size:12px;
      margin:13px 0;
    }

    #pca-panel input[type=range] {
      width:115px;
      accent-color:#e65b68;
    }

    #pca-panel input[type=checkbox] {
      accent-color:#e65b68;
    }

    #pca-panel .pca-row {
      display:flex;
      gap:5px;
    }

    #pca-panel .pca-row button {
      flex:1;
      font-size:12px;
    }

    #pca-test {
      width:100%;
      background:#3d659c;
    }

    #pca-status {
      display:block;
      color:#c4cce0;
      font-size:11px;
      margin-top:12px;
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(ui);

  const panel = ui.querySelector('#pca-panel');

  ui.querySelector('#pca-toggle').addEventListener('click',()=>{
    if(enabled) disableAudio();
    else enableAudio();
  });

  ui.querySelector('#pca-settings').addEventListener('click',()=>{
    panel.classList.toggle('open');
  });

  ui.querySelector('#pca-close').addEventListener('click',()=>{
    panel.classList.remove('open');
  });

  ui.querySelector('#pca-explore').addEventListener('click',()=>{
    autoMode = false;
    ui.querySelector('#pca-auto').checked = false;
    switchMusic('explore');
  });

  ui.querySelector('#pca-battle').addEventListener('click',()=>{
    autoMode = false;
    ui.querySelector('#pca-auto').checked = false;
    switchMusic('battle');
  });

  ui.querySelector('#pca-auto').addEventListener('change',e=>{
    autoMode = e.target.checked;
    updateStatus(autoMode ? '已启用自动切换' : '已关闭自动切换');
  });

  ui.querySelector('#pca-test').addEventListener('click',testSound);

  for(const type of ['master','music','sfx']) {
    const slider = ui.querySelector('#pca-'+type);
    const output = ui.querySelector('#pca-'+type+'-value');

    slider.addEventListener('input',e=>{
      const value = e.target.value;
      output.textContent = value + '%';
      setVolume(type,value);
    });
  }
}

let previousBattle = false;

function detectBattle() {
  if(!autoMode) return;

  const text = (document.body.innerText || '').slice(0,12000);

  const battle = /战斗中|野生.*出现|对手.*出现|造成了伤害|受到.*伤害/.test(text);

  if(battle !== previousBattle) {
    previousBattle = battle;
    switchMusic(battle ? 'battle' : 'explore');
  }
}

function boot() {
  addUI();

  document.addEventListener('click',handleGameClick,true);

  setInterval(detectBattle,1500);
}

if(document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded',boot,{once:true});
} else {
  boot();
}

})();