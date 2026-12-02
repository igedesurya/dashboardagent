// Kenney Mini Characters (CC0). People only; the campus stays handmade.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
// Native height is 0.671. This scale lands near the handmade chibi height.
export const SCALE = 2.56;
const NATIVE_H = 0.671;

const CHARS = [
  'character-male-a', 'character-male-b', 'character-male-c',
  'character-male-d', 'character-male-e', 'character-male-f',
  'character-female-a', 'character-female-b', 'character-female-c',
  'character-female-d', 'character-female-e', 'character-female-f',
];
const PRESET = { kiko: 0, bima: 1, luna: 6, pipo: 2, sari: 7, dodo: 3 };

function prep(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
  });
  return root;
}

const chars = [];
await Promise.all(CHARS.map(async (name, i) => {
  const g = await loader.loadAsync(`/assets/kenney/characters/${name}.glb`);
  prep(g.scene);
  chars[i] = g;
}));

function hash(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

function characterGLTF(id) {
  const i = PRESET[id] != null ? PRESET[id] : hash(id) % chars.length;
  return chars[i];
}

export function makePerson(id) {
  const gltf = characterGLTF(id);
  const person = cloneSkinned(gltf.scene);
  person.scale.setScalar(SCALE);
  person.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
  });
  const mixer = new THREE.AnimationMixer(person);
  const actions = {};
  for (const clip of gltf.animations) {
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    actions[clip.name] = action;
  }
  let armL = null;
  let armR = null;
  let torso = null;
  person.traverse((o) => {
    if (o.name === 'arm-left') armL = o;
    else if (o.name === 'arm-right') armR = o;
    else if (o.name === 'torso') torso = o;
  });
  return { person, mixer, actions, armL, armR, torso, height: NATIVE_H * SCALE };
}
