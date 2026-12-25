
// ==UserScript==
// @name         PokeCatch Sound Enhancer — Elemental Audio Suite
// @namespace    https://pokecatch-online.app/
// @version      4.0.0
// @description  18-type elemental sound engine, move-specific procedural SFX, adaptive exploration/combat music.
// @match        https://pokecatch-online.app/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  if (window.__pokeCatchAudioV4) return;
  window.__pokeCatchAudioV4 = true;

  const CFG = { master:.68, music:.38, sfx:.72, scanMs:1200 };

  const MOVE_TYPES = {
    // Normal
    '抓':'normal','乱抓':'normal','劈开':'normal','撞击':'normal','头锤':'normal','猛撞':'normal','电光一闪':'normal','高速星星':'normal','破坏光线':'normal','泰山压顶':'normal','终极冲击':'normal','百万吨重拳':'normal','百万吨重踢':'normal','自爆':'normal','大爆炸':'normal','拍击':'normal','连环巴掌':'normal','声音类招式':'normal',

    // Fire
    '火花':'fire','喷射火焰':'fire','大字爆炎':'fire','火焰旋涡':'fire','火焰牙':'fire','火焰拳':'fire','闪焰冲锋':'fire','蓄能焰袭':'fire','烧尽':'fire','热风':'fire','过热':'fire','烈火深渊':'fire','喷火':'fire','火焰踢':'fire','闪焰高歌':'fire','魔法火焰':'fire','炼狱':'fire',

    // Water
    '水枪':'water','水炮':'water','冲浪':'water','热水':'water','水流喷射':'water','攀瀑':'water','水流尾':'water','泡沫光线':'water','潮旋':'water','喷水':'water','加农水炮':'water','水流裂破':'water','盐水':'water','水之波动':'water','浸水':'water',

    // Electric
    '电击':'electric','十万伏特':'electric','打雷':'electric','电球':'electric','放电':'electric','电光':'electric','雷电牙':'electric','雷电拳':'electric','疯狂伏特':'electric','伏特攻击':'electric','电磁炮':'electric','电网':'electric','电气场地':'electric','等离子浴':'electric','雷鸣蹴击':'electric',

    // Grass
    '藤鞭':'grass','飞叶快刀':'grass','种子机关枪':'grass','能量球':'grass','日光束':'grass','疯狂植物':'grass','木槌':'grass','木角':'grass','青草滑梯':'grass','叶刃':'grass','种子炸弹':'grass','终极吸取':'grass','寄生种子':'grass','花瓣舞':'grass','蘑菇孢子':'grass','强力鞭打':'grass','草之誓约':'grass',

    // Ice
    '冰冻光束':'ice','暴风雪':'ice','冰冻拳':'ice','冰砾':'ice','冰息':'ice','冰锥':'ice','冰柱坠击':'ice','冷冻干燥':'ice','雪崩':'ice','极光幕':'ice','冰旋':'ice','冰冻牙':'ice','冰封世界':'ice','绝对零度':'ice',

    // Fighting
    '空手劈':'fighting','近身战':'fighting','波导弹':'fighting','真气弹':'fighting','吸取拳':'fighting','增强拳':'fighting','劈瓦':'fighting','飞膝踢':'fighting','飞踢':'fighting','蛮力':'fighting','爆裂拳':'fighting','尖石攻击':'fighting','双倍奉还':'fighting','快速防守':'fighting','真空波':'fighting','子弹拳':'fighting',

    // Poison
    '毒针':'poison','污泥攻击':'poison','污泥炸弹':'poison','毒液冲击':'poison','剧毒':'poison','垃圾射击':'poison','毒击':'poison','毒液陷阱':'poison','酸液炸弹':'poison','毒菱':'poison','溶解液':'poison','十字毒刃':'poison','毒尾':'poison',

    // Ground
    '挖洞':'ground','地震':'ground','大地之力':'ground','重踏':'ground','骨棒乱打':'ground','地裂':'ground','十万马力':'ground','直冲钻':'ground','流沙地狱':'ground','大地波动':'ground','断崖之剑':'ground','热沙大地':'ground','地面之力':'ground',

    // Flying
    '起风':'flying','翅膀攻击':'flying','燕返':'flying','空气斩':'flying','勇鸟猛攻':'flying','暴风':'flying','飞翔':'flying','杂技':'flying','啄钻':'flying','弹跳':'flying','飞行压制':'flying','羽毛舞':'flying','顺风':'flying','神鸟猛击':'flying',

    // Psychic
    '念力':'psychic','精神强念':'psychic','精神冲击':'psychic','精神利刃':'psychic','意念头锤':'psychic','预知未来':'psychic','精神波':'psychic','辅助力量':'psychic','精神击破':'psychic','精神场地':'psychic','催眠术':'psychic','交换场地':'psychic','精神之剑':'psychic',

    // Bug
    '虫咬':'bug','十字剪':'bug','虫鸣':'bug','吸血':'bug','急速折返':'bug','连斩':'bug','吐丝':'bug','虫之抵抗':'bug','信号光束':'bug','超级角击':'bug','猛扑':'bug','致命针刺':'bug','虫之预感':'bug',

    // Rock
    '落石':'rock','岩崩':'rock','岩石封锁':'rock','岩石爆击':'rock','力量宝石':'rock','双刃头锤':'rock','岩石炮':'rock','隐形岩':'rock','冲岩':'rock','岩石打磨':'rock','盐腌':'rock',

    // Ghost
    '舌舔':'ghost','暗影球':'ghost','暗影爪':'ghost','暗影拳':'ghost','暗影偷盗':'ghost','潜灵奇袭':'ghost','祸不单行':'ghost','怨恨':'ghost','黑夜魔影':'ghost','惊吓':'ghost','怨念':'ghost','暗影之骨':'ghost','灵骚':'ghost',

    // Dragon
    '龙息':'dragon','龙爪':'dragon','龙之波动':'dragon','逆鳞':'dragon','流星群':'dragon','龙之舞':'dragon','龙尾':'dragon','龙之俯冲':'dragon','鳞射':'dragon','广域破坏':'dragon','龙锤':'dragon','核心惩罚者':'dragon','时光咆哮':'dragon','亚空裂斩':'dragon',

    // Dark
    '咬住':'dark','恶意追击':'dark','咬碎':'dark','突袭':'dark','欺诈':'dark','恶之波动':'dark','拍落':'dark','抛下狠话':'dark','狂舞挥打':'dark','地狱突刺':'dark','移花接木':'dark','诈欺':'dark','无理取闹':'dark','暗袭要害':'dark',

    // Steel
    '金属爪':'steel','铁头':'steel','子弹拳':'steel','加农光炮':'steel','铁尾':'steel','流星闪冲':'steel','彗星拳':'steel','陀螺球':'steel','铁壁':'steel','修长之角':'steel','钢翼':'steel','磁铁炸弹':'steel','铁蹄光线':'steel','巨兽斩':'steel',

    // Fairy
    '魔法闪耀':'fairy','月亮之力':'fairy','嬉闹':'fairy','妖精之风':'fairy','吸取之吻':'fairy','薄雾炸裂':'fairy','巨声':'fairy','魅惑之声':'fairy','自然之怒':'fairy','光子喷涌':'fairy','破灭之光':'fairy','花疗':'fairy'
  };

  const TYPE_PROFILES = {
    normal:{wave:'triangle',base:420,noise:'highpass',cut:1500,shape:'impact'},
    fire:{wave:'sawtooth',base:180,noise:'lowpass',cut:1250,shape:'flame'},
    water:{wave:'sine',base:320,noise:'lowpass',cut:900,shape:'splash'},
    electric:{wave:'square',base:880,noise:'highpass',cut:2600,shape:'spark'},
    grass:{wave:'triangle',base:520,noise:'bandpass',cut:1300,shape:'leaf'},
    ice:{wave:'sine',base:1250,noise:'highpass',cut:3200,shape:'crystal'},
    fighting:{wave:'square',base:145,noise:'lowpass',cut:700,shape:'punch'},
    poison:{wave:'sawtooth',base:240,noise:'bandpass',cut:650,shape:'toxic'},
    ground:{wave:'triangle',base:95,noise:'lowpass',cut:420,shape:'earth'},
    flying:{wave:'sine',base:760,noise:'highpass',cut:1800,shape:'wind'},
    psychic:{wave:'sine',base:660,noise:'bandpass',cut:1700,shape:'mind'},
    bug:{wave:'sawtooth',base:390,noise:'bandpass',cut:2100,shape:'buzz'},
    rock:{wave:'square',base:115,noise:'lowpass',cut:500,shape:'stone'},
    ghost:{wave:'sine',base:210,noise:'bandpass',cut:800,shape:'spectral'},
    dragon:{wave:'sawtooth',base:75,noise:'lowpass',cut:1000,shape:'roar'},
    dark:{wave:'sawtooth',base:130,noise:'lowpass',cut:580,shape:'shadow'},
    steel:{wave:'square',base:980,noise:'highpass',cut:3600,shape:'metal'},
    fairy:{wave:'sine',base:1040,noise:'highpass',cut:2400,shape:'glitter'}
  };

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  let ctx=null, master=null, music=null, sfx=null;
  let enabled=true, mode='explore', timer=null, step=0;
  let panel=null, lastMove='', lastAt=0, lastBattle=false;

  const t=()=>ctx.currentTime;

  function init(){
    if(ctx){
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      return;
    }
    ctx=new AC();
    master=ctx.createGain();
    music=ctx.createGain();
    sfx=ctx.createGain();
    master.gain.value=CFG.master;
    music.gain.value=CFG.music;
    sfx.gain.value=CFG.sfx;
    music.connect(master);
    sfx.connect(master);
    master.connect(ctx.destination);
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    startMusic();
  }

  function env(g,at,peak,attack=.01,decay=.12,sustain=.2,release=.2){
    g.gain.cancelScheduledValues(at);
    g.gain.setValueAtTime(.0001,at);
    g.gain.linearRampToValueAtTime(peak,at+attack);
    g.gain.exponentialRampToValueAtTime(Math.max(.0001,peak*sustain),at+attack+decay);
    g.gain.exponentialRampToValueAtTime(.0001,at+attack+decay+release);
  }

  function tone(freq,dur,type='sine',vol=.1,dest=sfx,at=t(),detune=0){
    if(!ctx)return;
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;
    o.frequency.setValueAtTime(Math.max(20,freq),at);
    o.detune.value=detune;
    env(g,at,vol,.008,Math.min(.12,dur*.25),.18,Math.max(.04,dur*.65));
    o.connect(g);
    g.connect(dest);
    o.start(at);
    o.stop(at+dur+.3);
  }

  function sweep(a,b,dur,type='sawtooth',vol=.1,dest=sfx,at=t()){
    if(!ctx)return;
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;
    o.frequency.setValueAtTime(Math.max(20,a),at);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,b),at+dur);
    env(g,at,vol,.01,dur*.25,.12,dur*.55);
    o.connect(g);
    g.connect(dest);
    o.start(at);
    o.stop(at+dur+.25);
  }

  function hiss(dur,vol=.1,filter='highpass',cut=1400,dest=sfx,at=t()){
    if(!ctx)return;
    const n=Math.max(1,Math.floor(ctx.sampleRate*dur));
    const buf=ctx.createBuffer(1,n,ctx.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**1.8;
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    src.buffer=buf;
    f.type=filter;
    f.frequency.value=cut;
    env(g,at,vol,.003,dur*.2,.08,dur*.7);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(at);
  }

  function chord(ns,dur,vol,at){
    ns.forEach((n,i)=>tone(n,dur,'sine',vol/(1+i*.18),music,at,i%2?3:-3));
  }

  const themes={
    explore:{
      bpm:76,
      prog:[
        [261.63,329.63,392,493.88],
        [220,261.63,329.63,392],
        [174.61,220,261.63,349.23],
        [196,246.94,293.66,392]
      ],
      mel:[523.25,659.25,587.33,493.88,440,392,440,523.25,587.33,523.25,440,392,349.23,392,440,493.88]
    },
    battle:{
      bpm:112,
      prog:[
        [196,246.94,293.66,369.99],
        [164.81,207.65,246.94,329.63],
        [220,261.63,329.63,392],
        [185,233.08,277.18,369.99]
      ],
      mel:[587.33,659.25,783.99,659.25,523.25,587.33,698.46,783.99,880,783.99,698.46,587.33,523.25,587.33,659.25,783.99]
    }
  };

  function stopMusic(){
    if(timer)clearInterval(timer);
    timer=null;
  }

  function startMusic(){
    if(!ctx||!enabled)return;
    stopMusic();
    step=0;
    const th=themes[mode],ms=60000/th.bpm/2;

    timer=setInterval(()=>{
      if(!ctx||!enabled||ctx.state!=='running')return;
      const at=t()+.025;
      const i=step%16;
      const bar=Math.floor(step/16)%4;

      if(i===0)chord(th.prog[bar],mode==='battle'?1:1.5,mode==='battle'?.024:.028,at);

      const note=th.mel[i];

      if(i%2===0){
        tone(note,mode==='battle'?.34:.58,'triangle',mode==='battle'?.035:.025,music,at);
      }

      if(mode==='battle'&&i%4===0){
        tone(th.prog[bar][0]/2,.24,'sine',.045,music,at);
        hiss(.055,.012,'lowpass',180,music,at);
      }

      if(mode==='explore'&&i%8===4){
        tone(note*2,.9,'sine',.008,music,at+.04);
      }

      step++;
    },ms);
  }

  function setMode(m){
    if(mode===m)return;
    mode=m;
    if(ctx&&enabled)startMusic();
    refresh();
  }

  function hit(at){
    hiss(.1,.11,'lowpass',650,sfx,at+.18);
    tone(105,.16,'sine',.11,sfx,at+.18);
  }

  function hash(str){
    let h=2166136261;
    for(let i=0;i<str.length;i++){
      h^=str.charCodeAt(i);
      h=Math.imul(h,16777619);
    }
    return h>>>0;
  }

  function move(name,type){
    if(!enabled)return;
    init();

    const at=t()+.018;
    const p=TYPE_PROFILES[type]||TYPE_PROFILES.normal;
    const seed=hash(name);
    const v=(seed%1000)/1000;
    const base=p.base*(.82+v*.42);
    const dur=.18+(seed%5)*.055;

    const count=1+(seed%3);

    for(let i=0;i<count;i++){
      const x=at+i*(.075+(seed%4)*.018);
      sweep(
        base*(1.8+v*.7),
        base*(.48+((seed>>(i+2))%5)*.08),
        dur*.72,
        p.wave,
        .045+(v*.018),
        sfx,
        x
      );
    }

    if(p.shape==='flame'){
      hiss(dur*.9,.055,'lowpass',p.cut,sfx,at);
      sweep(base*.7,base*4,.32,'sawtooth',.045,sfx,at+.04);
    }
    else if(p.shape==='splash'){
      hiss(.22,.075,'lowpass',p.cut,sfx,at+.035);
      tone(base*2.1,.22,'sine',.04,sfx,at+.12);
    }
    else if(p.shape==='spark'){
      for(let i=0;i<3;i++){
        tone(base*(1.4+i*.6),.075,'square',.035,sfx,at+i*.045);
        hiss(.045,.04,'highpass',p.cut,sfx,at+i*.045);
      }
    }
    else if(p.shape==='leaf'){
      for(let i=0;i<3;i++)hiss(.11,.035,'bandpass',p.cut+i*260,sfx,at+i*.065);
      tone(base*2.4,.24,'triangle',.035,sfx,at+.12);
    }
    else if(p.shape==='crystal'){
      for(let i=0;i<4;i++)tone(base*(1.2+i*.31),.32,'sine',.025,sfx,at+i*.055);
    }
    else if(p.shape==='punch'){
      tone(72,.16,'sine',.09,sfx,at+.09);
      hiss(.09,.075,'lowpass',p.cut,sfx,at+.08);
    }
    else if(p.shape==='toxic'){
      sweep(base*1.4,base*.55,.42,'sawtooth',.05,sfx,at);
      hiss(.25,.04,'bandpass',p.cut,sfx,at+.08);
    }
    else if(p.shape==='earth'){
      tone(48,.38,'sine',.11,sfx,at+.1);
      hiss(.2,.065,'lowpass',p.cut,sfx,at+.08);
    }
    else if(p.shape==='wind'){
      hiss(.34,.07,'highpass',p.cut,sfx,at);
      sweep(base*2.2,base*.65,.28,'sine',.04,sfx,at+.03);
    }
    else if(p.shape==='mind'){
      for(let i=0;i<3;i++)tone(base*(1+i*.25),.3,'sine',.035,sfx,at+i*.08);
    }
    else if(p.shape==='buzz'){
      for(let i=0;i<3;i++)tone(base*(1+i*.16),.12,'sawtooth',.03,sfx,at+i*.04);
    }
    else if(p.shape==='stone'){
      tone(58,.28,'square',.07,sfx,at+.12);
      hiss(.13,.06,'lowpass',p.cut,sfx,at+.1);
    }
    else if(p.shape==='spectral'){
      sweep(base*.55,base*2.4,.5,'sine',.05,sfx,at);
      tone(base*.7,.55,'triangle',.035,sfx,at+.1);
    }
    else if(p.shape==='roar'){
      sweep(base*.45,base*3,.5,'sawtooth',.07,sfx,at);
      tone(55,.5,'triangle',.065,sfx,at+.08);
      hiss(.3,.045,'lowpass',p.cut,sfx,at+.14);
    }
    else if(p.shape==='shadow'){
      sweep(base*2,base*.35,.48,'sawtooth',.055,sfx,at);
      tone(42,.3,'sine',.07,sfx,at+.16);
    }
    else if(p.shape==='metal'){
      for(let i=0;i<3;i++)tone(base*(1+i*.37),.16,'square',.04,sfx,at+i*.055);
      hiss(.12,.035,'highpass',p.cut,sfx,at+.12);
    }
    else if(p.shape==='glitter'){
      for(let i=0;i<5;i++)tone(base*(1+i*.22),.24,'sine',.022,sfx,at+i*.045);
    }
    else{
      hiss(.12,.045,p.noise,p.cut,sfx,at+.07);
      tone(base*.38,.2,'sine',.065,sfx,at+.12);
    }

    lastMove=name;
    lastAt=Date.now();
    refresh();
  }

  function eventSound(kind){
    if(!enabled)return;
    init();
    const at=t()+.01;

    if(kind==='victory'){
      [523.25,659.25,783.99,1046.5].forEach((n,i)=>tone(n,.45,'triangle',.065,sfx,at+i*.12));
    }

    if(kind==='capture'){
      [392,523.25,659.25,783.99,1046.5].forEach((n,i)=>tone(n,.4,'sine',.05,sfx,at+i*.16));
    }

    if(kind==='level'){
      [440,554.37,659.25,880].forEach((n,i)=>tone(n,.5,'sine',.06,sfx,at+i*.1));
    }
  }

  function text(){
    return(document.body?.innerText||'').slice(0,16000);
  }

  function detect(){
    const tx=text();

    const b=/战斗中|野生.*出现|对手.*出现|使用了|造成了伤害|受到.*伤害|战斗胜利|战斗失败/.test(tx);

    if(b!==lastBattle){
      lastBattle=b;
      setMode(b?'battle':'explore');
    }

    if(/战斗胜利|你赢了|获得胜利/.test(tx)&&!detect.victory){
      detect.victory=true;
      eventSound('victory');
    }

    if(!/战斗胜利|你赢了|获得胜利/.test(tx)){
      detect.victory=false;
    }
  }

  function findMove(tx){
    const s=(tx||'').replace(/\s+/g,' ').trim();
    let best='';

    for(const name of Object.keys(MOVE_TYPES)){
      if(s.includes(name)&&name.length>best.length)best=name;
    }

    if(best)return {name:best,type:MOVE_TYPES[best]};

    const typeWords={
      '火':'fire','水':'water','电':'electric','雷':'electric',
      '草':'grass','冰':'ice','格斗':'fighting','毒':'poison',
      '地面':'ground','飞行':'flying','超能力':'psychic',
      '虫':'bug','岩石':'rock','幽灵':'ghost','龙':'dragon',
      '恶':'dark','钢':'steel','妖精':'fairy'
    };

    for(const [word,type] of Object.entries(typeWords)){
      if(s.includes(word)&&s.length<35){
        return {name:s.slice(0,24),type};
      }
    }

    return null;
  }

  function click(e){
    const el=e.target?.closest(
      'button,[role="button"],[class*="move"],[class*="skill"],[class*="attack"],[class*="card"],div'
    );

    if(!el)return;

    const tx=(el.innerText||el.textContent||'').trim().slice(0,130);
    const found=findMove(tx);

    if(found&&Date.now()-lastAt>220){
      move(found.name,found.type);
      return;
    }

    if(/捕捉成功|捕获成功/.test(tx))eventSound('capture');
    if(/升级|等级提升/.test(tx))eventSound('level');
  }

  function addUI(){
    if(panel||!document.body)return;

    panel=document.createElement('div');
    panel.id='pca3';

    panel.innerHTML=`
      <button id="pca3-btn">♫ 音乐</button>
      <div id="pca3-box">
        <header>
          <b>PokéCatch Elemental Audio</b>
          <button id="pca3-x">×</button>
        </header>
        <p id="pca3-mode">探索音乐 · Calm Adventure</p>
        <label>总音量 <input id="pca3-master" type="range" min="0" max="100" value="72"></label>
        <label>背景音乐 <input id="pca3-music" type="range" min="0" max="100" value="46"></label>
        <label>技能音效 <input id="pca3-sfx" type="range" min="0" max="100" value="78"></label>
        <small id="pca3-last">18属性独立音色 · 等待招式</small>
      </div>
    `;

    const st=document.createElement('style');

    st.textContent=`
      #pca3{
        position:fixed;
        right:14px;
        bottom:105px;
        z-index:2147483646;
        font-family:system-ui,sans-serif
      }
      #pca3-btn{
        border:0;
        border-radius:28px;
        background:#d94e58;
        color:white;
        font-weight:800;
        font-size:15px;
        padding:13px 18px;
        box-shadow:0 5px 18px #0005
      }
      #pca3-box{
        display:none;
        position:absolute;
        right:0;
        bottom:58px;
        width:min(290px,calc(100vw - 36px));
        padding:16px;
        border:1px solid #ffffff30;
        border-radius:18px;
        background:#171b2b;
        color:#f4f5ff;
        box-shadow:0 12px 35px #0008
      }
      #pca3-box.open{display:block}
      #pca3-box header{
        display:flex;
        justify-content:space-between;
        align-items:center
      }
      #pca3-x{
        background:#30364b;
        color:white;
        border:0;
        border-radius:9px;
        font-size:22px;
        width:32px;
        height:32px
      }
      #pca3-mode{
        font-size:12px;
        color:#9fc9ff;
        margin:12px 0
      }
      #pca3-box label{
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:10px;
        margin:12px 0;
        font-size:13px
      }
      #pca3-box input{
        width:125px;
        accent-color:#e65b68
      }
      #pca3-box small{
        font-size:11px;
        color:#b8c0d8
      }
    `;

    document.head.appendChild(st);
    document.body.appendChild(panel);

    const box=panel.querySelector('#pca3-box');
    const btn=panel.querySelector('#pca3-btn');

    btn.addEventListener('click',()=>{
      if(!enabled){
        enabled=true;
        init();
        if(music)music.gain.setTargetAtTime(CFG.music,t(),.12);
        btn.textContent='♫ 音乐';
      }else{
        enabled=false;
        stopMusic();
        if(music)music.gain.setTargetAtTime(0,t(),.04);
        btn.textContent='♫ 已关闭';
      }
    });

    btn.addEventListener('dblclick',()=>{
      box.classList.toggle('open');
    });

    panel.querySelector('#pca3-x').onclick=()=>{
      box.classList.remove('open');
    };

    for(const [id,key,node] of [
      ['pca3-master','master','master'],
      ['pca3-music','music','music'],
      ['pca3-sfx','sfx','sfx']
    ]){
      panel.querySelector('#'+id).addEventListener('input',e=>{
        CFG[key]=Number(e.target.value)/100;
        const g=node==='master'?master:node==='music'?music:sfx;
        if(g)g.gain.setTargetAtTime(CFG[key],t(),.04);
      });
    }

    refresh();
  }

  function refresh(){
    if(!panel)return;

    panel.querySelector('#pca3-mode').textContent=
      mode==='battle'
        ?'战斗音乐 · Heroic Encounter'
        :'探索音乐 · Calm Adventure';

    panel.querySelector('#pca3-last').textContent=
      lastMove
        ?'刚刚触发：'+lastMove+' · 专属合成音效'
        :'18属性音色库 · 等待招式';
  }

  function boot(){
    addUI();
    document.addEventListener('click',click,true);
    detect();
    setInterval(detect,CFG.scanMs);

    document.addEventListener('touchstart',()=>{
      if(enabled&&!ctx)init();
    },{once:true,passive:true});

    document.addEventListener('keydown',()=>{
      if(enabled&&!ctx)init();
    },{once:true});
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',boot,{once:true});
  }else{
    boot();
  }
})();