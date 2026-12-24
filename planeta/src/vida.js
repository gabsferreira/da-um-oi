// A vida em volta do planeta: borboletas nas flores, passarinhos, vaga-lumes, estrela cadente e, no dia em que vocês se falam, um presente no céu.
import * as THREE from 'three';
import { clamp01, mix, random, smooth } from './receita.js';
import * as P from './pecas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
const BUGS = 7, BIRDS = 3, FLIES = 64;
// Luz que só soma cor. O céu de verdade fica atrás da tela: mexer na transparência escureceria tudo.
const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

// Uma asa, com a dobradiça em x = 0. A cor de cada borboleta entra por cima do branco.
const wing = () => P.join([
  P.part(P.ball(1, 9, 5), '#ffffff', [0.0165, 0, -0.007], [0, 0.5, 0], [0.0165, 0.0011, 0.0115]),
  P.part(P.ball(1, 9, 5), '#e9dcf2', [0.012, -0.0004, 0.0105], [0, -0.55, 0], [0.0115, 0.0011, 0.009]),
  P.part(P.ball(1, 7, 4), '#fff6d8', [0.0205, 0.0009, -0.0095], [0, 0.5, 0], [0.0052, 0.0011, 0.0042])]);
const bug = () => P.join([P.part(P.ball(1, 6, 5), '#4a3558', [0, 0.001, 0.001], [0, 0, 0], [0.0026, 0.0026, 0.0135]), ...[-1, 1].map(s => P.part(P.cyl(0.0005, 0.0005, 0.013, 3), '#4a3558', [s * 0.0035, 0.004, -0.0165], [-1.1, 0, -s * 0.4]))]);
const bird = () => P.join([P.part(P.ball(1, 9, 6), '#ffffff', [0, 0, 0], [0, 0, 0], [0.013, 0.012, 0.026]), P.part(P.ball(1, 8, 6), '#ffffff', [0, 0.008, -0.021], [0, 0, 0], [0.0105, 0.0105, 0.011]), P.part(P.cyl(0.0002, 0.0036, 0.011, 5), '#ffb03a', [0, 0.007, -0.035], [-Math.PI / 2, 0, 0]), P.part(P.ball(1, 6, 4), '#e8e2f6', [0, 0.003, 0.031], [0.2, 0, 0], [0.007, 0.002, 0.014])]);
const feather = () => P.join([P.part(P.ball(1, 8, 4), '#ffffff', [0.019, 0, 0.002], [0, -0.2, 0], [0.021, 0.0025, 0.0105]), P.part(P.ball(1, 8, 4), '#cfc4ea', [0.037, 0, 0.0075], [0, -0.5, 0], [0.011, 0.0022, 0.006])]);

const RAINBOW = {
  vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  // Faixas macias que se misturam, e as pontas somem no céu. O arco nasce da esquerda pra direita.
  fragmentShader: /* glsl */`varying vec2 vAt; uniform float uGrow, uShow;
    vec3 band(float x) {
      vec3 c = mix(vec3(.78, .56, 1.), vec3(.50, .70, 1.), smoothstep(.10, .26, x)); c = mix(c, vec3(.52, .92, .80), smoothstep(.28, .42, x)); c = mix(c, vec3(1., .93, .56), smoothstep(.44, .58, x));
      c = mix(c, vec3(1., .74, .50), smoothstep(.60, .74, x)); return mix(c, vec3(1., .52, .60), smoothstep(.76, .9, x)); }
    void main() {
      float r = length(vAt), x = (r - 1.) / .24, a = 1. - atan(vAt.y, vAt.x) / 3.14159;
      float edge = smoothstep(0., .16, x) * (1. - smoothstep(.84, 1., x)), ends = smoothstep(.0, .2, a) * (1. - smoothstep(.8, 1., a));
      gl_FragColor = vec4(band(x), edge * ends * smoothstep(0., .14, uGrow * 1.14 - a) * uShow * .72); }`,
};
const AURORA = {
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */`varying vec2 vUv; uniform float uTime, uShow;
    void main() {
      vec3 sum = vec3(0.); float x = vUv.x * 6.;
      for (int i = 0; i < 3; i++) {
        float n = float(i), t = uTime * (.10 + n * .03), foot = .16 + n * .13 + .10 * sin(x * .8 + t + n * 2.1) + .05 * sin(x * 1.9 - t * 1.6 + n);
        float y = vUv.y - foot, veil = smoothstep(0., .05, y) * exp(-y * (4.2 - n * .6)), folds = .55 + .45 * sin(x * (5. + n * 1.7) + sin(x * 1.3 + t * 2.) * 2.2 + t * 3.);
        vec3 c = mix(vec3(.25, 1., .72), vec3(.98, .45, .92), smoothstep(.02, .42, y)); c = mix(c, vec3(.45, .55, 1.), n * .22);
        sum += c * veil * folds * (.8 - n * .15);
      }
      float side = smoothstep(0., .2, vUv.x) * (1. - smoothstep(.8, 1., vUv.x)), top = 1. - smoothstep(.72, 1., vUv.y);
      gl_FragColor = vec4(sum * side * top, uShow); }`,
};
const FLY = {
  vertexShader: /* glsl */`attribute float aSeed; varying float vLit; uniform float uTime, uSize, uShow;
    void main() {
      float s = aSeed * 50.; vec3 p = position + .045 * vec3(sin(uTime * .5 + s), sin(uTime * .63 + s * 1.7), cos(uTime * .44 + s * 2.3));
      vLit = uShow * smoothstep(-.35, .8, sin(uTime * (.7 + aSeed * .9) + s * 3.));
      vec4 at = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * at; gl_PointSize = uSize * (.075 + aSeed * .05) / -at.z; }`,
  fragmentShader: /* glsl */`varying float vLit; void main() { float d = length(gl_PointCoord - .5) * 2., core = 1. - smoothstep(.12, .3, d), halo = pow(max(0., 1. - d), 2.6);
    gl_FragColor = vec4(mix(vec3(1., .78, .26), vec3(1., .98, .78), core), (halo * .75 + core * .8) * vLit); }`,
};
const COMET = {
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */`varying vec2 vUv; uniform float uShow; void main() { float y = abs(vUv.y - .5) * 2., tail = pow(vUv.x, 2.2) * (1. - smoothstep(.0, .12 + vUv.x * .5, y)), d = length((vUv - vec2(.955, .5)) * vec2(9., 1.)), head = pow(max(0., 1. - d), 1.6);
    gl_FragColor = vec4(mix(vec3(1., .78, .95), vec3(1., .98, .86), vUv.x), (tail * .8 + head) * uShow); }`,
};
const sheet = (geo, shader, uniforms, extra) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...shader, uniforms, transparent: true, depthWrite: false, ...extra })); m.frustumCulled = false; m.visible = false; return m; };

// flowers: onde tem flor, pra borboleta pousar. height: a altura do chão numa direção.
export const createLife = ({ recipe, flowers, height, still }) => {
  const r = random(recipe.seed + 909), root = new THREE.Group(), sky = new THREE.Group(), own = P.paint(), wings = P.paint();
  wings.side = THREE.DoubleSide; wings.emissive.set('#ffffff'); wings.emissiveIntensity = 0.12;
  const many = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; root.add(m); return m; };
  const bugWings = many(wing(), wings, BUGS * 2), bugBody = many(bug(), own, BUGS), birdWings = many(feather(), wings, BIRDS * 2), birdBody = many(bird(), own, BIRDS);
  bugWings.castShadow = true;
  // Cores vivas, pra não sumir no meio das flores.
  const tints = ['#3fa9ff', '#ff7a2e', '#ffd02e', '#8a5cff', '#ff4f97', '#2ecfae', '#ffffff'].map(c => new THREE.Color(c));
  const garden = flowers.filter(f => f.dir.y > 0.25), pick = () => garden[Math.floor(r() * garden.length)] || { dir: UP.clone(), s: 1 };
  const bugs = Array.from({ length: BUGS }, (_, i) => {
    const at = pick(); for (let s = 0; s < 2; s++) bugWings.setColorAt(i * 2 + s, tints[i % tints.length]);
    return { from: at, to: at, t: 1, secs: 1, rest: r() * 4, seed: r() * TAU, s: 0.95 + r() * 0.4, k: 0, turn: r() * TAU, dir: at.dir.clone(), up: 0.066 * at.s, way: V(1, 0, 0), beat: 0 };
  });
  for (let i = 0; i < BIRDS * 2; i++) birdWings.setColorAt(i, tmpC.set('#ffffff'));

  const seeds = new Float32Array(FLIES), spots = new Float32Array(FLIES * 3);
  for (let i = 0; i < FLIES; i++) {
    // Mais gente em volta da casa, que é pra onde a câmera olha.
    const y = i % 3 ? mix(0.35, 0.98, r()) : r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - y * y), d = V(Math.cos(a) * q, y, Math.sin(a) * q);
    d.multiplyScalar(1.07 + Math.max(0, height(d)) + r() * 0.2).toArray(spots, i * 3); seeds[i] = r();
  }
  const clock = { value: 0 }, flies = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spots, 3)).setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1)), new THREE.ShaderMaterial({ ...FLY, uniforms: { uTime: clock, uSize: { value: 1 }, uShow: { value: 0 } }, ...GLOW }));
  flies.frustumCulled = false; root.add(flies);

  const bow = sheet(new THREE.RingGeometry(1, 1.24, 72, 1, 0, Math.PI), RAINBOW, { uGrow: { value: 0 }, uShow: { value: 0 } });
  bow.position.set(-0.12, -0.02, -1.15); bow.scale.setScalar(1.42); bow.rotation.z = 0.1;
  const aurora = sheet(new THREE.CylinderGeometry(3.1, 3.1, 1.9, 40, 1, true, Math.PI - 0.95, 1.9), AURORA, { uTime: clock, uShow: { value: 0 } }, { ...GLOW, side: THREE.DoubleSide });
  aurora.position.set(0, 1.62, 0.9);
  const comet = sheet(new THREE.PlaneGeometry(0.95, 0.07), COMET, { uShow: { value: 0 } }, GLOW);
  sky.add(aurora, bow, comet);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), flap = new THREE.Quaternion(), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), size = V(1, 1, 1), basis = new THREE.Matrix4(), FRONT = V(0, 0, 1);
  // Põe corpo e duas asas. fold: a abertura das asas em radianos.
  const place = (body, sides, i, at, up, way, s, fold) => {
    b.copy(way).addScaledVector(up, -way.dot(up)).normalize().negate(); a.crossVectors(up, b); q.setFromRotationMatrix(basis.makeBasis(a, up, b));
    body.setMatrixAt(i, m.compose(at, q, size.setScalar(s)));
    for (const side of [0, 1]) sides.setMatrixAt(i * 2 + side, m.compose(at, c4.copy(q).multiply(flap.setFromAxisAngle(FRONT, side ? Math.PI - fold : fold)), size.set(s, side ? -s : s, s)));
  };
  let today = false, grown = 0, shown = 0, dawn = 0, wait = 6 + r() * 6, shot = null, onComet = () => {}, flock = r() * TAU, perch = 0;
  return {
    root, sky,
    set onComet(fn) { onComet = fn; },
    // Vocês se falaram hoje: de dia tem arco-íris, de noite tem aurora. born: acabou de acontecer, então ele cresce na frente da pessoa.
    set today(on) { if (on === today) return; today = on; }, get today() { return today; },
    settle() { grown = shown = today ? 1 : 0; dawn = grown; },
    get busy() { return !!shot || (today && grown < 1); },
    resize(px) { flies.material.uniforms.uSize.value = px; },
    // fresh: frescor em cada lugar. night: é noite. dark: quanto o céu escureceu. near: a câmera está de perto. head: a florzinha na cabeça de quem mora aqui, quando alguém chega perto.
    update(dt, t, { fresh, night, dark, near, head, calm = false }) {
      clock.value = t;
      const home = fresh(UP), k = still ? 1 : dt;
      // ---------- borboletas ----------
      const flying = night ? 0 : Math.round(BUGS * smooth(0.45, 0.92, home));
      let live = 0;
      perch = clamp01(perch + (head && !night && home > 0.75 ? k : -k) / 1.6);
      bugs.forEach((o, i) => {
        o.k = clamp01(o.k + (i < flying ? k : -k) * 1.4); if (o.k > 0) live = i + 1;
        if (!still) {
          if (o.t < 1) { o.t = Math.min(1, o.t + dt / o.secs); if (o.t === 1) { o.rest = 1.4 + r() * 4; o.turn = r() * TAU; } }
          else if ((o.rest -= dt) < 0) {
            // Vai pra uma flor viva ali perto.
            let best = o.to; for (let n = 0; n < 9; n++) { const f = pick(), d = f.dir.dot(o.to.dir); if (d < 0.985 && d > 0.55 && fresh(f.dir) > 0.6) { best = f; break; } }
            const far = Math.acos(Math.min(1, best.dir.dot(o.to.dir))); o.from = o.to; o.to = best; o.t = far ? 0 : 1; o.rest = 1; o.secs = 1.1 + far * 5.5;
          }
        }
        const u = smooth(0, 1, o.t), air = Math.sin(clamp01(o.t) * Math.PI) ** 0.6, up = o.dir;
        b.copy(o.dir); up.copy(o.from.dir).lerp(o.to.dir, u).normalize();
        if (air > 0.02) { a.crossVectors(up, o.to.dir); if (a.lengthSq() > 1e-7) up.addScaledVector(a.normalize(), Math.sin(o.t * 9 + o.seed) * 0.035 * air).normalize(); }
        const high = 1 + Math.max(0, height(up)) + mix(0.0665 * (o.t < 0.5 ? o.from : o.to).s, 0.13, air) + Math.sin(t * 5 + o.seed) * 0.014 * air;
        c.copy(up).multiplyScalar(high);
        if (o.t < 1 && o.t > 0) { a.copy(up).sub(b); if (a.lengthSq() > 1e-9) o.way.lerp(a.normalize(), Math.min(1, dt * 8)).normalize(); }
        else if (o.t === 1 && !o.set) { o.way.set(Math.cos(o.turn), 0.1, Math.sin(o.turn)); o.set = true; }
        if (o.t < 1) o.set = false;
        // A primeira vem pousar na cabeça de quem mora aqui.
        let land = air;
        if (!i && perch > 0 && head) { const p = smooth(0, 1, perch); a.copy(head); c.lerp(a, p).addScaledVector(up, Math.sin(p * Math.PI) * 0.07); land = perch > 0.98 ? 0 : 1; }
        // No ar bate depressa; pousada, abre e fecha devagar.
        o.beat += dt * mix(2.1, 21, land);
        const fold = still ? 0.75 : mix(0.95 + Math.sin(o.beat) * 0.42, 0.55 + Math.sin(o.beat) * 0.85, land);
        place(bugBody, bugWings, i, c, a.copy(c).normalize().clone(), o.way, Math.max(1e-4, o.s * smooth(0, 1, o.k) * mix(1.75, 1.05, near)), fold);
      });
      bugBody.count = live; bugWings.count = live * 2; bugBody.visible = bugWings.visible = live > 0;
      if (live) bugBody.instanceMatrix.needsUpdate = bugWings.instanceMatrix.needsUpdate = true;

      // ---------- passarinhos: só de dia, dando a volta no mundo ----------
      const out = (night ? 0 : smooth(0.35, 0.7, home)) * (1 - smooth(0, 0.3, near)) * (calm ? 0 : 1);
      birdBody.visible = birdWings.visible = out > 0.01;
      if (birdBody.visible) {
        if (!still) flock += dt * 0.21;
        for (let i = 0; i < BIRDS; i++) {
          const lag = flock - [0, 0.085, 0.1][i], lift = 1.5 + [0, 0.035, -0.03][i] + (still ? 0 : Math.sin(t * 0.9 + i * 2) * 0.018), side = [0, 0.09, -0.1][i];
          c.set(Math.cos(lag), 0, Math.sin(lag)).applyAxisAngle(FRONT, 0.9).applyAxisAngle(UP, 0.7);
          a.set(-Math.sin(lag), 0, Math.cos(lag)).applyAxisAngle(FRONT, 0.9).applyAxisAngle(UP, 0.7);
          const way = a.clone(), up = c.clone(); c.addScaledVector(b.crossVectors(up, way), side).normalize().multiplyScalar(lift);
          // Bate as asas um pouco e plana um pouco.
          const glide = smooth(-0.3, 0.5, Math.sin(t * 0.8 + i * 1.3)), fold = still ? 0.12 : mix(0.16, Math.sin(t * 11 + i * 1.9) * 0.7 + 0.1, glide);
          place(birdBody, birdWings, i, c, up, way, 1.4 * out, fold);
        }
        birdBody.instanceMatrix.needsUpdate = birdWings.instanceMatrix.needsUpdate = true;
      }

      // ---------- vaga-lumes: de noite, e onde a saudade escureceu o dia ----------
      const show = flies.material.uniforms.uShow; show.value += ((night ? 1 : smooth(0.5, 0.95, 1 - home) * 0.8) - show.value) * Math.min(1, still ? 1 : dt * 3); flies.visible = show.value > 0.02;

      // ---------- presente no céu ----------
      grown = clamp01(grown + (today ? 1 : -1) * k / 2.4); shown = clamp01(shown + (today ? 1 : -1) * k / 1.2);
      dawn = clamp01(dawn + ((night ? 1 : 0) * (today ? 1 : 0) - dawn) * Math.min(1, still ? 1 : dt * 1.3));
      const low = smooth(0.42, 0.8, home);
      bow.material.uniforms.uGrow.value = still ? 1 : grown; bow.material.uniforms.uShow.value = shown * low * (night ? 0 : 1); bow.visible = !night && shown > 0.01;
      aurora.material.uniforms.uShow.value = dawn * low; aurora.visible = dawn > 0.01;

      // ---------- estrela cadente: de vez em quando, no céu escuro ----------
      if (!still && !calm) {
        if (shot) {
          shot.t += dt / 1.15; const u = shot.t;
          comet.position.set(shot.x - u * 1.75 * shot.way, shot.y - u * 0.62, -1.7); comet.rotation.z = shot.way > 0 ? Math.PI + 0.34 : -0.34;
          comet.material.uniforms.uShow.value = Math.sin(clamp01(u) * Math.PI) ** 0.7;
          if (u >= 1) { shot = null; comet.visible = false; }
        } else if (dark > 0.6 && near < 0.02 && (wait -= dt) < 0) {
          wait = 16 + r() * 22; const way = r() < 0.6 ? 1 : -1; shot = { t: 0, way, x: way * (0.55 + r() * 0.5), y: 1.62 + r() * 0.42 }; comet.visible = true; onComet();
        }
      }
    },
  };
};
const tmpC = new THREE.Color(), c4 = new THREE.Quaternion();
