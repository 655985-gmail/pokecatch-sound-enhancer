
// ==UserScript==
// @name         PokeCatch Sound Enhancer
// @namespace    https://pokecatch-online.app/
// @version      2.0.0
// @description  Original 8-bit music and sound effects for PokeCatch
// @match        https://pokecatch-online.app/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  if (window.__pokeCatchSoundLoaded) return;
  window.__pokeCatchSoundLoaded = true;

  const tracks = [
    {
      name: '冒险启程',
      notes: [72,76,79,84,79,76,72,76,79,83,84,83,79,76]
    },
    {
      name: '森林探险',
      notes: [67,71,74,79,74,71,67,71,74,78,79,78,74,71]
    },
    {
      name: '冠军之路',
      notes: [76,79,83,88,86,83,79,76,79,83,86,91,88,83]
    }
  ];

  let ctx = null;
  let playing = false;
  let trackIndex = 0;
  let position = 0;
  let timer = null;
  let musicVolume = 0.18;
  let sfxVolume = 0.25;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    return ctx;
  }

  function tone(freq, duration, volume, type = 'square') {
    const ac = audio();
    if (!ac) return;

    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(Math.max(0.0001, volume), ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001, ac.currentTime + duration
    );

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function playStep() {
    if (!playing) return;

    const list = tracks[trackIndex].notes;
    const note = list[position % list.length];

    tone(midi(note), 0.19, musicVolume);
    if (position % 2 === 0) {
      tone(midi(note - 12), 0.15, musicVolume * 0.35, 'triangle');
    }

    position++;
    timer = setTimeout(playStep, 220);
  }

  async function startMusic() {
    const ac = audio();
    if (!ac) return;

    await ac.resume();
    if (playing) return;

    playing = true;
    position = 0;
    updateButtons();
    playStep();
  }

  function stopMusic() {
    playing = false;
    clearTimeout(timer);
    updateButtons();
  }

  function updateButtons() {
    const btn = document.getElementById('pc-play');
    if (btn) btn.textContent = playing ? '暂停音乐' : '播放音乐';
  }

  function clickSound() {
    const ac = audio();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();

    tone(880, 0.055, sfxVolume);
  }

  function createPanel() {
    if (document.getElementById('pc-sound-panel')) return;

    const style = document.createElement('style');
    style.textContent = `
      #pc-sound-panel {
        position:fixed; right:12px; bottom:85px; z-index:2147483647;
        width:220px; padding:14px; border-radius:16px;
        background:#172236; color:white;
        font:14px -apple-system,BlinkMacSystemFont,sans-serif;
        box-shadow:0 5px 25px #0008;
      }
      #pc-sound-panel button, #pc-sound-panel select {
        width:100%; padding:10px; margin:5px 0;
        border:0; border-radius:9px; font-size:14px;
      }
      #pc-sound-panel button {
        background:#e84a55; color:white; font-weight:600;
      }
      #pc-sound-panel select {
        background:#293951; color:white;
      }
      #pc-sound-panel input { width:100%; }
      #pc-sound-panel label { display:block; margin-top:9px; }
      #pc-sound-toggle {
        position:fixed; right:12px; bottom:18px; z-index:2147483647;
        border:0; border-radius:30px; padding:12px 17px;
        background:#e84a55; color:white; font-weight:bold;
        box-shadow:0 3px 12px #0006;
      }
    `;
    document.head.appendChild(style);

    const toggle = document.createElement('button');
    toggle.id = 'pc-sound-toggle';
    toggle.textContent = '♫ 音乐';
    document.body.appendChild(toggle);

    const panel = document.createElement('div');
    panel.id = 'pc-sound-panel';
    panel.style.display = 'none';
    panel.innerHTML = `
      <div style="font-size:17px;font-weight:bold;margin-bottom:8px">
        ♪ PokeCatch 音乐中心
      </div>
      <select id="pc-track">
        <option value="0">冒险启程</option>
        <option value="1">森林探险</option>
        <option value="2">冠军之路</option>
      </select>
      <button id="pc-play">播放音乐</button>
      <button id="pc-next" style="background:#344b69">
        下一首
      </button>
      <label>背景音乐音量
        <input id="pc-music-volume" type="range"
          min="0" max="0.5" step="0.01" value="0.18">
      </label>
      <label>点击音效音量
        <input id="pc-sfx-volume" type="range"
          min="0" max="0.5" step="0.01" value="0.25">
      </label>
      <button id="pc-close" style="background:#344b69">
        收起面板
      </button>
      <div style="font-size:11px;color:#b8c5d8;margin-top:7px">
        原创 8-bit 音乐 · iPhone Safari
      </div>
    `;
    document.body.appendChild(panel);

    toggle.onclick = () => {
      panel.style.display =
        panel.style.display === 'none' ? 'block' : 'none';
    };

    panel.querySelector('#pc-play').onclick = async () => {
      if (playing) stopMusic();
      else await startMusic();
    };

    panel.querySelector('#pc-next').onclick = async () => {
      trackIndex = (trackIndex + 1) % tracks.length;
      panel.querySelector('#pc-track').value = String(trackIndex);
      if (playing) {
        stopMusic();
        await startMusic();
      }
    };

    panel.querySelector('#pc-track').onchange = async e => {
      trackIndex = Number(e.target.value);
      if (playing) {
        stopMusic();
        await startMusic();
      }
    };

    panel.querySelector('#pc-music-volume').oninput = e => {
      musicVolume = Number(e.target.value);
    };

    panel.querySelector('#pc-sfx-volume').oninput = e => {
      sfxVolume = Number(e.target.value);
    };

    panel.querySelector('#pc-close').onclick = () => {
      panel.style.display = 'none';
    };

    document.addEventListener('click', e => {
      if (e.target.closest('#pc-sound-panel') ||
          e.target.closest('#pc-sound-toggle')) return;

      if (e.target.closest('button,[role="button"]')) {
        clickSound();
      }
    }, true);
  }

  function init() {
    createPanel();
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
