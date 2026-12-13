async function et(r={}){var t=r,a=!0,L=!1,k=[],h="./this.program",b=(e,n)=>{throw n},U=import.meta.url,E="";function D(e){return t.locateFile?t.locateFile(e,E):E+e}var O,_;if(a||L){try{E=new URL(".",U).href}catch{}O=async e=>{var n=await fetch(e,{credentials:"same-origin"});if(n.ok)return n.arrayBuffer();throw new Error(n.status+" : "+n.url)}}var P=console.log.bind(console),p=console.error.bind(console),W,u=!1,F;class ve{}class tt extends ve{}var we=!1;function he(){return ie.buffer}function be(){if(!Z?.buffer?.resizable){var e=he();Z=new Int8Array(e),t.HEAPU8=Ne=new Uint8Array(e)}}function Ee(){var e=t.preRun;e&&(typeof e=="function"&&(e=[e]),Q.push(...e)),J(Q)}function Pe(){we=!0,A.f()}function Re(){var e=t.postRun;e&&(typeof e=="function"&&(e=[e]),G.push(...e)),J(G)}function X(e){t.onAbort?.(e),e=`Aborted(${e})`,p(e),u=!0,e+=". Build with -sASSERTIONS for more info.";var n=new WebAssembly.RuntimeError(e);throw n}var Y;function xe(){return t.locateFile?D("firmware.wasm"):new URL("firmware.wasm",import.meta.url).href}function Ce(e){if(_)return _(e);throw"both async and sync fetching of the wasm failed"}async function Ie(e){if(!W)try{var n=await O(e);return new Uint8Array(n)}catch{}return Ce(e)}async function ke(e,n){try{var d=await Ie(e),x=await WebAssembly.instantiate(d,n);return x}catch(C){p(`failed to asynchronously prepare wasm: ${C}`),X(C)}}async function Se(e,n,d){if(!e)try{var x=fetch(n,{credentials:"same-origin"}),C=await WebAssembly.instantiateStreaming(x,d);return C}catch(H){p(`wasm streaming compile failed: ${H}`),p("falling back to ArrayBuffer instantiation")}return ke(n,d)}function Ae(){var e={a:Je};return e}async function Be(){function e(B){return A=B.exports,Ze(A),be(),A}function n(B){return e(B.instance)}var d=Ae(),x=t.instantiateWasm;if(x)return new Promise(B=>{x(d,Qe=>B(e(Qe)))});Y??=xe();var C=await Se(W,Y,d),H=n(C);return H}class K{name="ExitStatus";constructor(n){this.message=`Program terminated with exit(${n})`,this.status=n}}var Z,J=e=>{for(;e.length>0;)e.shift()(t)},G=[],Q=[],z=!0,Te=()=>X(""),ee=0,Me=()=>{z=!1,ee=0},S={},te=e=>{if(e instanceof K||e=="unwind")return F;b(1,e)},re=()=>z||ee>0,ne=e=>{F=e,re()||(t.onExit?.(e),u=!0),b(e,new K(e))},Le=(e,n)=>{F=e,ne(e)},Ue=Le,De=()=>{if(!re())try{Ue(F)}catch(e){te(e)}},Oe=e=>{if(!u)try{return e()}catch(n){te(n)}finally{De()}},We=()=>performance.now(),Fe=(e,n)=>{if(S[e]&&(clearTimeout(S[e].id),delete S[e]),!n)return 0;var d=setTimeout(()=>{delete S[e],Oe(()=>ae(e,We()))},n);return S[e]={id:d,timeout_ms:n},0},Ne;{t.noExitRuntime&&(z=t.noExitRuntime),t.print&&(P=t.print),t.printErr&&(p=t.printErr),t.arguments&&(k=t.arguments),t.thisProgram&&(h=t.thisProgram);var R=t.preInit;if(R)for(typeof R=="function"&&(t.preInit=R=[R]);R.length>0;)R.shift()()}var $e,qe,ze,He,je,Ve,Xe,ae,Ye,Ke,ie;function Ze(e){$e=t._sim_reset=e.g,qe=t._sim_init=e.h,ze=t._sim_tick=e.i,He=t._sim_key=e.j,je=t._sim_frame=e.k,Ve=t._sim_offset=e.l,Xe=t._sim_brightness=e.m,ae=e.n,Ye=ie=e.e,Ke=e.__indirect_function_table}var Je={d:Te,c:Me,a:Fe,b:ne};async function Ge(){Ee();var e=t.setStatus;e&&(e("Running..."),await new Promise(n=>setTimeout(n,1)),setTimeout(e,1,"")),!u&&(Pe(),t.onRuntimeInitialized?.(),Re())}var A;return A=await Be(),await Ge(),t}

// Keep the generated WebAssembly loader above separate from the simulator UI.
const byId = id => document.getElementById(id);
const canvas = byId('device');
const ctx = canvas.getContext('2d');
const cableButton = byId('cable');
const batteryButton = byId('battery');
const statusText = byId('powerText');
const powerDot = byId('powerDot');
const hardware = new Image();
hardware.src = './hardware-v4.png';
const display = document.createElement('canvas');
display.width = 128;
display.height = 64;
const lcd = display.getContext('2d');
const pixels = lcd.createImageData(128, 64);

let firmware;
let battery = false;
const powered = () => battery || cable.connected;
const keys = [...document.querySelectorAll('[data-key]')];
const down = [false, false, false];
let gesture, holdTimer;
// Keep short touches visible to the firmware across debounce scans.
// Count actual ticks so a stalled frame cannot swallow a press or release.
const presses = [];
let gap = 0;
function press(index) {
  const token = {index, held: true, ticks: 0};
  presses.push(token);
  if (presses.length === 1 && !gap) setKey(index, true);
  return token;
}

function scanTouches() {
  if (gap && --gap) return;
  const current = presses[0];
  if (!current) return;
  if (!current.ticks) setKey(current.index, true);
  if (++current.ticks > 12 && !current.held) {
    setKey(current.index, false);
    presses.shift();
    gap = 7;
  }
}

function setKey(index, pressed) {
  down[index] = pressed && powered();
  firmware?._sim_key(index, Number(down[index]));
  keys[index].classList.toggle('down', down[index]);
}

function releaseKeys() {
  clearTimeout(holdTimer);
  presses.length = gap = 0;
  gesture = null;
  keys.forEach((_, index) => setKey(index, false));
}

// The same travel coordinate drives the plug sprite, power and firmware input.
// The image atlas puts the plug's rounded housing lip at row 359.
// Only the narrower metal tongue (rows 359–431) can enter the socket.
const portY = 536;
const housingLip = 359;
const unpluggedY = -15;
const seatedY = portY - housingLip;
const contactY = seatedY - 16;
const cable = {y: seatedY, connected: true, movement: null};

function updateControls() {
  const {connected, movement} = cable;
  const direction = movement?.to === seatedY ? '插入' : '拔出';
  cableButton.disabled = !firmware || !!movement;
  cableButton.dataset.connection = movement ? 'moving' : connected ? 'inserted' : 'removed';
  cableButton.textContent = movement ? direction + '中…' : connected ? '拔出 Type-C ↑' : '插入 Type-C ↓';
  batteryButton.textContent = (battery ? '有电池款' : '无电池款') + ' · 点击切换';
  const state = movement ? '正在' + direction : connected ? '已插入' : '已拔出';
  const supply = connected ? 'USB 供电' : battery ? '电池供电' : '设备已断电';
  statusText.textContent = 'Type-C ' + state + ' · ' + supply;
  powerDot.classList.toggle('off', !powered());
  keys.forEach(key => { key.disabled = !powered(); });
}

function toggleBattery() {
  battery = !battery;
  if (!powered()) releaseKeys();
  updateControls();
}

function toggleCable() {
  if (!firmware || cable.movement) return;
  cable.movement = {
    from: cable.y, to: cable.connected ? unpluggedY : seatedY,
    start: null, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700
  };
  updateControls();
}

function advanceCable(frameTime) {
  const motion = cable.movement;
  if (!motion) return;
  // In embedded documents the frame timestamp may lag performance.now().
  // Start and advance on the same animation clock, never on the click timestamp.
  motion.start ??= frameTime;
  const progress = motion.duration ? Math.max(0, Math.min(1, (frameTime - motion.start) / motion.duration)) : 1;
  const eased = progress * progress * (3 - 2 * progress);
  cable.y = Math.round(motion.from + (motion.to - motion.from) * eased);
  const connected = cable.y >= contactY;
  if (progress === 1) cable.movement = null;
  if (connected !== cable.connected || !cable.movement) {
    cable.connected = connected;
    if (!powered()) releaseKeys();
    updateControls();
  }
}

cableButton.onclick = toggleCable;
batteryButton.onclick = toggleBattery;
keys.forEach((button, index) => {
  let touch;
  button.onpointerdown = e => {
    if (!powered() || !e.isPrimary || e.button !== 0) return;
    button.setPointerCapture(e.pointerId);
    touch = {id: e.pointerId, token: press(index)};
  };
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = e => {
    if (touch?.id !== e.pointerId) return;
    touch.token.held = false;
    touch = null;
  };
});

function lever(event) {
  const box = canvas.getBoundingClientRect();
  const x = (event.clientX - box.left) * canvas.width / box.width;
  const y = (event.clientY - box.top) * canvas.height / box.height;
  const mobile = event.pointerType !== 'mouse';
  const inside = mobile ? x >= 310 && x <= 604 && y >= 1040 && y <= 1200
                        : x >= 365 && x <= 549 && y >= 1085 && y <= 1170;
  const center = mobile ? 38 : 27;
  return {inside, index: x < 457 - center ? 0 : x > 457 + center ? 2 : 1};
}
canvas.onpointerdown = e => {
  const {inside, index} = lever(e);
  if (!powered() || !inside || !e.isPrimary || e.button !== 0) return;
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  gesture = {id: e.pointerId, index, x: e.clientX, slid: false};
  if (index !== 1) gesture.token = press(index);
  else holdTimer = setTimeout(() => { gesture.token = press(1); }, 150);
};
canvas.onpointermove = e => {
  const {inside, index} = lever(e);
  canvas.style.cursor = inside && powered() ? 'pointer' : 'default';
  if (gesture?.id !== e.pointerId || index === gesture.index ||
      Math.abs(e.clientX - gesture.x) < 6) return;
  clearTimeout(holdTimer);
  if (gesture.token) gesture.token.held = false;
  gesture.x = e.clientX;
  gesture.index = index;
  gesture.slid = true;
  gesture.token = index === 1 ? null : press(index);
};
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
  if (gesture?.id !== e.pointerId) return;
  clearTimeout(holdTimer);
  if (gesture.token) gesture.token.held = false;
  else if (!gesture.slid && e.type === 'pointerup') press(1).held = false;
  gesture = null;
};
const keyMap = {d:0, ArrowLeft:0, c:1, Enter:1, ' ':1, b:2, ArrowRight:2};
const keyName = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
window.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const name = keyName(e);
  if ((e.target === batteryButton || e.target === cableButton) && ['Enter',' '].includes(name)) return;
  if (keyMap[name] !== undefined) {
    e.preventDefault();
    setKey(keyMap[name], true);
  } else if (['F5','F6','F7'].includes(name)) {
    e.preventDefault();
    if (e.repeat) return;
    if (name === 'F5') firmware?._sim_reset();
    if (name === 'F6') toggleBattery();
    if (name === 'F7') toggleCable();
  }
});
window.addEventListener('keyup', e => {
  const index = keyMap[keyName(e)];
  if (index !== undefined) setKey(index, false);
});
window.addEventListener('blur', releaseKeys);

function drawDisplay() {
  const address = firmware._sim_frame();
  const frame = firmware.HEAPU8.subarray(address, address + 1024);
  const offset = firmware._sim_offset();
  const brightness = [230,240,247,252,255][Math.min(4, firmware._sim_brightness())];
  const on = powered();
  for (let row = 0; row < 64; row++) {
    const y = (row + offset) % 64;
    for (let x = 0; x < 128; x++) {
      const lit = on && (frame[(y >> 3) * 128 + x] & (1 << (y & 7)));
      const i = (row * 128 + x) * 4;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = lit ? brightness : 0;
      pixels.data[i + 3] = 255;
    }
  }
  lcd.putImageData(pixels, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(display, 280, 705, 354, 177);
  ctx.imageSmoothingEnabled = true;
}

function drawCable() {
  const y = Math.max(unpluggedY, Math.min(seatedY, cable.y));
  if (y > 0) ctx.drawImage(hardware, 590, 20, 76, 100, 420, 0, 76, y + 1);
  // Crop at the socket plane before compositing, even if the chassis has
  // translucent pixels. Matching source and destination sizes keeps the plug rigid.
  const visibleHeight = Math.min(445, portY - y);
  ctx.drawImage(hardware, 170, 0, 914, visibleHeight, 0, y, 914, visibleHeight);
}

function render(frameTime) {
  advanceCable(frameTime);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawCable();
  ctx.save();
  ctx.translate(457, 1060 - (down[1] ? 5 : 0));
  ctx.rotate((Number(down[0]) - Number(down[2])) * 16 * Math.PI / 180);
  ctx.drawImage(hardware, 440, 1060, 380, 180, -187 * .42, 40 * .42, 380 * .42, 180 * .42);
  ctx.restore();
  ctx.drawImage(hardware, 170, 450, 914, 600, 0, 520, 914, 600);
  drawDisplay();
  requestAnimationFrame(render);
}

try {
  await hardware.decode();
  firmware = await et();
  firmware._sim_init();
  updateControls();
  byId('notice').textContent = '固件已就绪。可直接使用按键或插拔线缆。';
  setInterval(() => {
    scanTouches();
    firmware._sim_tick(Math.floor(performance.now()), +battery, +cable.connected, 0);
  }, 10);
  requestAnimationFrame(render);
} catch (error) {
  byId('notice').textContent = '固件加载失败：' + error.message;
}
if (parent !== window) {
  let height = 0;
  const reportHeight = () => {
    const next = Math.ceil(document.body.getBoundingClientRect().height);
    if (height === next) return;
    height = next;
    parent.postMessage({type: 'zyc100-demo-height', height}, location.origin);
  };
  new ResizeObserver(reportHeight).observe(document.body);
  reportHeight();
}
