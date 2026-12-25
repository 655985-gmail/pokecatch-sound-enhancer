
// ==UserScript==
// @name         PokeCatch Sound Enhancer V6
// @namespace    https://github.com/655985-gmail/pokecatch-sound-enhancer
// @version      6.0.1
// @description  Original music and dynamic sound effects for PokeCatch Online
// @match        https://pokecatch-online.app/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/655985-gmail/pokecatch-sound-enhancer/main/pokecatch-sound-enhancer.user.js
// @downloadURL  https://raw.githubusercontent.com/655985-gmail/pokecatch-sound-enhancer/main/pokecatch-sound-enhancer.user.js
// ==/UserScript==

(() => {
'use strict';

if (window.__PokeCatchSoundV6) return;
window.__PokeCatchSoundV6 = true;

const VERSION = '6.0.1';
const STORE = 'pokecatch_sound_v6';

const TRACKS = [
  {name:'New Adventure',group:'explore',bpm:112,key:60,scale:0},
  {name:'Green Route',group:'explore',bpm:118,key:64,scale:1},
  {name:'Coastal Breeze',group:'explore',bpm:102,key:67,scale:2},
  {name:'Quiet Forest',group:'explore',bpm:88,key:57,scale:3},
  {name:'Mountain Trail',group:'explore',bpm:108,key:62,scale:4},
  {name:'Night Journey',group:'explore',bpm:92,key:65,scale:5},
  {name:'Golden City',group:'explore',bpm:124,key:60,scale:6},
  {name:'Ancient Ruins',group:'explore',bpm:96,key:55,scale:7},
  {name:'Ocean Route',group:'explore',bpm:116,key:69,scale:8},
  {name:'Snowfield',group:'explore',bpm:84,key:62,scale:9},
  {name:'Victory Road',group:'explore',bpm:132,key:59,scale:10},
  {name:'Faraway Horizon',group:'explore',bpm:104,key:64,scale:11},

  {name:'Wild Encounter',group:'battle',bpm:144,key:60,scale:12},
  {name:'Trainer Challenge',group:'battle',bpm:152,key:62,scale:13},
  {name:'Rival Battle',group:'battle',bpm:160,key:65,scale:14},
  {name:'Electric Duel',group:'battle',bpm:168,key:57,scale:15},
  {name:'Forest Guardian',group:'battle',bpm:146,key:67,scale:16},
  {name:'Water Arena',group:'battle',bpm:150,key:60,scale:17},
  {name:'Gym Leader',group:'battle',bpm:164,key:55,scale:18},
  {name:'Elite Challenge',group:'battle',bpm:172,key:62,scale:19},
  {name:'Desert Clash',group:'battle',bpm:156,key:64,scale:20},
  {name:'Cyber Battle',group:'battle',bpm:176,key:57,scale:21},
  {name:'Dragon Awakening',group:'battle',bpm:148,key:59,scale:22},
  {name:'Legendary Encounter',group:'battle',bpm:138,key:53,scale:23},
  {name:'Champion Theme',group:'battle',bpm:180,key:60,scale:24},
  {name:'Final Showdown',group:'battle',bpm:184,key:62,scale:25},
  {name:'Starlight Battle',group:'battle',bpm:158,key:67,scale:26},
  {name:'Last Victory',group:'battle',bpm:188,key:57,scale:27}
];

const SCALES = [
 [0,2,4,7,9],[0,2,3,7,9],[0,2,4,5,7,9,11],
 [0,3,5,7,10],[0,2,4,7,10],[0,2,5,7,9],
 [0,2,4,7,9,11],[0,1,5,7,8],[0,2,4,7,9],
 [0,2,3,5,7,10],[0,2,4,6,7,9,11],[0,3,5,7,9],
 [0,2,4,7,9],[0,2,3,7,10],[0,2,4,5,7,9,10],
 [0,1,4,7,9],[0,2,5,7,10],[0,2,4,7,11],
 [0,2,4,7,9],[0,3,5,7,10],[0,2,4,6,7,9],
 [0,1,3,7,8],[0,2,4,7,9],[0,3,5,7,10],
 [0,2,4,7,11],[0,1,4,6,7,9],[0,2,4,5,7,9],
 [0,2,3,7,10]
];

const PROGRESSIONS = [
 [0,3,4,0],[0,5,3,4],[0,4,5,3],[0,3,5,4],
 [0,6,3,4],[0,4,1,5],[0,5,6,4],[0,3,0,4]
];

const DEFAULTS = {
 enabled:true,
 music:true,
 effects:true,
 auto:true,
 volume:0.62,
 effectVolume:0.8,
 mode:'auto',
 shuffle:false,
 clicks:true,
 weather:true,
 autoSkills:true
};

let cfg = {...DEFAULTS};
try {
 cfg = {...DEFAULTS,...JSON.parse(localStorage.getItem(STORE)||'{}')};
} catch(e) {}

let ctx = null;
let master = null;
let musicBus = null;
let fxBus = null;
let scheduler = null;
let nextTime = 0;
let step = 0;
let currentTrack = 0;
let currentMode = cfg.mode || 'auto';
let battleDetected = false;
let weatherDetected = 'clear';
let lastDetection = '等待检测';
let lastSkill = '';
let lastClick = 0;
let observer = null;
let panel = null;
let panelToggle = null;
let trackLabel = null;
let statusLabel = null;
let debugLabel = null;
let trackSelect = null;
let musicSlider = null;
let fxSlider = null;
let unlocked = false;
let lastAutoSwitch = 0;

function save() {
 try {
  cfg.mode = currentMode;
  cfg.track = currentTrack;
  localStorage.setItem(STORE,JSON.stringify(cfg));
 } catch(e) {}
}

function clamp(v,min,max) {
 return Math.max(min,Math.min(max,v));
}

function midi(n) {
 return 440*Math.pow(2,(n-69)/12);
}

function unlockAudio() {
 if(!ctx) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if(!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  musicBus = ctx.createGain();
  fxBus = ctx.createGain();
  musicBus.connect(master);
  fxBus.connect(master);
  master.connect(ctx.destination);
  updateVolumes();
 }
 if(ctx.state === 'suspended') ctx.resume().catch(()=>{});
 unlocked = true;
 return true;
}

function updateVolumes() {
 if(!ctx) return;
 const now = ctx.currentTime;
 master.gain.setTargetAtTime(cfg.enabled?1:0,now,0.04);
 musicBus.gain.setTargetAtTime(cfg.music?cfg.volume:0,now,0.04);
 fxBus.gain.setTargetAtTime(cfg.effects?cfg.effectVolume:0,now,0.04);
}

function tone(freq,time,duration,type='sine',volume=0.1,bus=musicBus,cutoff=5000,slide=0) {
 if(!ctx || !bus || !Number.isFinite(freq) || freq<=0) return;
 const osc=ctx.createOscillator();
 const filter=ctx.createBiquadFilter();
 const gain=ctx.createGain();

 osc.type=type;
 osc.frequency.setValueAtTime(freq,time);
 if(slide) {
  osc.frequency.exponentialRampToValueAtTime(Math.max(20,freq*slide),time+duration);
 }

 filter.type='lowpass';
 filter.frequency.setValueAtTime(cutoff,time);

 gain.gain.setValueAtTime(0.0001,time);
 gain.gain.exponentialRampToValueAtTime(Math.max(0.0002,volume),time+Math.min(0.025,duration*0.2));
 gain.gain.exponentialRampToValueAtTime(0.0001,time+duration);

 osc.connect(filter);
 filter.connect(gain);
 gain.connect(bus);
 osc.start(time);
 osc.stop(time+duration+0.04);
}

function noise(time,duration,volume,type='highpass',cutoff=1800,bus=fxBus) {
 if(!ctx || !bus) return;
 const length=Math.max(1,Math.floor(ctx.sampleRate*duration));
 const buffer=ctx.createBuffer(1,length,ctx.sampleRate);
 const data=buffer.getChannelData(0);

 for(let i=0;i<length;i++) {
  data[i]=(Math.random()*2-1)*(1-i/length);
 }

 const src=ctx.createBufferSource();
 const filter=ctx.createBiquadFilter();
 const gain=ctx.createGain();

 src.buffer=buffer;
 filter.type=type;
 filter.frequency.value=cutoff;
 gain.gain.setValueAtTime(volume,time);
 gain.gain.exponentialRampToValueAtTime(0.0001,time+duration);

 src.connect(filter);
 filter.connect(gain);
 gain.connect(bus);
 src.start(time);
 src.stop(time+duration);
}

function randomGenerator(seed) {
 let x=(seed+1)*374761393;
 return () => {
  x=(x*1664525+1013904223)>>>0;
  return x/4294967296;
 };
}

function makeMelody(track,bar) {
 const rnd=randomGenerator(track.scale*991+bar*37);
 const scale=SCALES[track.scale];
 const notes=[];
 let degree=(bar*2)%scale.length;

 for(let i=0;i<16;i++) {
  if(i%2===0 || rnd()>0.58) {
   degree=(degree+Math.floor(rnd()*3)-1+scale.length)%scale.length;
   const octave=(bar%4===3 && rnd()>0.65)?12:0;
   notes.push({position:i,note:track.key+12+scale[degree]+octave});
  }
 }
 return notes;
}

function playDrums(track,pos,time,bar) {
 const battle=track.group==='battle';
 const kick=battle?[0,6,8,14].includes(pos):[0,8].includes(pos);
 const snare=[4,12].includes(pos) && (battle || bar%2===1);
 const hat=battle?pos%2===0:pos%4===2;

 if(kick) {
  tone(58,time,0.15,'sine',battle?0.13:0.07,musicBus,180,0.45);
 }
 if(snare) {
  noise(time,0.1,battle?0.07:0.03,'bandpass',1800,musicBus);
 }
 if(hat) {
  noise(time,0.035,battle?0.024:0.012,'highpass',7500,musicBus);
 }
}

function playStep(time) {
 const track=TRACKS[currentTrack];
 const beat=60/track.bpm;
 const bar=Math.floor(step/16);
 const pos=step%16;
 const scale=SCALES[track.scale];
 const progression=PROGRESSIONS[track.scale%PROGRESSIONS.length];
 const chord=progression[bar%4];
 const root=track.key+scale[chord%scale.length];

 // Section development: intro, A, B and climax.
 const section=Math.floor(step/64);
 const intensity=section===0?0.82:section===1?1:section===2?1.12:1.22;

 // Chord layer.
 if(pos===0 || pos===8) {
  const chordNotes=[
   root,
   root+scale[(chord+2)%scale.length]+12,
   root+scale[(chord+4)%scale.length]+12
  ];

  chordNotes.forEach((note,i)=>{
   tone(
    midi(note),
    time,
    beat*1.8,
    track.group==='battle'?'sawtooth':'triangle',
    (track.group==='battle'?0.027:0.022)*intensity,
    musicBus,
    track.group==='battle'?2600:1800
   );
  });
 }

 // Bass.
 if(pos%4===0) {
  tone(
   midi(root-24),
   time,
   beat*0.75,
   'triangle',
   (track.group==='battle'?0.105:0.075)*intensity,
   musicBus,
   500
  );
 }

 // Lead melody.
 const melody=makeMelody(track,bar%16);
 const note=melody.find(n=>n.position===pos);

 if(note) {
  const accent=pos%4===0?1.2:1;
  tone(
   midi(note.note),
   time,
   beat*0.72,
   track.group==='battle'?'square':'triangle',
   (track.group==='battle'?0.07:0.055)*accent*intensity,
   musicBus,
   track.group==='battle'?4200:3200
  );

  if(pos%8===0 && track.group==='explore') {
   tone(midi(note.note+12),time+0.012,beat*0.38,'sine',0.017,musicBus,5200);
  }
 }

 // Arpeggio.
 if(pos%2===1 && (track.group==='battle' || bar%2===0)) {
  const d=scale[(pos+bar)%scale.length];
  tone(
   midi(root+12+d+12),
   time,
   beat*0.22,
   'triangle',
   track.group==='battle'?0.023:0.014,
   musicBus,
   5200
  );
 }

 playDrums(track,pos,time,bar);
 step++;

 // 16 bars per track, then advance within the same category.
 if(step>=256) {
  step=0;
  advanceTrack();
 }
}

function advanceTrack() {
 const group=TRACKS[currentTrack].group;
 const list=TRACKS.map((t,i)=>t.group===group?i:-1).filter(i=>i>=0);

 if(cfg.shuffle) {
  let next=currentTrack;
  if(list.length>1) {
   while(next===currentTrack) {
    next=list[Math.floor(Math.random()*list.length)];
   }
  }
  currentTrack=next;
 } else {
  const p=list.indexOf(currentTrack);
  currentTrack=list[(p+1)%list.length];
 }

 save();
 updateUI();
}

function schedulerTick() {
 if(!ctx || !cfg.enabled || !cfg.music || !unlocked) return;

 const horizon=0.13;
 while(nextTime<ctx.currentTime+horizon) {
  const beat=60/TRACKS[currentTrack].bpm;
  playStep(nextTime);
  nextTime+=beat/4;
 }
}

function startMusic(reset=false) {
 if(!unlockAudio()) return;
 if(!cfg.enabled || !cfg.music) return;

 if(reset || !scheduler) {
  step=0;
  nextTime=ctx.currentTime+0.06;
 }

 if(!scheduler) {
  scheduler=setInterval(schedulerTick,25);
 }

 updateVolumes();
}

function stopMusic() {
 if(scheduler) {
  clearInterval(scheduler);
  scheduler=null;
 }
}

function setTrack(index) {
 currentTrack=clamp(Number(index)||0,0,TRACKS.length-1);
 step=0;
 if(ctx) nextTime=ctx.currentTime+0.06;
 save();
 updateUI();
}

function nextTrack(direction=1) {
 const group=TRACKS[currentTrack].group;
 const list=TRACKS.map((t,i)=>t.group===group?i:-1).filter(i=>i>=0);
 const pos=list.indexOf(currentTrack);
 setTrack(list[(pos+direction+list.length)%list.length]);
}

function setMode(mode) {
 currentMode=mode;
 if(mode==='explore') setTrack(0);
 else if(mode==='battle') setTrack(12);
 save();
 updateUI();
}

function clickSound() {
 if(!cfg.enabled || !cfg.effects || !cfg.clicks) return;
 if(!unlockAudio()) return;

 const t=ctx.currentTime;
 tone(880,t,0.035,'sine',0.045,fxBus,5000);
 tone(1320,t+0.018,0.045,'sine',0.025,fxBus,6000);
}

function skillSound(name) {
 if(!cfg.enabled || !cfg.effects || !unlockAudio()) return;

 const t=ctx.currentTime;
 const s=String(name||'').toLowerCase();

 if(/fire|flame|火|焰|喷射火焰/.test(s)) {
  noise(t,0.24,0.12,'lowpass',1200,fxBus);
  tone(180,t,0.3,'sawtooth',0.08,fxBus,1600,3);
 } else if(/water|水|冲浪|水枪/.test(s)) {
  noise(t,0.3,0.11,'lowpass',900,fxBus);
  tone(520,t+0.02,0.22,'sine',0.07,fxBus,2400,0.55);
 } else if(/electric|thunder|电|雷|十万伏特/.test(s)) {
  tone(1200,t,0.07,'sawtooth',0.13,fxBus,5000,0.25);
  tone(700,t+0.08,0.14,'square',0.09,fxBus,4000,1.8);
  noise(t,0.12,0.08,'highpass',3000,fxBus);
 } else if(/grass|leaf|草|叶|藤鞭/.test(s)) {
  noise(t,0.22,0.07,'bandpass',1800,fxBus);
  tone(900,t+0.02,0.2,'triangle',0.05,fxBus,4000,0.6);
 } else if(/ice|freeze|冰|雪/.test(s)) {
  tone(1500,t,0.18,'sine',0.07,fxBus,6000,0.6);
  tone(2200,t+0.08,0.2,'triangle',0.045,fxBus,7000,0.7);
 } else if(/psychic|精神|超能力/.test(s)) {
  tone(500,t,0.35,'sine',0.075,fxBus,3000,2);
  tone(900,t+0.12,0.24,'triangle',0.045,fxBus,4500,0.5);
 } else {
  tone(240,t,0.13,'sawtooth',0.1,fxBus,2400,2.5);
  tone(640,t+0.09,0.16,'triangle',0.07,fxBus,4000,0.5);
 }
 lastSkill=String(name).slice(0,50);
 updateUI();
}

function weatherSound(type) {
 if(!cfg.enabled || !cfg.effects || !cfg.weather || !unlockAudio()) return;

 const t=ctx.currentTime;

 if(type==='rain') {
  noise(t,1.1,0.035,'highpass',2200,fxBus);
 } else if(type==='storm') {
  noise(t,0.7,0.08,'lowpass',350,fxBus);
  tone(48,t,0.8,'sine',0.1,fxBus,180,0.65);
 } else if(type==='wind') {
  noise(t,1.1,0.035,'bandpass',650,fxBus);
 } else if(type==='snow') {
  noise(t,0.8,0.018,'highpass',5000,fxBus);
 }
}

function isVisible(node) {
 if(!node || !node.getBoundingClientRect) return false;
 const r=node.getBoundingClientRect();
 const style=getComputedStyle(node);
 return r.width>0 && r.height>0 &&
  style.display!=='none' &&
  style.visibility!=='hidden' &&
  Number(style.opacity)!==0;
}

function detectBattle() {
 const selectors=[
  '[data-battle="true"]',
  '[class*="battle" i]',
  '[id*="battle" i]',
  '[class*="combat" i]',
  '[aria-label*="battle" i]'
 ];

 let marked=false;
 for(const selector of selectors) {
  try {
   const nodes=document.querySelectorAll(selector);
   for(const node of nodes) {
    if(isVisible(node)) {
     marked=true;
     break;
    }
   }
  } catch(e) {}
  if(marked) break;
 }

 const text=(document.body?.innerText||'').slice(-9000).toLowerCase();
 const positive=/wild pok[eé]mon|trainer battle|battle started|battle log|fight|run away|野生宝可梦|战斗中|对战中|逃跑/.test(text);
 const negative=/battle ended|victory|defeated|战斗结束|战斗胜利|已击败/.test(text);

 if(negative && !marked) return false;
 return marked || positive;
}

function detectWeather() {
 const text=(document.body?.innerText||'').slice(-9000).toLowerCase();

 if(/thunderstorm|lightning|雷暴|闪电|暴风雨/.test(text)) return 'storm';
 if(/\brain\b|rainy|rainfall|下雨|降雨|雨天/.test(text)) return 'rain';
 if(/\bsnow\b|snowing|snowfall|下雪|雪天/.test(text)) return 'snow';
 if(/\bwindy\b|strong wind|大风|刮风/.test(text)) return 'wind';

 return 'clear';
}

function inspectGame() {
 const newBattle=detectBattle();

 if(newBattle!==battleDetected) {
  battleDetected=newBattle;
  lastDetection='战斗状态变化：'+(newBattle?'检测到战斗':'未检测到战斗');

  if(currentMode==='auto' && cfg.auto && Date.now()-lastAutoSwitch>1200) {
   const wanted=newBattle?12:0;
   if(TRACKS[currentTrack].group!==(newBattle?'battle':'explore')) {
    setTrack(wanted);
    lastAutoSwitch=Date.now();
   }
  }
 }

 const weather=detectWeather();

 if(weather!==weatherDetected) {
  weatherDetected=weather;
  lastDetection+='；天气变化：'+weather;
  if(weather!=='clear') weatherSound(weather);
 }

 updateStatus();
}

function inspectAddedText(text) {
 if(!cfg.autoSkills || !cfg.effects || !text) return;

 const s=String(text).toLowerCase();
 const skillWords=[
  /flamethrower|fire blast|ember|火焰|喷射火焰|大字爆/,
  /water gun|surf|hydro pump|水枪|冲浪|水炮/,
  /thunderbolt|thunder|电击|十万伏特|打雷/,
  /razor leaf|vine whip|leaf storm|藤鞭|飞叶快刀|叶暴风/,
  /ice beam|blizzard|冰冻光束|暴风雪/,
  /psychic|psybeam|精神强念|幻象光线/
 ];

 const found=skillWords.findIndex(re=>re.test(s));
 if(found<0) return;

 const now=Date.now();
 if(now-window.__pcaLastSkill<850) return;
 window.__pcaLastSkill=now;

 const names=['fire','water','electric','grass','ice','psychic'];
 skillSound(names[found]);
}

function observeGame() {
 if(observer) observer.disconnect();

 observer=new MutationObserver(records=>{
  let changed=false;

  for(const record of records) {
   if(record.type==='characterData' && record.target?.textContent) {
    inspectAddedText(record.target.textContent);
    changed=true;
   }

   for(const node of record.addedNodes||[]) {
    if(node.nodeType===Node.TEXT_NODE) {
     inspectAddedText(node.textContent);
     changed=true;
    } else if(node.nodeType===Node.ELEMENT_NODE) {
     const text=node.innerText||node.textContent||'';
     if(text.length<1200) inspectAddedText(text);
     changed=true;
    }
   }
  }

  if(changed) {
   clearTimeout(observeGame.timer);
   observeGame.timer=setTimeout(inspectGame,350);
  }
 });

 observer.observe(document.body,{
  subtree:true,
  childList:true,
  characterData:true,
  attributes:true
 });

 inspectGame();
}

function makeElement(tag,attrs={},text='') {
 const node=document.createElement(tag);

 Object.entries(attrs).forEach(([key,value])=>{
  if(key==='style') node.style.cssText=value;
  else node.setAttribute(key,value);
 });

 if(text) node.textContent=text;
 return node;
}

function makeButton(text,fn) {
 const b=makeElement('button',{type:'button'},text);
 b.addEventListener('click',()=>{
  unlockAudio();
  fn();
 });
 return b;
}

function buildPanel() {
 if(document.getElementById('pca-v6-panel')) return;

 const style=makeElement('style');
 style.textContent=`
 #pca-v6-panel{
 position:fixed;right:10px;bottom:16px;z-index:2147483646;
 width:275px;max-height:80vh;overflow:auto;
 background:rgba(18,22,32,.97);color:#f5f7ff;
 border:1px solid #58647c;border-radius:14px;padding:12px;
 font:13px -apple-system,BlinkMacSystemFont,sans-serif;
 box-shadow:0 5px 24px #0008;box-sizing:border-box
 }
 #pca-v6-panel *{box-sizing:border-box}
 #pca-v6-panel button,#pca-v6-panel select{
 background:#303b50;color:white;border:1px solid #58647c;
 border-radius:8px;padding:7px 8px;font-size:12px
 }
 #pca-v6-panel button:active{background:#536b91}
 #pca-v6-panel .row{display:flex;gap:6px;margin:7px 0;flex-wrap:wrap}
 #pca-v6-panel .row button{flex:1}
 #pca-v6-panel .head{display:flex;justify-content:space-between;
 align-items:center;font-weight:700;margin-bottom:8px}
 #pca-v6-panel .track{font-weight:700;color:#a9ceff;margin:9px 0}
 #pca-v6-panel .label{font-size:11px;color:#bdc9dd;margin-top:8px}
 #pca-v6-panel input[type=range]{width:100%;accent-color:#8ebaff}
 #pca-v6-panel select{width:100%}
 #pca-v6-panel .status{font-size:11px;color:#b6c4d8;line-height:1.6;margin-top:8px}
 #pca-v6-panel .small{font-size:10px;color:#9eabc0;margin-top:6px}
 #pca-v6-open{
 position:fixed;right:10px;bottom:12px;z-index:2147483645;
 background:#26344b;color:white;border:1px solid #71829c;
 border-radius:20px;padding:9px 12px;font-size:12px
 }`;
 document.head.appendChild(style);

 panel=makeElement('div',{id:'pca-v6-panel'});
 const head=makeElement('div',{class:'head'});
 head.append(makeElement('span',{},'♪ PokeCatch Sound V6'));
 head.append(makeButton('隐藏',()=>{
  panel.style.display='none';
  panelToggle.style.display='block';
 }));
 panel.append(head);

 const power=makeElement('div',{class:'row'});
 power.append(makeButton('总开关',()=>{
  cfg.enabled=!cfg.enabled;
  if(cfg.enabled && cfg.music) startMusic(true);
  if(!cfg.enabled) stopMusic();
  updateVolumes();save();updateUI();
 }));
 power.append(makeButton('音乐开关',()=>{
  cfg.music=!cfg.music;
  if(cfg.music && cfg.enabled) startMusic(true);
  else if(!cfg.music) stopMusic();
  updateVolumes();save();updateUI();
 }));
 panel.append(power);

 trackLabel=makeElement('div',{class:'track'});
 panel.append(trackLabel);

 const controls=makeElement('div',{class:'row'});
 controls.append(makeButton('上一首',()=>nextTrack(-1)));
 controls.append(makeButton('下一首',()=>nextTrack(1)));
 controls.append(makeButton('随机播放',()=>{
  cfg.shuffle=!cfg.shuffle;
  save();updateUI();
 }));
 panel.append(controls);

 trackSelect=makeElement('select');
 TRACKS.forEach((track,index)=>{
  const option=makeElement('option',{value:String(index)},
   `${track.group==='explore'?'探索':'战斗'} · ${track.name}`);
  trackSelect.append(option);
 });
 trackSelect.addEventListener('change',()=>setTrack(trackSelect.value));
 panel.append(trackSelect);

 const modes=makeElement('div',{class:'row'});
 modes.append(makeButton('自动模式',()=>setMode('auto')));
 modes.append(makeButton('探索模式',()=>setMode('explore')));
 modes.append(makeButton('战斗模式',()=>setMode('battle')));
 panel.append(modes);

 panel.append(makeElement('div',{class:'label'},'音乐音量'));
 musicSlider=makeElement('input',{type:'range',min:'0',max:'100',value:String(cfg.volume*100)});
 musicSlider.addEventListener('input',()=>{
  cfg.volume=Number(musicSlider.value)/100;
  updateVolumes();save();
 });
 panel.append(musicSlider);

 panel.append(makeElement('div',{class:'label'},'音效音量'));
 fxSlider=makeElement('input',{type:'range',min:'0',max:'100',value:String(cfg.effectVolume*100)});
 fxSlider.addEventListener('input',()=>{
  cfg.effectVolume=Number(fxSlider.value)/100;
  updateVolumes();save();
 });
 panel.append(fxSlider);

 const effects=makeElement('div',{class:'row'});
 effects.append(makeButton('音效开/关',()=>{
  cfg.effects=!cfg.effects;updateVolumes();save();updateUI();
 }));
 effects.append(makeButton('点击测试',clickSound));
 effects.append(makeButton('技能测试',()=>skillSound('electric')));
 panel.append(effects);

 const weather=makeElement('div',{class:'row'});
 weather.append(makeButton('雨声',()=>weatherSound('rain')));
 weather.append(makeButton('雷声',()=>weatherSound('storm')));
 weather.append(makeButton('风声',()=>weatherSound('wind')));
 weather.append(makeButton('雪声',()=>weatherSound('snow')));
 panel.append(weather);

 statusLabel=makeElement('div',{class:'status'});
 panel.append(statusLabel);

 debugLabel=makeElement('div',{class:'small'});
 panel.append(debugLabel);

 panel.append(makeElement('div',{class:'small'},
  `V${VERSION} · 28 original themes · Web Audio`));

 document.body.append(panel);

 panelToggle=makeButton('♪ 音效面板',()=>{
  panel.style.display='block';
  panelToggle.style.display='none';
 });
 panelToggle.id='pca-v6-open';
 panelToggle.style.display='none';
 document.body.append(panelToggle);

 updateUI();
}

function updateStatus() {
 if(!statusLabel) return;
 statusLabel.textContent=
  `模式：${currentMode==='auto'?'自动':currentMode==='battle'?'手动战斗':'手动探索'}\n`+
  `战斗候选：${battleDetected?'是':'否'} · 天气：${weatherDetected}\n`+
  `音乐：${cfg.music?'开启':'关闭'} · 音效：${cfg.effects?'开启':'关闭'}`;

 if(debugLabel) {
  debugLabel.textContent=
   `检测记录：${lastDetection} · 最近技能：${lastSkill||'无'}`;
 }
}

function updateUI() {
 if(!panel) return;
 const track=TRACKS[currentTrack];

 if(trackLabel) {
  trackLabel.textContent=`${currentTrack+1}/28 · ${track.name}`;
 }
 if(trackSelect) trackSelect.value=String(currentTrack);
 if(musicSlider) musicSlider.value=String(cfg.volume*100);
 if(fxSlider) fxSlider.value=String(cfg.effectVolume*100);

 updateStatus();
}

function setupClickSounds() {
 document.addEventListener('click',event=>{
  if(!cfg.enabled || !cfg.effects || !cfg.clicks) return;
  if(Date.now()-lastClick<55) return;
  if(event.target.closest('#pca-v6-panel')) return;

  const target=event.target.closest(
   'button,[role="button"],a,input[type="button"]'
  );
  if(!target) return;

  lastClick=Date.now();
  clickSound();
 },true);
}

function install() {
 buildPanel();
 setupClickSounds();
 observeGame();

 const unlock=()=>{
  if(unlockAudio() && cfg.enabled && cfg.music) startMusic();
 };

 document.addEventListener('touchstart',unlock,{passive:true});
 document.addEventListener('pointerdown',unlock,{passive:true});
 document.addEventListener('keydown',unlock);

 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden && ctx && ctx.state==='suspended') {
   ctx.resume().catch(()=>{});
  }
 });

 // Periodic fallback inspection in case the game changes state
 // without producing a useful DOM mutation.
 setInterval(inspectGame,2500);

 console.info(`[PokeCatch Sound Enhancer] V${VERSION} loaded`);
}

if(document.readyState==='loading') {
 document.addEventListener('DOMContentLoaded',install,{once:true});
} else {
 install();
}

})();
