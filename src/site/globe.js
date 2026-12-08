// The Earth for the home page's scroll story (three.js).
//  - Land: dots from Natural Earth data (public/landing/land-dots.json).
//  - Day and night: the lit side follows the real position of the sun right now.
//  - Financial centres glow; green while their market is open (set from live data).
//  - Light arcs travel between centres; which ones show depends on the chapter.
//  - setProgress(p) moves between chapters (0 intro, 1 Asia-Pacific, 2 Europe, 3 Americas, 4 always on).
import * as THREE from 'three';
import { CITIES } from './sessions';

const DEG = Math.PI / 180;
export { CITIES };
const ARCS = [
  ['sydney', 'tokyo', 1], ['tokyo', 'hongkong', 1], ['hongkong', 'singapore', 1], ['sydney', 'singapore', 1], ['tokyo', 'singapore', 1],
  ['singapore', 'dubai', 2], ['dubai', 'frankfurt', 2], ['frankfurt', 'london', 2], ['london', 'johannesburg', 2], ['dubai', 'london', 2], ['hongkong', 'london', 2],
  ['london', 'newyork', 3], ['newyork', 'chicago', 3], ['newyork', 'toronto', 3], ['newyork', 'saopaulo', 3], ['frankfurt', 'newyork', 3],
  ['tokyo', 'newyork', 4], ['sydney', 'saopaulo', 4], ['singapore', 'johannesburg', 4], ['chicago', 'tokyo', 4]
];
// Camera framing per chapter: which longitude / latitude faces you, and how far away.
const VIEWS = [
  { lon: 20, lat: 18, dist: 6.8 },
  { lon: 130, lat: 8, dist: 4.9 },
  { lon: 18, lat: 34, dist: 4.9 },
  { lon: -72, lat: 22, dist: 4.9 },
  { lon: 40, lat: 15, dist: 6.0 }
];
const HALF_FOV = 17 * DEG; // camera fov 34°
// Label nudges (px) for centres that sit close together, so their names don't overlap.
const LABEL_OFFSET = { london: [10, -17], frankfurt: [10, 3], newyork: [10, 2], toronto: [10, -16], chicago: [-74, -7], hongkong: [10, -7], singapore: [10, -4] };

const toVec = (lat, lon, r = 1) => {
  const phi = (90 - lat) * DEG; const th = (lon + 180) * DEG;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};

/** Where the sun is directly overhead right now (approximate, good to well under a degree for this use). */
export function subsolarPoint(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const doy = (date.getTime() - start) / 86400000;
  const g = (2 * Math.PI / 365) * (doy - 1 + (date.getUTCHours() - 12) / 24);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); // minutes
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const lon = -((minutes + eqt) / 4 - 180);
  return { lat: decl / DEG, lon: ((lon + 540) % 360) - 180 };
}

const shortAngle = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };

export function createGlobe(canvas, { dots, mobile = false, labels = new Map() } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  const pr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  renderer.setPixelRatio(pr);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 6);

  const tilt = new THREE.Group(); // latitude
  const spin = new THREE.Group(); // longitude
  tilt.add(spin); scene.add(tilt);

  // Soft halo just outside the edge (a gradient sprite behind the globe).
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d'); const grd = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    grd.addColorStop(0.0, 'rgba(40,110,255,0)');
    grd.addColorStop(0.6, 'rgba(40,110,255,0)');
    grd.addColorStop(0.66, 'rgba(70,150,255,0.30)');
    grd.addColorStop(0.71, 'rgba(60,130,255,0.13)');
    grd.addColorStop(0.82, 'rgba(50,110,255,0.04)');
    grd.addColorStop(1.0, 'rgba(40,100,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false }));
  halo.scale.setScalar(3.0);
  halo.renderOrder = -1;
  tilt.add(halo);

  // Base sphere (also hides dots on the far side), with a faint blue rim.
  const base = new THREE.Mesh(
    new THREE.SphereGeometry(0.992, mobile ? 48 : 72, mobile ? 48 : 72),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(1.0 - max(dot(vN, vV), 0.0), 3.0); gl_FragColor = vec4(vec3(0.027, 0.047, 0.086) + vec3(0.10, 0.28, 0.65) * rim * 0.55, 1.0); }'
    })
  );
  spin.add(base);

  // Sun direction in the Earth's own frame (real time); refreshed each minute.
  const sun = { dir: new THREE.Vector3(1, 0, 0) };
  const updateSun = () => { const s = subsolarPoint(); sun.dir.copy(toVec(s.lat, s.lon)).normalize(); };
  updateSun();

  // Land dots.
  const n = dots.length / 2;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) { const v = toVec(dots[i * 2] / 100, dots[i * 2 + 1] / 100, 1.0); pos.set([v.x, v.y, v.z], i * 3); }
  const landGeo = new THREE.BufferGeometry();
  landGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const landMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uSun: { value: sun.dir }, uSize: { value: (mobile ? 3.2 : 3.4) * pr }, uScale: { value: 1 } },
    vertexShader: `
      uniform float uSize; uniform float uScale; uniform vec3 uSun;
      varying float vLight; varying float vFacing;
      void main() {
        vec3 n = normalize(position);
        vLight = dot(n, uSun);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 nv = normalize(normalMatrix * n);
        vFacing = dot(nv, normalize(-mv.xyz));
        gl_PointSize = uSize * uScale * (0.6 + 0.4 * clamp(vFacing, 0.0, 1.0));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vLight; varying float vFacing;
      void main() {
        vec2 c = gl_PointCoord - 0.5; float d = length(c);
        if (d > 0.5) discard;
        float day = smoothstep(-0.12, 0.22, vLight);
        vec3 night = vec3(0.24, 0.38, 0.66);
        vec3 lit = vec3(0.70, 0.86, 1.0);
        vec3 col = mix(night, lit, day);
        float edge = smoothstep(0.0, 0.35, vFacing);
        float a = (1.0 - smoothstep(0.32, 0.5, d)) * mix(0.72, 1.0, day) * edge;
        gl_FragColor = vec4(col, a);
      }`
  });
  spin.add(new THREE.Points(landGeo, landMat));

  // Stars.
  const starN = mobile ? 900 : 1800;
  const sp = new Float32Array(starN * 3); const ss = new Float32Array(starN);
  for (let i = 0; i < starN; i += 1) {
    const u = Math.random() * 2 - 1; const t = Math.random() * Math.PI * 2; const r = 30 + Math.random() * 20;
    sp.set([r * Math.sqrt(1 - u * u) * Math.cos(t), r * u, r * Math.sqrt(1 - u * u) * Math.sin(t)], i * 3);
    ss[i] = Math.random();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(ss, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPr: { value: pr } },
    vertexShader: 'attribute float aSeed; uniform float uTime; uniform float uPr; varying float vA; void main(){ vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0)); vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = (0.8 + aSeed * 1.6) * uPr; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.8, 0.88, 1.0, vA * (1.0 - d * 2.0)); }'
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Financial centres: glow + pulse.
  const cityPos = new Float32Array(CITIES.length * 3);
  const cityOpen = new Float32Array(CITIES.length);
  const cityRegion = new Float32Array(CITIES.length);
  CITIES.forEach((c, i) => { const v = toVec(c.lat, c.lon, 1.006); cityPos.set([v.x, v.y, v.z], i * 3); cityRegion[i] = c.region; });
  const cityGeo = new THREE.BufferGeometry();
  cityGeo.setAttribute('position', new THREE.BufferAttribute(cityPos, 3));
  cityGeo.setAttribute('aOpen', new THREE.BufferAttribute(cityOpen, 1));
  cityGeo.setAttribute('aRegion', new THREE.BufferAttribute(cityRegion, 1));
  const cityMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPr: { value: pr }, uFocus: { value: 0 } },
    vertexShader: `
      attribute float aOpen; attribute float aRegion; uniform float uPr; uniform float uFocus;
      varying float vOpen; varying float vFocus; varying float vFacing;
      void main(){
        vOpen = aOpen;
        vFocus = (uFocus < 0.5 || uFocus > 3.5) ? 1.0 : (1.0 - min(1.0, abs(aRegion - uFocus)) * 0.65);
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vec3 nv = normalize(normalMatrix * normalize(position));
        vFacing = dot(nv, normalize(-mv.xyz));
        gl_PointSize = 34.0 * uPr * vFocus;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime; varying float vOpen; varying float vFocus; varying float vFacing;
      void main(){
        if (vFacing < 0.05) discard;
        float d = length(gl_PointCoord - 0.5) * 2.0;
        vec3 col = mix(vec3(0.42, 0.66, 1.0), vec3(0.09, 0.85, 0.55), vOpen);
        float core = 1.0 - smoothstep(0.0, 0.18, d);
        float halo = (1.0 - smoothstep(0.1, 0.55, d)) * 0.35;
        float ring = fract(uTime * 0.55);
        float pulse = (1.0 - smoothstep(0.0, 0.06, abs(d - ring))) * (1.0 - ring) * (0.35 + vOpen * 0.65);
        gl_FragColor = vec4(col, (core + halo + pulse) * vFocus * smoothstep(0.05, 0.3, vFacing));
      }`
  });
  spin.add(new THREE.Points(cityGeo, cityMat));

  // Arcs.
  const byId = Object.fromEntries(CITIES.map((c) => [c.id, c]));
  const arcs = ARCS.map(([a, b, chapter], k) => {
    const va = toVec(byId[a].lat, byId[a].lon).normalize(); const vb = toVec(byId[b].lat, byId[b].lon).normalize();
    const ang = va.angleTo(vb); const lift = 0.06 + 0.32 * (ang / Math.PI);
    const seg = 72; const pts = new Float32Array((seg + 1) * 3); const ts = new Float32Array(seg + 1);
    for (let i = 0; i <= seg; i += 1) {
      const t = i / seg;
      const v = new THREE.Vector3().copy(va).multiplyScalar(Math.sin((1 - t) * ang) / Math.sin(ang)).add(new THREE.Vector3().copy(vb).multiplyScalar(Math.sin(t * ang) / Math.sin(ang)));
      v.multiplyScalar(1.004 + lift * Math.sin(Math.PI * t));
      pts.set([v.x, v.y, v.z], i * 3); ts[i] = t;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    geo.setAttribute('aT', new THREE.BufferAttribute(ts, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uOffset: { value: k * 0.37 } },
      vertexShader: 'attribute float aT; varying float vT; void main(){ vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        uniform float uTime; uniform float uOpacity; uniform float uOffset; varying float vT;
        void main(){
          float head = fract(uTime * 0.28 + uOffset);
          float trail = clamp(1.0 - (head - vT) / 0.28, 0.0, 1.0) * step(vT, head);
          float base = 0.18;
          vec3 col = mix(vec3(1.0, 0.42, 0.17), vec3(1.0, 0.78, 0.55), trail);
          gl_FragColor = vec4(col, (base + trail * 0.95) * uOpacity);
        }`
    });
    const line = new THREE.Line(geo, mat);
    spin.add(line);
    return { line, mat, chapter };
  });

  /* ------------------------------ state ------------------------------ */
  let progress = 0; let target = 0; let running = true; let raf = 0; let t0 = performance.now();
  let w = 1; let h = 1;
  const cur = { lon: VIEWS[0].lon, lat: VIEWS[0].lat, dist: VIEWS[0].dist };
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const viewAt = (p) => {
    const i = Math.max(0, Math.min(VIEWS.length - 2, Math.floor(p)));
    const f = Math.max(0, Math.min(1, p - i)); const e = f * f * (3 - 2 * f);
    const a = VIEWS[i]; const b = VIEWS[i + 1];
    return { lon: a.lon + shortAngle(a.lon, b.lon) * e, lat: a.lat + (b.lat - a.lat) * e, dist: a.dist + (b.dist - a.dist) * e };
  };

  const resize = () => {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize();

  const tmp = new THREE.Vector3(); const camDir = new THREE.Vector3(); const normal = new THREE.Vector3();
  // Off-screen the loop stops completely (no frames scheduled) and restarts when shown again.
  const frame = (now) => {
    if (!running) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const time = (now - t0) / 1000;
    progress += (target - progress) * (reduced ? 1 : 0.06);
    const v = viewAt(progress);
    const idle = reduced ? 0 : (progress < 0.6 ? time * 2.2 : progress > 3.6 ? (time * 6) % 360 : 0);
    cur.lon += shortAngle(cur.lon, v.lon + idle) * 0.08;
    cur.lat += (v.lat - cur.lat) * 0.08;
    cur.dist += (v.dist - cur.dist) * 0.08;
    spin.rotation.y = -(cur.lon + 90) * DEG;
    tilt.rotation.x = cur.lat * DEG;
    // Framing: on narrow (phone) screens move the camera back so the whole Earth fits the width,
    // and lift it into the top part (the story card sits below). On wide screens it sits right of the copy.
    const aspect = w / h;
    const dist = cur.dist * (aspect < 1 ? Math.max(1, 0.85 / aspect) : 1);
    const visH = 2 * dist * Math.tan(HALF_FOV); const visW = visH * aspect;
    tilt.position.set(aspect > 1.1 ? visW * 0.17 : 0, aspect < 1 ? visH * 0.17 : 0, 0);
    camera.position.set(0, 0, dist);
    camera.lookAt(0, 0, 0);

    const focus = Math.round(progress);
    cityMat.uniforms.uTime.value = time; cityMat.uniforms.uFocus.value = focus;
    starMat.uniforms.uTime.value = time;
    landMat.uniforms.uScale.value = Math.max(0.45, Math.min(1.3, (h / visH) / 300)); // dots follow the globe's size on screen
    stars.rotation.y = time * 0.004;
    arcs.forEach((a) => {
      const want = progress < 0.5 ? 0.15 : (focus >= 4 ? 1 : a.chapter === focus ? 1 : a.chapter < focus ? 0.35 : 0);
      a.mat.uniforms.uOpacity.value += (want - a.mat.uniforms.uOpacity.value) * 0.06;
      a.mat.uniforms.uTime.value = time;
    });

    renderer.render(scene, camera);

    // HTML labels follow their city.
    if (labels.size) {
      camera.getWorldDirection(camDir);
      CITIES.forEach((c, i) => {
        const el = labels.get(c.id); if (!el) return;
        tmp.set(cityPos[i * 3], cityPos[i * 3 + 1], cityPos[i * 3 + 2]);
        spin.localToWorld(tmp);
        normal.copy(tmp).sub(tilt.position).normalize();
        const facing = -normal.dot(camDir);
        tmp.project(camera);
        const x = (tmp.x * 0.5 + 0.5) * w; const y = (-tmp.y * 0.5 + 0.5) * h;
        const regionOn = focus === 0 || focus >= 4 || c.region === focus;
        const [ox, oy] = LABEL_OFFSET[c.id] || [8, -7];
        el.style.transform = `translate(${x + ox}px, ${y + oy}px)`;
        el.style.opacity = facing > 0.25 && regionOn ? String(Math.min(1, (facing - 0.25) * 4)) : '0';
      });
    }
  };
  raf = requestAnimationFrame(frame);
  const sunTimer = setInterval(updateSun, 60000);

  return {
    setProgress: (p) => { target = p; },
    setOpen: (openById) => {
      CITIES.forEach((c, i) => { cityOpen[i] = openById[c.id] ? 1 : 0; });
      cityGeo.attributes.aOpen.needsUpdate = true;
    },
    setRunning: (on) => { const was = running; running = on; if (on && !was) t0 = performance.now() - 1000; if (on && !raf) raf = requestAnimationFrame(frame); },
    resize,
    dispose: () => {
      cancelAnimationFrame(raf); clearInterval(sunTimer);
      scene.traverse((o) => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); });
      renderer.dispose();
    }
  };
}

/** Decodes public/landing/land-dots.json (base64 Int16 pairs of lat*100, lon*100). */
export async function loadLandDots() {
  const j = await (await fetch('/landing/land-dots.json')).json();
  const bin = atob(j.data); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Int16Array(bytes.buffer);
}
