// UI: goal line, prompts, dialogue and menus.
'use strict';
const show = (id, html) => { const e = $(id); e.hidden = !html; if (e._h !== html) e.innerHTML = e._h = html; };
const UI = {
  lines: [], done: null,
  goal(t) { show('#goal', t); }, info(t) { show('#info', t); },
  prompt(t, key = 'E') { show('#prompt', t && `<b>${I.touch ? $('[data-hit=use]').textContent : I.pad ? 'X' : key}</b>${t}`); },
  // say([['Name', 'Line'], ...], then)
  say(lines, done) { this.lines = lines.slice(); this.done = done; G.mode = 'talk'; this.prompt(''); this.line(); },
  line() { const [who, text] = this.lines[0]; show('#talk', `${who ? `<b>${who}</b>` : ''}${text}<br><small>${I.touch ? 'Tap' : 'E or click'} to go on</small>`); S.blip(); if (who === 'You') S.ribbit(); else S.voice(text); },
  next() { this.lines.shift(); if (this.lines.length) return this.line(); const f = this.done; this.hush(); f?.(); },
  hush() { S.hushVoice?.(); this.lines = []; this.done = null; show('#talk', ''); if (G.mode === 'talk') G.mode = 'play'; },
  menu(html) { $('#menu').hidden = false; $('#menu').innerHTML = html; $('#pads').hidden = true; if (!G.manual) $('#menu button')?.focus(); },
  close() { $('#menu').hidden = true; $('#pads').hidden = false; view.focus(); },
  sliders: () => ['sfx:Effects', 'music:Music', 'voice:Voice'].concat(G.lockMouse ? 'look:Look' : []).map(s => { const [k, n] = s.split(':'); return `<label><span>${n}</span><input type="range" min="${k === 'look' ? .3 : 0}" max="${k === 'look' ? 2 : 1}" step=".05" value="${G.set[k]}" data-set="${k}"></label>`; }).join(''),
  keys: () => I.touch || matchMedia('(pointer:coarse)').matches ? '<p>Left side moves, right side looks. Gear spends cobalt on upgrades.</p>' : '<div class="keys"><b>Mouse, WASD</b><span>Look, swim</span><b>Shift</b><span>Dive and hide</span><b>Space</b><span>Jump, or leap from underwater</span><b>Left click or E</b><span>Tongue</span><b>Right click or F</b><span>Fire the rocket</span><b>R</b><span>Ride the rocket</span><b>U</b><span>Spend cobalt on upgrades</span></div>',
  title() { G.mode = 'title'; if (G.W) G.W.b = null; S.hushVoice?.(); const s = G.load(); this.goal(''); this.info(''); this.menu(`<h1>${document.title}</h1><p>${G.blurb || ''}</p>${this.keys()}${s?.room && G.rooms[s.room] && (s.cp || s.room !== Object.keys(G.rooms)[0]) ? '<button data-do="continue">Continue</button><button class="quiet" data-do="new">New game</button>' : '<button data-do="new">Play</button>'}`); },
  pause() { G.mode = 'pause'; I.k = {}; document.exitPointerLock?.(); this.menu(`<h1>Paused</h1>${this.keys()}${this.sliders()}<button data-do="resume">Back to it</button><button class="quiet" data-do="restart">Restart the level</button><button class="quiet" data-do="title">Quit to title</button>`); },
  resume() { G.mode = 'play'; this.close(); },
  end(title, text) { G.mode = 'end'; G.save.room = ''; G.keep(); document.exitPointerLock?.(); this.menu(`<h1>${title}</h1><p>${text}</p><button data-do="new">Play again</button><button class="quiet" data-do="title">Title</button>`); },
};
$('#talk').addEventListener('click', () => { if (G.mode === 'talk') I.hit.use = true; });
$('#menu').addEventListener('input', e => { const k = e.target.dataset.set; if (k) { G.set[k] = +e.target.value; G.keepSettings(); } });
$('#menu').addEventListener('click', e => { const d = e.target.dataset.do; if (!d) return; S.init(); ({ new: () => { G.save = { ...fresh(), best: G.save.best }; G.begin(); }, continue: () => { G.save = G.load(); G.begin(G.save.room); }, resume: () => UI.resume(), restart: () => { G.save.cp = null; G.save.up = { ...G.save.start?.up }; G.save.bag = G.save.start?.bag || 0; UI.resume(); G.time = 0; G.go(G.room); }, next: () => G.begin(G.save.room), title: () => UI.title() })[d](); });
