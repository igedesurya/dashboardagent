// Kenney Mini Characters (skinned) plus a name label. The campus stays handmade.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { add, mat } from './world.js';
import { makePerson, SCALE } from './kenney.js';

export const STATES = {
  coding:  { label: 'Ngoding',       icon: '💻', color: '#4f8cff', zone: 'desk',    tools: ['edit', 'write', 'patch'] },
  thinking: { label: 'Berpikir',     icon: '💭', color: '#14b8c4', zone: 'desk',    tools: ['—'] },
  running: { label: 'Menjalankan',   icon: '⚙️', color: '#9b6bff', zone: 'server',  tools: ['bash'] },
  reading: { label: 'Membaca',       icon: '📖', color: '#1fa774', zone: 'library', tools: ['read', 'grep', 'glob', 'webfetch'] },
  waiting: { label: 'Menunggu kamu', icon: '✋', color: '#f2a20c', zone: 'meeting', tools: ['permission'] },
  idle:    { label: 'Santai',        icon: '☕', color: '#8a8f98', zone: 'garden',  zones: ['garden', 'resort', 'sports'], tools: ['—'] },
  error:   { label: 'Error',         icon: '🚑', color: '#e5484d', zone: 'clinic',  tools: ['bash'] },
};
const ACTION_ICON = { type: '💻', server: '⚙️', read: '📖', wait: '✋', coffee: '☕', fish: '🎣', nap: '💤', sick: '🤒', cafe: '☕', swim: '🏊', float: '🛟', sun: '😎', soccer: '⚽', jog: '🏃', hoops: '🏀', yoga: '🧘' };
const MOVING = new Set(['swim', 'float', 'soccer', 'jog']);
const WATER_Y = 0.26;

export const AGENTS = [
  { id: 'kiko', name: 'Kiko', source: 'opencode', model: 'claude-sonnet-5-5', project: 'web-shop',      color: '#ff8a5b', hair: '#5a3825', pants: '#3b4a6b', acc: 'cap',        accColor: '#2b59c3' },
  { id: 'bima', name: 'Bima', source: 'opencode', model: 'claude-opus-5-5',   project: 'api-server',    color: '#4c9f70', hair: '#1f1f28', pants: '#4a4e69', acc: 'glasses',    accColor: '#222' },
  { id: 'luna', name: 'Luna', source: 'grok',     model: 'grok-4',            project: 'telegram-bot',  color: '#8e7dff', hair: '#2b2d42', pants: '#5c4d7d', acc: 'bow',        accColor: '#ff5fa2' },
  { id: 'pipo', name: 'Pipo', source: 'grok',     model: 'grok-4-fast',       project: 'scraper',       color: '#f2c14e', hair: '#e07a5f', pants: '#355070', acc: 'antenna',    accColor: '#ff4d6d' },
  { id: 'sari', name: 'Sari', source: 'opencode', model: 'claude-haiku-5-5',  project: 'mobile-app',    color: '#ef6f9a', hair: '#6d4c41', pants: '#3d405b', acc: 'headphones', accColor: '#3a86ff' },
  { id: 'dodo', name: 'Dodo', source: 'grok',     model: 'grok-code',         project: 'data-pipeline', color: '#5bc0eb', hair: '#3e2723', pants: '#2d3142', acc: 'beanie',     accColor: '#ff9f1c' },
];

// Tampilan karakter yang konsisten untuk agent asli, diturunkan dari id-nya
const LOOK = {
  color: ['#ff8a5b', '#4c9f70', '#8e7dff', '#f2c14e', '#ef6f9a', '#5bc0eb', '#e56b6f', '#57cc99', '#f4978e', '#9d8df1', '#ffb703', '#48bfe3'],
  hair: ['#5a3825', '#1f1f28', '#2b2d42', '#e07a5f', '#6d4c41', '#3e2723', '#b08968', '#f2e9e4'],
  pants: ['#3b4a6b', '#4a4e69', '#5c4d7d', '#355070', '#3d405b', '#2d3142'],
  acc: ['cap', 'glasses', 'bow', 'antenna', 'headphones', 'beanie'],
  accColor: ['#2b59c3', '#222222', '#ff5fa2', '#ff4d6d', '#3a86ff', '#ff9f1c', '#2a9d8f'],
};
export function lookFor(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h >>>= 0;
  const out = {};
  for (const [k, arr] of Object.entries(LOOK)) {
    out[k] = arr[h % arr.length];
    h = Math.floor(h / arr.length) + 7;
  }
  return out;
}
export const SOURCES = {
  claude: { label: 'Claude', short: 'C' },
  cursor: { label: 'Cursor', short: 'Cu' },
  opencode: { label: 'opencode', short: 'oc' },
  gemini: { label: 'Gemini', short: 'Ge' },
  grok: { label: 'Grok bot', short: 'G' },
};

// Sit clip puts the hip joint near 0.026 in model space, but the body mesh hangs below that joint.
// seatY is the cushion top. SIT_CLEAR keeps the sitting mesh on the cushion instead of inside it.
const SIT_HIP = 0.026 * SCALE;
const SIT_CLEAR = 0.22;

function makeCharacter(def) {
  const root = new THREE.Group();
  root.userData.agentId = def.id;
  const pose = new THREE.Group();
  root.add(pose);
  const { person, mixer, actions, armL, armR, torso, height } = makePerson(def.id);
  pose.add(person);

  const book = new THREE.Group();
  book.position.set(0, 1.05, 0.42);
  book.rotation.x = -0.7;
  add(book, new THREE.BoxGeometry(0.42, 0.04, 0.3), mat('#c0392b'));
  add(book, new THREE.BoxGeometry(0.36, 0.05, 0.26), mat('#fffaf0'), 0, 0.03, 0);
  pose.add(book);

  const cup = new THREE.Group();
  cup.position.set(0.28, 0.95, 0.22);
  add(cup, new THREE.CylinderGeometry(0.07, 0.055, 0.16, 8), mat('#ffffff'));
  add(cup, new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), mat('#6f4518'), 0, 0.08, 0);
  pose.add(cup);

  const rod = new THREE.Group();
  rod.position.set(0.2, 0.85, 0.15);
  rod.rotation.x = 1.15;
  add(rod, new THREE.CylinderGeometry(0.02, 0.03, 1.8, 5), mat('#6b4226'), 0, 0.9, 0);
  const rodTip = new THREE.Object3D();
  rodTip.position.set(0, 1.8, 0);
  rod.add(rodTip);
  pose.add(rod);

  const ring = new THREE.Group();
  ring.position.set(0, 0.72, 0);
  ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const seg = add(ring, new THREE.TorusGeometry(0.42, 0.12, 6, 4, Math.PI / 4), mat(i % 2 ? '#ffffff' : '#ff4d6d'));
    seg.rotation.z = (i * Math.PI) / 4;
  }
  pose.add(ring);

  const shades = new THREE.Group();
  shades.position.set(0, height * 0.82, 0.16);
  for (const x of [-0.1, 0.1]) add(shades, new THREE.BoxGeometry(0.16, 0.08, 0.03), mat('#111'), x, 0, 0);
  add(shades, new THREE.BoxGeometry(0.1, 0.02, 0.02), mat('#111'), 0, 0.02, 0);
  pose.add(shades);

  const bball = new THREE.Group();
  bball.position.set(0.28, 0.7, 0.2);
  add(bball, new THREE.IcosahedronGeometry(0.18, 1), mat('#f77f00'));
  pose.add(bball);

  return { root, pose, mixer, actions, armL, armR, torso, height, props: { book, cup, rod, ring, shades, bball }, rodTip };
}

const lerpAngle = (a, b, t) => {
  const d = ((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  return a + d * t;
};
const _bone = new THREE.Vector3();
const _aim = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

// Props live on the unscaled pose. Bones live inside the scaled person, so copy a bone-local point into pose space.
function boneToPose(pose, bone, x, y, z, out) {
  _bone.set(x, y, z);
  bone.localToWorld(_bone);
  out.copy(_bone);
  pose.worldToLocal(out);
  return out;
}

export class Agent {
  constructor(def, scene) {
    this.def = def;
    this.c = makeCharacter(def);
    scene.add(this.c.root);
    this.ph = Math.random() * 10;
    this.path = [];
    this.spot = null;
    this.state = 'idle';
    this.task = '';
    this.tool = '—';
    this.tokens = Math.floor(20000 + Math.random() * 180000);
    this.since = Date.now() - Math.floor(Math.random() * 3.5 * 3600 * 1000);
    this.freshUntil = 0;

    // Label nama + gelembung
    const el = document.createElement('div');
    el.className = 'char-label';
    el.style.setProperty('--c', def.color);
    el.innerHTML = `<div class="inner"><div class="bubble"><span class="ic"></span><span class="tx"></span></div>
      <div class="tag"><i class="dot"></i><span class="nm"></span><span class="src"></span></div></div>`;
    const src = SOURCES[def.source] ? def.source : 'other';
    el.querySelector('.nm').textContent = def.name;
    el.querySelector('.src').textContent = SOURCES[src]?.short || 'bot';
    el.querySelector('.src').classList.add(src);
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onClick?.(this);
    });
    this.el = el;
    this.inner = el.firstElementChild;
    // Screen-space lift that keeps this label off its neighbours (set by main.js).
    this.off = { x: 0, y: 0 };
    this.offTarget = { x: 0, y: 0 };
    this.label = new CSS2DObject(el);
    this.label.position.set(0, this.c.height + 0.28, 0);
    this.c.root.add(this.label);

    // Tali pancing
    this.line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })
    );
    this.bobber = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), mat('#ff3b30'));
    this.line.visible = this.bobber.visible = false;
    scene.add(this.line, this.bobber);
    this._v = new THREE.Vector3();
  }

  _icon() {
    const st = STATES[this.state];
    const home = (st.zones || [st.zone]).includes(this.spot.zone) && this.state !== 'thinking';
    return (home && ACTION_ICON[this.spot.action]) || st.icon;
  }
  setTask(task, tool) {
    this.task = task;
    if (tool) this.tool = tool;
    this.freshUntil = performance.now() + 5000;
    this.el.querySelector('.tx').textContent = task.length > 30 ? task.slice(0, 29) + '…' : task;
  }
  dispose(scene) {
    if (this.spot) this.spot.active = false;
    this.c.root.remove(this.label);
    this.el.remove();
    scene.remove(this.c.root, this.line, this.bobber);
  }
  setState(state, task, spot, path, teleport, tool) {
    if (this.spot && this.spot !== spot) this.spot.active = false;
    this.arr = null;
    this.state = state;
    this.task = task;
    this.tool = tool || STATES[state].tools[Math.floor(Math.random() * STATES[state].tools.length)];
    this.spot = spot;
    this.freshUntil = performance.now() + 5000;
    if (teleport) {
      this.path = [];
      this.c.root.position.set(spot.x, 0, spot.z);
      this.c.root.rotation.y = spot.rot;
      spot.active = true;
    } else {
      this.path = path.map((p) => ({ x: p.x, z: p.z }));
    }
    const icon = STATES[state].icon;
    this.el.querySelector('.ic').textContent = this.path.length ? '🚶' : this._icon() || icon;
    this.el.querySelector('.tx').textContent = task.length > 30 ? task.slice(0, 29) + '…' : task;
    this.el.querySelector('.dot').style.background = STATES[state].color;
    this.el.classList.toggle('alert', state === 'waiting' || state === 'error');
  }

  // Screen-space offset that keeps this label clear of its neighbours (chosen by main.js).
  setLabelOffset(dx, dy) {
    this.offTarget.x = dx;
    this.offTarget.y = dy;
  }
  _applyOffset(dt) {
    const o = this.off;
    const g = this.offTarget;
    if (Math.abs(g.x - o.x) < 0.3 && Math.abs(g.y - o.y) < 0.3) {
      if (o.x === g.x && o.y === g.y) return;
      o.x = g.x;
      o.y = g.y;
    } else {
      const k = Math.min(1, dt * 10);
      o.x += (g.x - o.x) * k;
      o.y += (g.y - o.y) * k;
    }
    const st = this.el.style;
    st.setProperty('--dx', `${o.x.toFixed(1)}px`);
    st.setProperty('--dy', `${o.y.toFixed(1)}px`);
    // Leader line from the label back to the character.
    st.setProperty('--ll', `${Math.hypot(o.x, o.y).toFixed(1)}px`);
    st.setProperty('--la', `${Math.atan2(o.x, o.y).toFixed(3)}rad`);
    this.el.classList.toggle('lifted', Math.hypot(o.x, o.y) > 6);
  }

  setSelected(v) { this.el.classList.toggle('selected', v); }
  setHover(v) { this.el.classList.toggle('hover', v); }
  get walking() { return this.path.length > 0; }

  _clip(name) {
    const next = this.c.actions[name] || this.c.actions.idle;
    if (!next || this._clipName === name) return;
    next.reset().fadeIn(0.18).play();
    if (this._action && this._action !== next) this._action.fadeOut(0.18);
    this._action = next;
    this._clipName = name;
  }

  update(t, dt) {
    const { root, pose, mixer, armL, armR, torso, props, rodTip } = this.c;
    const tt = t + this.ph;
    for (const p of Object.values(props)) p.visible = false;
    this.line.visible = this.bobber.visible = false;
    this.el.classList.toggle('fresh', performance.now() < this.freshUntil);
    this._applyOffset(dt);
    pose.position.set(0, 0, 0);
    pose.rotation.set(0, 0, 0);

    let clip = 'idle';
    if (this.path.length) {
      const tgt = this.path[0];
      const p = root.position;
      const dx = tgt.x - p.x;
      const dz = tgt.z - p.z;
      const dist = Math.hypot(dx, dz);
      const step = 4.2 * dt;
      if (dist > 0.01) root.rotation.y = lerpAngle(root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 12));
      if (dist <= step) {
        p.x = tgt.x;
        p.z = tgt.z;
        this.path.shift();
        if (!this.path.length) {
          this.spot.active = true;
          this.el.querySelector('.ic').textContent = this._icon();
        }
      } else {
        p.x += (dx / dist) * step;
        p.z += (dz / dist) * step;
      }
      clip = 'walk';
      this._clip(clip);
      mixer.update(dt);
      return;
    }

    const spot = this.spot;
    if (!spot) {
      this._clip('idle');
      mixer.update(dt);
      return;
    }
    this.arr ??= tt;
    const lap = tt - this.arr + (spot.lap0 || 0);
    if (!MOVING.has(spot.action)) root.rotation.y = lerpAngle(root.rotation.y, spot.rot, Math.min(1, dt * 8));
    if (spot.sit) pose.position.y = (spot.seatY ?? 0.5) - SIT_HIP + SIT_CLEAR;
    if (spot.lie) {
      pose.rotation.x = -Math.PI / 2;
      pose.position.y = spot.lieY || 0.55;
    }

    switch (spot.action) {
      case 'type':
        clip = 'sit';
        break;
      case 'server':
        clip = 'interact-right';
        break;
      case 'read':
        clip = 'sit';
        props.book.visible = true;
        break;
      case 'wait':
        clip = 'sit';
        break;
      case 'soccer':
      case 'jog': {
        const a = (tt - this.arr) * spot.speed;
        root.position.x = spot.cx + Math.cos(a) * spot.rx;
        root.position.z = spot.cz + Math.sin(a) * spot.rz;
        const sgn = Math.sign(spot.speed);
        root.rotation.y = lerpAngle(root.rotation.y, Math.atan2(-Math.sin(a) * spot.rx * sgn, Math.cos(a) * spot.rz * sgn), Math.min(1, dt * 8));
        clip = 'sprint';
        break;
      }
      case 'hoops': {
        props.bball.visible = true;
        const ph = (lap * 0.45) % 1;
        clip = ph < 0.3 ? 'jump' : 'idle';
        if (ph < 0.3) pose.position.y = Math.sin((ph / 0.3) * Math.PI) * 0.35;
        break;
      }
      case 'yoga':
        clip = 'crouch';
        break;
      case 'swim': {
        const u = Math.sin(tt * 0.35);
        root.position.x = spot.x + u * (spot.lane || 2.4);
        root.position.z = spot.z;
        const dir = Math.cos(tt * 0.35) >= 0 ? Math.PI / 2 : -Math.PI / 2;
        root.rotation.y = lerpAngle(root.rotation.y, dir, Math.min(1, dt * 4));
        pose.rotation.x = Math.PI / 2;
        pose.position.y = WATER_Y + Math.sin(tt * 6) * 0.03;
        clip = 'walk';
        break;
      }
      case 'float':
        props.ring.visible = true;
        root.rotation.y = spot.rot + Math.sin(tt * 0.3) * 0.35;
        // Sit clip drops the hip. This height puts that hip on the water, not the head.
        pose.position.y = 0.16 + Math.sin(tt * 1.6) * 0.03;
        clip = 'sit';
        break;
      case 'sun':
        props.shades.visible = true;
        clip = 'idle';
        break;
      case 'cafe':
      case 'coffee':
        props.cup.visible = true;
        clip = spot.sit ? 'sit' : 'holding-right';
        break;
      case 'fish':
        props.rod.visible = true;
        clip = 'sit';
        break;
      case 'nap':
      case 'sick':
        clip = 'idle';
        if (spot.action === 'sick') pose.position.x = Math.sin(tt * 38) * 0.02;
        break;
      default:
        break;
    }

    this._clip(clip);
    mixer.update(dt);
    if (spot.action === 'float' && torso) {
      // Hip bone, so the ring circles the waist while the head stays above it.
      boneToPose(pose, torso, 0, 0.01, 0.04, props.ring.position);
      props.ring.rotation.set(Math.PI / 2, 0, 0);
    }
    if (spot.action === 'fish' && armR && spot.lure) {
      boneToPose(pose, armR, 0, -0.2, 0.06, props.rod.position);
      root.updateMatrixWorld(true);
      _aim.set(spot.lure.x, 0.55, spot.lure.z);
      pose.worldToLocal(_aim);
      _aim.sub(props.rod.position);
      if (_aim.lengthSq() > 1e-4) props.rod.quaternion.setFromUnitVectors(_up, _aim.normalize());
      rodTip.getWorldPosition(this._v);
      const tug = Math.pow(Math.max(0, Math.sin(tt * 0.7)), 20);
      const by = 0.1 + Math.sin(tt * 3) * 0.02 - tug * 0.08;
      this.bobber.position.set(spot.lure.x, by, spot.lure.z);
      const pos = this.line.geometry.attributes.position;
      pos.setXYZ(0, this._v.x, this._v.y, this._v.z);
      pos.setXYZ(1, spot.lure.x, by, spot.lure.z);
      pos.needsUpdate = true;
      this.line.visible = this.bobber.visible = true;
    }
    if (clip === 'sit' && spot.action === 'type' && armL && armR) {
      const w = Math.sin(tt * 18) * 0.28;
      armL.rotateX(w);
      armR.rotateX(-w);
    }
  }
}
