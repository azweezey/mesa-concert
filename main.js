// Mesa Nights · concert venue v1 — single-user WebXR concert hall (three.js, no build step)
// Swap the show by changing SHOW_VIDEO (and optionally SHOW_POSTER) below.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- config ----------
const SHOW_VIDEO = 'media/stage.mp4';    // <- swap the concert video here (H.264 MP4 with audio)
const SHOW_POSTER = 'media/stage-poster.jpg'; // optional still shown on the screen before playback ('' = none)

const NIGHT = 0x050814, CREAM = 0xf5f0e8, GOLD = 0xf5c56b;

// floor area the crowd can teleport around (meters)
const AREA = { minX: -8, maxX: 8, minZ: -7.6, maxZ: 10 };
const START_Z = 3; // mid-floor, facing the stage (-Z)

// ---------- DOM ----------
const overlay = document.getElementById('overlay');
const enterBtn = document.getElementById('enter');
const playBtn = document.getElementById('play');
const statusEl = document.getElementById('status');
const setStatus = (t) => { statusEl.textContent = t; };

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(NIGHT, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(NIGHT);
scene.fog = new THREE.Fog(NIGHT, 22, 48);

// rig holds the camera so we can teleport / snap-turn the player without moving the headset pose
const rig = new THREE.Group();
rig.position.set(0, 0, START_Z);
scene.add(rig);
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.05, 80);
camera.position.set(0, 1.6, 0);
rig.add(camera);
camera.lookAt(0, 3, -12);

const listener = new THREE.AudioListener();
camera.add(listener);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// only two realtime lights, no shadows
scene.add(new THREE.HemisphereLight(0x8f9bc4, 0x1a140c, 1.1));
const sun = new THREE.DirectionalLight(0xfff1d6, 1.0);
sun.position.set(4, 10, 6);
scene.add(sun);

// ---------- helpers ----------
const lambert = (color) => new THREE.MeshLambertMaterial({ color });
const flat = (color) => new THREE.MeshBasicMaterial({ color });

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

// merge a list of geometries into one mesh (keeps draw calls low)
function merged(geos, material) {
  const g = mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x)), false);
  geos.forEach((x) => x.dispose());
  return new THREE.Mesh(g, material);
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// ---------- venue shell ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 44).rotateX(-Math.PI / 2).translate(0, 0, -4), lambert(0x0a0e1c));
scene.add(floor);

// faint gold lane lines on the floor so the space reads in grayscale
{
  const lines = [];
  for (const x of [-8, 8]) lines.push(box(0.06, 0.01, 18, x, 0.006, 1));
  lines.push(box(16, 0.01, 0.06, 0, 0.006, 10));
  scene.add(merged(lines, flat(0x6e5a33)));
}

{
  const walls = [];
  walls.push(box(40, 14, 0.4, 0, 7, -17));     // back wall
  walls.push(box(0.4, 14, 44, -14, 7, -4));    // left
  walls.push(box(0.4, 14, 44, 14, 7, -4));     // right
  walls.push(box(40, 14, 0.4, 0, 7, 13));      // front wall behind the crowd
  scene.add(merged(walls, lambert(0x0b1022)));
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(40, 44).rotateX(Math.PI / 2).translate(0, 13.5, -4), lambert(0x070a16));
  scene.add(ceiling);
}

// ---------- stage ----------
const STAGE_TOP = 1.0;
{
  const stage = [];
  stage.push(box(16, STAGE_TOP, 8, 0, STAGE_TOP / 2, -12));        // deck
  stage.push(box(16.2, 0.08, 0.12, 0, STAGE_TOP - 0.02, -8.02));   // front lip
  scene.add(merged(stage, lambert(0x151a2c)));
  const lip = new THREE.Mesh(box(16.2, 0.05, 0.05, 0, STAGE_TOP + 0.01, -7.98), flat(GOLD));
  scene.add(lip);

  // back wall of the stage
  scene.add(new THREE.Mesh(box(18, 10, 0.3, 0, 5, -16.2), lambert(0x090d1a)));
}

// ---------- big screen (curved) ----------
const SCREEN_W = 8, SCREEN_H = 4.5, CURVE_R = 18;
const screenCenterY = STAGE_TOP + 0.6 + SCREEN_H / 2;
const screenZ = -14.2;

const video = document.createElement('video');
video.src = SHOW_VIDEO;
video.loop = true;
video.playsInline = true;
video.setAttribute('playsinline', '');
video.setAttribute('webkit-playsinline', '');
video.preload = 'auto';
video.crossOrigin = 'anonymous';
if (SHOW_POSTER) video.poster = SHOW_POSTER;

const videoTex = new THREE.VideoTexture(video);
videoTex.colorSpace = THREE.SRGBColorSpace;

// curved cylinder segment facing the crowd (+Z)
const arc = SCREEN_W / CURVE_R;
const screenGeo = new THREE.CylinderGeometry(CURVE_R, CURVE_R, SCREEN_H, 32, 1, true, -arc / 2, arc);
screenGeo.computeVertexNormals();
const screen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ map: videoTex }));
// poster still on the screen until the video actually starts rendering frames
if (SHOW_POSTER) {
  new THREE.TextureLoader().load(SHOW_POSTER, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    if (video.paused && video.currentTime === 0) {
      screen.material.map = t;
      screen.material.needsUpdate = true;
    }
  });
}
function showVideoOnScreen() {
  if (screen.material.map !== videoTex) {
    screen.material.map = videoTex;
    screen.material.needsUpdate = true;
  }
}
video.addEventListener('playing', showVideoOnScreen);
video.addEventListener('play', showVideoOnScreen);
screen.position.set(0, screenCenterY, screenZ - CURVE_R);
scene.add(screen);

// gold frame around the screen (flat bars are fine at this gentle curve)
{
  const f = [];
  const fw = SCREEN_W + 0.3;
  f.push(box(fw, 0.15, 0.15, 0, screenCenterY + SCREEN_H / 2 + 0.08, screenZ + 0.25));
  f.push(box(fw, 0.15, 0.15, 0, screenCenterY - SCREEN_H / 2 - 0.08, screenZ + 0.25));
  f.push(box(0.15, SCREEN_H + 0.3, 0.15, -fw / 2, screenCenterY, screenZ + 0.2));
  f.push(box(0.15, SCREEN_H + 0.3, 0.15, fw / 2, screenCenterY, screenZ + 0.2));
  scene.add(merged(f, flat(GOLD)));
}

// sound comes from the stage
const stageSound = new THREE.PositionalAudio(listener);
stageSound.setRefDistance(9);
stageSound.setRolloffFactor(0.8);
stageSound.setDistanceModel('inverse');
stageSound.position.set(0, screenCenterY, screenZ + 0.5);
scene.add(stageSound);
let soundWired = false;
function wireSound() {
  if (soundWired) return;
  try { stageSound.setMediaElementSource(video); soundWired = true; } catch (e) { /* already wired */ }
}

// ---------- wordmark above the stage ----------
{
  const tex = canvasTexture(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '500 128px Cinzel, "Times New Roman", serif';
    const s = Math.min(1, 940 / g.measureText('MESA NIGHTS').width);
    g.font = '500 ' + Math.floor(128 * s) + 'px Cinzel, "Times New Roman", serif';
    g.fillStyle = '#f5c56b';
    g.fillText('MESA NIGHTS', w / 2, 112);
    g.fillStyle = '#f5f0e8';
    g.fillRect(w / 2 - 300, 186, 600, 3);
    g.font = '400 40px Cinzel, "Times New Roman", serif';
    g.fillText('P R O D U C T I O N S', w / 2, 222);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  sign.position.set(0, screenCenterY + SCREEN_H / 2 + 1.25, screenZ + 0.4);
  scene.add(sign);
}

// ---------- truss + light bars (emissive only) ----------
{
  const truss = [];
  const ty = 10.2;
  for (const z of [-14.6, -8.6]) {
    truss.push(box(17, 0.12, 0.12, 0, ty, z));
    truss.push(box(17, 0.12, 0.12, 0, ty - 0.6, z));
    for (let x = -8.5; x <= 8.5; x += 1.7) truss.push(box(0.08, 0.6, 0.08, x, ty - 0.3, z));
  }
  for (const x of [-8.5, 8.5]) {
    truss.push(box(0.12, 0.12, 6, x, ty, -11.6));
    truss.push(box(0.3, ty, 0.3, x, ty / 2, -14.6));
    truss.push(box(0.3, ty, 0.3, x, ty / 2, -8.6));
  }
  scene.add(merged(truss, lambert(0x2a2f40)));

  const goldBars = [], creamBars = [];
  let i = 0;
  for (const z of [-14.6, -8.6]) {
    for (let x = -7.5; x <= 7.5; x += 2.5, i++) {
      const b = box(0.5, 0.35, 0.5, x, ty - 0.85, z);
      (i % 2 ? creamBars : goldBars).push(b);
    }
  }
  // side accent strips on the stage back wall
  goldBars.push(box(0.08, 8, 0.05, -8.6, 5, -16.0));
  goldBars.push(box(0.08, 8, 0.05, 8.6, 5, -16.0));
  scene.add(merged(goldBars, flat(GOLD)));
  scene.add(merged(creamBars, flat(CREAM)));

  // simple light beams: translucent cones, cheap
  const beams = [];
  for (const x of [-5, 0, 5]) {
    const c = new THREE.ConeGeometry(1.6, 8.5, 12, 1, true).translate(0, -4.25, 0).translate(x, ty - 1, -11.5);
    beams.push(c);
  }
  scene.add(merged(beams, new THREE.MeshBasicMaterial({
    color: GOLD, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  })));
}

// speakers flanking the stage
{
  const sp = [];
  for (const x of [-9.3, 9.3]) {
    sp.push(box(1.2, 3.2, 1.0, x, STAGE_TOP + 1.6, -9.5));
  }
  scene.add(merged(sp, lambert(0x05060c)));
}

// ---------- crowd placeholders (stand-ins for future real users) ----------
const CROWD = [
  [-2.6, -3.5], [2.2, -4.2], [-4.4, -1.8], [4.6, -2.4], [-1.2, -0.6],
  [1.4, -1.2], [-5.4, -4.8], [5.6, -5.2], [3.4, 0.8],
];
const crowdBodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.85, 3, 8).translate(0, 0.65, 0), lambert(0x343c5c), CROWD.length);
const crowdHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 8), lambert(0x4a5278), CROWD.length);
scene.add(crowdBodies, crowdHeads);
const crowdPhase = CROWD.map((_, i) => i * 1.37);
const _m = new THREE.Matrix4();
function updateCrowd(t) {
  for (let i = 0; i < CROWD.length; i++) {
    const bob = Math.sin(t * 1.6 + crowdPhase[i]) * 0.025;
    const sway = Math.sin(t * 0.8 + crowdPhase[i]) * 0.03;
    _m.makeTranslation(CROWD[i][0] + sway, bob, CROWD[i][1]);
    crowdBodies.setMatrixAt(i, _m);
    _m.makeTranslation(CROWD[i][0] + sway, 1.5 + bob, CROWD[i][1]);
    crowdHeads.setMatrixAt(i, _m);
  }
  crowdBodies.instanceMatrix.needsUpdate = true;
  crowdHeads.instanceMatrix.needsUpdate = true;
}

// ---------- floating control buttons (follow the rig, sit low-right of the view) ----------
function buttonTexture(label) {
  return canvasTexture(512, 192, (g, w, h) => {
    g.fillStyle = '#f5c56b';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#17100a'; g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#17100a';
    g.font = '600 84px Outfit, system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, w / 2, h / 2 + 4);
  });
}
const texPlay = buttonTexture('play'), texPause = buttonTexture('pause'), texRestart = buttonTexture('restart');

const panel = new THREE.Group();
panel.position.set(0.55, 0.95, -1.15);
panel.rotation.x = -0.55;
rig.add(panel);
function makeButton(tex, x, action) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.128), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.x = x;
  m.userData.action = action;
  panel.add(m);
  return m;
}
const btnToggle = makeButton(texPause, -0.19, 'toggle');
const btnRestart = makeButton(texRestart, 0.19, 'restart');
const buttons = [btnToggle, btnRestart];

// ---------- playback ----------
let wantPlay = false;
function refreshButtons() {
  btnToggle.material.map = video.paused ? texPlay : texPause;
  btnToggle.material.needsUpdate = true;
  playBtn.textContent = video.paused ? 'play on desktop' : 'pause';
  hudToggle.textContent = video.paused ? 'play' : 'pause';
}
async function playShow() {
  wantPlay = true;
  wireSound();
  if (listener.context.state === 'suspended') listener.context.resume().catch(() => {});
  try {
    await video.play();
  } catch (e) {
    // autoplay with sound blocked: play muted so at least the picture runs
    video.muted = true;
    try { await video.play(); setStatus('playing muted — press play/pause to unmute'); } catch (e2) { /* ignore */ }
  }
  refreshButtons();
}
function toggleShow() {
  if (video.muted) { video.muted = false; if (video.paused) playShow(); refreshButtons(); return; }
  if (video.paused) playShow(); else { video.pause(); wantPlay = false; refreshButtons(); }
}
function restartShow() {
  video.currentTime = 0;
  playShow();
}
video.addEventListener('play', refreshButtons);
video.addEventListener('pause', refreshButtons);

function doAction(a) {
  if (a === 'toggle') toggleShow();
  if (a === 'restart') restartShow();
}

// ---------- teleport visuals ----------
const marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.34, 28).rotateX(-Math.PI / 2), flat(GOLD));
marker.position.y = 0.012;
marker.visible = false;
scene.add(marker);

const ARC_N = 24;
const arcGeo = new THREE.BufferGeometry();
arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC_N * 3), 3));
const arcLine = new THREE.Line(arcGeo, new THREE.LineBasicMaterial({ color: GOLD }));
arcLine.visible = false;
arcLine.frustumCulled = false;
scene.add(arcLine);

const raycaster = new THREE.Raycaster();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _hit = new THREE.Vector3();

function inArea(p) {
  return p.x >= AREA.minX && p.x <= AREA.maxX && p.z >= AREA.minZ && p.z <= AREA.maxZ;
}

function teleportTo(p) {
  // move the rig so the headset ends up above p (keeps the user's physical offset)
  const head = new THREE.Vector3();
  renderer.xr.getCamera().getWorldPosition(head);
  rig.position.x += p.x - head.x;
  rig.position.z += p.z - head.z;
}

function snapTurn(dir) {
  const head = new THREE.Vector3();
  renderer.xr.getCamera().getWorldPosition(head);
  const a = -dir * Math.PI / 4; // dir +1 = turn right
  const off = rig.position.clone().sub(head).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
  rig.position.copy(head).add(off);
  rig.rotation.y += a;
}

// ---------- XR input ----------
const inputs = [];
function makeRayLine() {
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]);
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: CREAM, transparent: true, opacity: 0.5 }));
  l.scale.z = 5;
  return l;
}
for (let i = 0; i < 2; i++) {
  const controller = renderer.xr.getController(i);
  const grip = renderer.xr.getControllerGrip(i);
  const hand = renderer.xr.getHand(i);
  const e = { i, controller, grip, hand, source: null, isHand: false, ray: makeRayLine(), stickWasCentered: true, arcActive: false, target: null };
  controller.add(e.ray);
  controller.addEventListener('connected', (ev) => {
    e.source = ev.data;
    e.isHand = !!ev.data.hand;
  });
  controller.addEventListener('disconnected', () => { e.source = null; });
  controller.addEventListener('selectstart', () => onSelect(e));
  scene.add(controller, grip, hand);
  inputs.push(e);
}

const tmpM = new THREE.Matrix4();
function rayFromController(e) {
  tmpM.identity().extractRotation(e.controller.matrixWorld);
  raycaster.ray.origin.setFromMatrixPosition(e.controller.matrixWorld);
  raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmpM);
}

function buttonUnderRay(e) {
  rayFromController(e);
  const hits = raycaster.intersectObjects(buttons, false);
  return hits.length ? hits[0].object : null;
}

function pinchPoint(e, out) {
  const t = e.hand.joints['thumb-tip'], x = e.hand.joints['index-finger-tip'];
  if (t && x) {
    t.getWorldPosition(out);
    x.getWorldPosition(_v);
    return out.add(_v).multiplyScalar(0.5);
  }
  return e.grip.getWorldPosition(out);
}

function buttonNearPinch(e) {
  pinchPoint(e, _hit);
  for (const b of buttons) {
    if (b.getWorldPosition(_v).distanceTo(_hit) < 0.16) return b;
  }
  return null;
}

function onSelect(e) {
  // 1) buttons
  const b = e.isHand ? (buttonNearPinch(e) || buttonUnderRay(e)) : buttonUnderRay(e);
  if (b) { doAction(b.userData.action); pulse(b); return; }
  // 2) point at the floor -> teleport
  rayFromController(e);
  if (raycaster.ray.intersectPlane(floorPlane, _hit) && inArea(_hit)) teleportTo(_hit);
}

function pulse(b) {
  b.scale.setScalar(0.9);
  setTimeout(() => b.scale.setScalar(1), 120);
}

// thumbsticks: forward = teleport arc, left/right = snap turn
function pollSticks() {
  const session = renderer.xr.getSession();
  if (!session) return;
  for (const e of inputs) {
    const gp = e.source && e.source.gamepad;
    if (!gp || e.isHand) { e.arcActive = false; continue; }
    const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0];
    const ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1];

    // snap turn
    if (Math.abs(ax) > 0.7 && Math.abs(ax) > Math.abs(ay)) {
      if (e.stickWasCentered) { snapTurn(Math.sign(ax)); e.stickWasCentered = false; }
    } else if (Math.abs(ax) < 0.3) {
      e.stickWasCentered = true;
    }

    // teleport arc while pushing forward
    if (ay < -0.6 && Math.abs(ay) > Math.abs(ax)) {
      e.arcActive = true;
      e.target = computeArc(e);
    } else if (e.arcActive) {
      e.arcActive = false;
      if (e.target) teleportTo(e.target);
      e.target = null;
      arcLine.visible = false;
      marker.visible = false;
    }
  }
}

function computeArc(e) {
  rayFromController(e);
  const p = raycaster.ray.origin.clone();
  const v = raycaster.ray.direction.clone().multiplyScalar(7);
  const pos = arcGeo.attributes.position;
  let target = null;
  for (let k = 0; k < ARC_N; k++) {
    pos.setXYZ(k, p.x, p.y, p.z);
    v.y -= 9.8 * 0.06;
    p.addScaledVector(v, 0.06);
    if (p.y <= 0 && !target) {
      target = p.clone(); target.y = 0;
      for (let j = k + 1; j < ARC_N; j++) pos.setXYZ(j, target.x, 0, target.z);
      break;
    }
  }
  pos.needsUpdate = true;
  arcLine.visible = true;
  if (target && inArea(target)) {
    marker.position.set(target.x, 0.012, target.z);
    marker.visible = true;
    marker.material.color.setHex(GOLD);
    return target;
  }
  marker.visible = false;
  return null;
}

// hover feedback for buttons + floor marker when pointing at floor (controllers)
function updateHover() {
  for (const b of buttons) b.material.color.setHex(0xffffff);
  if (!renderer.xr.isPresenting || marker.visible) {
    if (!renderer.xr.isPresenting) marker.visible = false;
    return;
  }
  if (inputs.some((e) => e.arcActive)) return;
  let floorTarget = null;
  for (const e of inputs) {
    if (!e.source) continue;
    const b = buttonUnderRay(e);
    if (b) { b.material.color.setHex(0xffdb98); e.ray.scale.z = raycaster.ray.origin.distanceTo(b.getWorldPosition(_v)); continue; }
    e.ray.scale.z = 5;
    if (!e.isHand && raycaster.ray.intersectPlane(floorPlane, _hit) && inArea(_hit)) floorTarget = _hit.clone();
  }
  if (floorTarget) { marker.position.set(floorTarget.x, 0.012, floorTarget.z); marker.visible = true; }
  else marker.visible = false;
}

// ---------- entering VR ----------
let xrSupported = false;
async function checkXR() {
  if (!navigator.xr) { enterBtn.textContent = 'VR not available here'; return; }
  try { xrSupported = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { xrSupported = false; }
  enterBtn.textContent = xrSupported ? 'enter VR' : 'VR not available here';
  enterBtn.disabled = !xrSupported;
}
checkXR();

enterBtn.addEventListener('click', async () => {
  if (!xrSupported) return;
  // start the video inside the click gesture so audio is allowed
  playShow();
  try {
    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
    });
    session.addEventListener('end', () => {
      overlay.classList.remove('hidden');
      rig.position.set(0, 0, START_Z);
      rig.rotation.set(0, 0, 0);
    });
    await renderer.xr.setSession(session);
    renderer.xr.setFoveation(1);
    overlay.classList.add('hidden');
  } catch (err) {
    setStatus('could not start VR: ' + (err && err.message ? err.message : err));
  }
});

const hud = document.getElementById('hud');
const hudToggle = document.getElementById('hudToggle');
const hudRestart = document.getElementById('hudRestart');
playBtn.addEventListener('click', () => {
  toggleShow();
  overlay.classList.add('hidden');
  hud.classList.add('show');
});
hudToggle.addEventListener('click', () => toggleShow());
hudRestart.addEventListener('click', () => restartShow());
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !renderer.xr.isPresenting) { overlay.classList.remove('hidden'); hud.classList.remove('show'); }
  if (ev.key === ' ') { ev.preventDefault(); toggleShow(); }
});

// ---------- desktop preview ----------
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.set(0, 3.2, -12);
orbit.enablePan = false;
orbit.minDistance = 2;
orbit.maxDistance = 16;
orbit.maxPolarAngle = Math.PI * 0.52;
orbit.update();

// click a floating button with the mouse on desktop
renderer.domElement.addEventListener('click', (ev) => {
  if (renderer.xr.isPresenting) return;
  const ndc = new THREE.Vector2((ev.clientX / window.innerWidth) * 2 - 1, -(ev.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(buttons, false);
  if (hits.length) doAction(hits[0].object.userData.action);
});

// ---------- loop ----------
renderer.setAnimationLoop(() => {
  const t = performance.now() / 1000;
  updateCrowd(t);
  if (renderer.xr.isPresenting) {
    pollSticks();
    updateHover();
    orbit.enabled = false;
  } else {
    orbit.enabled = true;
  }
  renderer.render(scene, camera);
});

// debug hook for verification (draw calls / triangles)
window.__venueLoaded = true;
window.__venue = {
  renderer, scene, video, rig,
  stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
};
