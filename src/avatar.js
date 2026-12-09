import { Box3, Color, DirectionalLight, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const source = document.querySelector('[data-stage]');
const fallback = document.querySelector('[data-fallback]');
const pet = document.querySelector('[data-pet]');
const speech = document.querySelector('[data-speech]');
const toggle = document.querySelector('[data-motion]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phrases = [
  'This is a good spot.',
  'Is it movie night yet?',
  'I’ll keep you company.',
  'I found room for both of us.',
  'No rush. I’ll wait here.',
];

async function preview() {
  const canvas = document.querySelector('[data-avatar]');
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1.05, -1.05, .01, 20);
  camera.position.set(0, .8, 5);
  camera.lookAt(0, .8, 0);
  const key = new DirectionalLight(new Color('#fff5eb'), 2.1);
  key.position.set(2, 4, 3);
  scene.add(new HemisphereLight('#fff9ff', '#c9b1d0', 2.1), key);
  const loader = new GLTFLoader();
  loader.register(parser => new VRMLoaderPlugin(parser));
  const gltf = await loader.loadAsync('/media/lynn.vrm');
  const avatar = gltf.userData.vrm;
  if (!avatar) throw Error('Invalid avatar');
  VRMUtils.rotateVRM0(avatar);
  const bounds = new Box3().setFromObject(avatar.scene);
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());
  const rig = new Scene();
  const scale = 1.62 / size.y;
  rig.scale.setScalar(scale);
  rig.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  rig.add(avatar.scene);
  scene.add(rig);

  const joint = name => avatar.humanoid.getNormalizedBoneNode(name);
  const arms = [joint('leftUpperArm'), joint('rightUpperArm')];
  const calves = [joint('leftLowerLeg'), joint('rightLowerLeg')];
  const legs = [joint('leftUpperLeg'), joint('rightUpperLeg')];
  const head = joint('head');
  let paused = reduced.matches;
  let visible = true;
  let frame;
  let last = 0;
  let seconds = 0;
  let speechAt = 2.4;
  let phraseIndex = -1;
  let until = 0;
  let previousPosition = .61;

  function paint(walking, direction, phase, dt = 0) {
    const swing = Math.sin(phase);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      if (arms[i]) arms[i].rotation.set(walking * swing * side * .25, 0, side * .98);
      if (legs[i]) legs[i].rotation.x = swing * side * .24 * walking;
      if (calves[i]) calves[i].rotation.x = Math.max(0, -swing * side) * .34 * walking;
    }
    if (head) head.rotation.set(.028 * Math.sin(phase * .14), .09 * direction, .04 * Math.cos(phase * .18));
    rig.rotation.y = direction * .45 * walking;
    avatar.update(dt);
    renderer.render(scene, camera);
  }
  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    camera.left = -1.05 * width / height;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    paint(0, 0, 0);
  }
  function step(time) {
    frame = undefined;
    if (!visible || paused || document.hidden) return;
    const dt = last ? Math.min(.05, (time - last) / 1000) : 0;
    last = time;
    seconds += dt;
    const travel = seconds % 25;
    const sitting = travel < 4 || (travel >= 12 && travel < 17);
    let position = .61;
    if (travel >= 4 && travel < 12) position = .61 - (travel - 4) * .038;
    if (travel >= 12 && travel < 17) position = .306;
    if (travel >= 17) position = .306 + (travel - 17) * .038;
    const direction = position >= previousPosition ? 1 : -1;
    previousPosition = position;
    pet.style.left = `${position * 100}%`;
    paint(sitting ? 0 : 1, direction, seconds * 8, dt);
    if (seconds >= speechAt && sitting) {
      const index = (phraseIndex + 1 + Math.floor(Math.random() * (phrases.length - 1))) % phrases.length;
      phraseIndex = index;
      speech.textContent = phrases[index];
      const rightEdge = position > .54;
      speech.style.left = rightEdge ? '34%' : '58%';
      speech.hidden = false;
      until = seconds + 4;
      speechAt = seconds + 11 + Math.random() * 8;
    }
    if (seconds >= until) speech.hidden = true;
    schedule();
  }
  function schedule() {
    if (visible && !paused && !document.hidden && frame === undefined) frame = requestAnimationFrame(step);
  }
  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    last = 0;
    speech.hidden = true;
  }
  function refreshMotion() {
    toggle.textContent = paused ? 'Resume avatar' : 'Pause avatar';
    toggle.setAttribute('aria-pressed', String(paused));
    if (paused) stop();
    else schedule();
  }

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else stop();
  });
  intersection.observe(source);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else schedule();
  });
  toggle.addEventListener('click', () => { paused = !paused; refreshMotion(); });
  reduced.addEventListener('change', event => { paused = event.matches; refreshMotion(); });
  fallback.hidden = true;
  toggle.hidden = false;
  resize();
  refreshMotion();
}

if (source) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    void preview().catch(() => { fallback.textContent = 'The avatar preview couldn’t load in this browser.'; });
  });
  observer.observe(source);
}

const climbPreview = document.querySelector('[data-climb-preview]');
const climbToggle = document.querySelector('[data-climb-toggle]');
if (climbPreview && climbToggle) {
  const poster = climbPreview.getAttribute('src');
  const loop = '/media/previews/lynn-screen-edge-loop.gif';
  const stopLoop = () => {
    climbPreview.src = poster;
    climbPreview.alt = 'Lynn grips the right edge of the screen';
    climbToggle.textContent = 'Play loop';
  };
  climbToggle.hidden = false;
  climbToggle.addEventListener('click', () => {
    if (climbPreview.getAttribute('src') === loop) {
      stopLoop();
      return;
    }
    climbPreview.src = loop;
    climbPreview.alt = 'A cursor lifts Lynn to the right edge of the screen, where she climbs up and back down';
    climbToggle.textContent = 'Stop loop';
  });
  climbPreview.addEventListener('error', () => {
    if (climbPreview.getAttribute('src') === loop) stopLoop();
  });
}
