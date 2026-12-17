import * as THREE from './vendor/three.module.min.js';

const R_OUT = 1.72;
const R_IN = 0.96;
const PLATE_GAP = 0.11;
const PLATE_THICK = 0.095;
const HALF_Z = PLATE_GAP * 0.5 + PLATE_THICK; // 0.15

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

// Deterministic pseudo-random helper for consistent procedural rotor wear
function makePrng(seed = 157) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createDiscTextures(size = 1024) {
  const scale = size / 1024;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2;
  const rand = makePrng(430157);

  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return [c, c.getContext('2d')];
  };

  const [rustC, rustCtx] = makeCanvas();
  const [mirrorC, mirrorCtx] = makeCanvas();
  const [roughRustC, roughRustCtx] = makeCanvas();
  const [roughMirrorC, roughMirrorCtx] = makeCanvas();
  const [bumpC, bumpCtx] = makeCanvas();

  // Matte weathered iron base coats
  rustCtx.fillStyle = '#4c3c34';
  rustCtx.fillRect(0, 0, size, size);

  mirrorCtx.fillStyle = '#d8dee6';
  mirrorCtx.fillRect(0, 0, size, size);

  roughRustCtx.fillStyle = '#e2e2e2';
  roughRustCtx.fillRect(0, 0, size, size);

  roughMirrorCtx.fillStyle = '#2c2c2c';
  roughMirrorCtx.fillRect(0, 0, size, size);

  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  // Fine concentric CNC lathe grooves on mirror surface + rough variations
  const innerPx = (R_IN / R_OUT) * maxR * 0.92;
  for (let r = innerPx; r < maxR; r += 1.35 * scale) {
    const band = Math.sin((r / scale) * 0.52) * 0.5 + 0.5;
    const tone = Math.round(206 + band * 30 + (rand() - 0.5) * 12);
    mirrorCtx.strokeStyle = `rgb(${tone}, ${tone + 3}, ${tone + 7})`;
    mirrorCtx.lineWidth = Math.max(0.8, 1.2 * scale);
    mirrorCtx.beginPath();
    mirrorCtx.arc(cx, cy, r, 0, Math.PI * 2);
    mirrorCtx.stroke();

    const rVal = Math.round(32 + band * 20 + rand() * 12);
    roughMirrorCtx.strokeStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
    roughMirrorCtx.lineWidth = Math.max(0.8, 1.2 * scale);
    roughMirrorCtx.beginPath();
    roughMirrorCtx.arc(cx, cy, r, 0, Math.PI * 2);
    roughMirrorCtx.stroke();
  }

  // Sharp concentric wear scoring + matte oxidation bands on worn rotor
  for (let r = innerPx; r < maxR; r += 2.2 * scale) {
    const deep = rand() > 0.7;
    const base = deep ? 42 + rand() * 20 : 72 + rand() * 26;
    rustCtx.strokeStyle = `rgba(${Math.round(base + 14)}, ${Math.round(base + 4)}, ${Math.round(base - 4)}, ${deep ? 0.82 : 0.45})`;
    rustCtx.lineWidth = Math.max(0.8, (deep ? 2.2 : 1.1) * scale);
    rustCtx.beginPath();
    rustCtx.arc(cx, cy, r, 0, Math.PI * 2);
    rustCtx.stroke();

    const bVal = deep ? 48 : 156;
    bumpCtx.strokeStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.52)`;
    bumpCtx.lineWidth = Math.max(0.8, (deep ? 2.2 : 1.0) * scale);
    bumpCtx.beginPath();
    bumpCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bumpCtx.stroke();
  }

  // Outer & inner corrosion crust (буртик и ржавая кромка)
  const rimGrad = rustCtx.createRadialGradient(cx, cy, maxR * 0.91, cx, cy, maxR);
  rimGrad.addColorStop(0, 'rgba(96, 52, 32, 0)');
  rimGrad.addColorStop(0.55, 'rgba(96, 52, 32, 0.72)');
  rimGrad.addColorStop(1, 'rgba(56, 30, 20, 0.96)');
  rustCtx.fillStyle = rimGrad;
  rustCtx.beginPath();
  rustCtx.arc(cx, cy, maxR, 0, Math.PI * 2);
  rustCtx.fill();

  const innerGrad = rustCtx.createRadialGradient(cx, cy, innerPx * 0.9, cx, cy, innerPx + maxR * 0.12);
  innerGrad.addColorStop(0, 'rgba(66, 40, 28, 0.92)');
  innerGrad.addColorStop(1, 'rgba(66, 40, 28, 0)');
  rustCtx.fillStyle = innerGrad;
  rustCtx.beginPath();
  rustCtx.arc(cx, cy, innerPx + maxR * 0.14, 0, Math.PI * 2);
  rustCtx.fill();

  // Crisp mottled matte corrosion grit & heat spots (avoid blurry airbrush blobs)
  const gritCount = Math.round(1800 * scale);
  const bumpDot = Math.max(2, Math.round(4 * scale));
  for (let i = 0; i < gritCount; i += 1) {
    const angle = rand() * Math.PI * 2;
    const rad = innerPx + rand() * (maxR - innerPx);
    const x = cx + Math.cos(angle) * rad;
    const y = cy + Math.sin(angle) * rad;
    const w = (3 + rand() * 14) * scale;
    const h = (2 + rand() * 7) * scale;
    const kind = rand();
    rustCtx.save();
    rustCtx.translate(x, y);
    rustCtx.rotate(angle + Math.PI / 2);
    if (kind > 0.62) {
      rustCtx.fillStyle = `rgba(${104 + Math.round(rand() * 24)}, ${54 + Math.round(rand() * 14)}, 32, 0.34)`;
    } else if (kind > 0.25) {
      rustCtx.fillStyle = 'rgba(54, 42, 36, 0.38)';
    } else {
      rustCtx.fillStyle = 'rgba(34, 30, 30, 0.42)';
    }
    rustCtx.fillRect(-w * 0.5, -h * 0.5, w, h);
    rustCtx.restore();

    const bh = rand() > 0.5 ? 182 : 76;
    bumpCtx.fillStyle = `rgba(${bh}, ${bh}, ${bh}, 0.24)`;
    bumpCtx.fillRect(x - bumpDot * 0.5, y - bumpDot * 0.5, bumpDot, bumpDot);
  }

  const toTexture = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    rustMap: toTexture(rustC, true),
    mirrorMap: toTexture(mirrorC, true),
    roughRustMap: toTexture(roughRustC, false),
    roughMirrorMap: toTexture(roughMirrorC, false),
    bumpMap: toTexture(bumpC, false),
  };
}

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1b2029);

  const panelMatTop = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const topStrip = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.5), panelMatTop);
  topStrip.position.set(0, 6.0, 2.2);
  topStrip.rotation.x = Math.PI / 2;
  envScene.add(topStrip);

  // Broad studio softbox behind camera (+Z) so front-facing mirror steel gleams silver
  const frontSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 7.5),
    new THREE.MeshBasicMaterial({ color: 0xd4dce8 })
  );
  frontSoftbox.position.set(0.8, 2.2, 8.8);
  frontSoftbox.lookAt(0, 0, 0);
  envScene.add(frontSoftbox);

  const frontKeyAccent = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 9),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  frontKeyAccent.position.set(-4.2, 1.5, 7.6);
  frontKeyAccent.lookAt(0, 0, 0);
  envScene.add(frontKeyAccent);

  const sideCool = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 9),
    new THREE.MeshBasicMaterial({ color: 0xdbe6ff })
  );
  sideCool.position.set(-7.5, 1.2, 3.2);
  sideCool.lookAt(0, 0, 0);
  envScene.add(sideCool);

  const sideWarm = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe9d6 })
  );
  sideWarm.position.set(7.2, -0.5, 3.8);
  sideWarm.lookAt(0, 0, 0);
  envScene.add(sideWarm);

  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: 0x4b5260 })
  );
  floorBounce.position.set(0, -6.5, 1);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const envTarget = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envTarget;
}

function createFrictionMaterial(textures, uniforms) {
  const mat = new THREE.MeshStandardMaterial({
    map: textures.rustMap,
    roughnessMap: textures.roughRustMap,
    bumpMap: textures.bumpMap,
    bumpScale: 0.018,
    metalness: 0.35,
    roughness: 0.85,
    envMapIntensity: 1.35,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCutRadius = uniforms.uCutRadius;
    shader.uniforms.uCutGlow = uniforms.uCutGlow;
    shader.uniforms.uMirrorMap = uniforms.uMirrorMap;
    shader.uniforms.uMirrorRoughMap = uniforms.uMirrorRoughMap;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDiscXY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDiscXY = position.xy;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vDiscXY;
uniform float uCutRadius;
uniform float uCutGlow;
uniform sampler2D uMirrorMap;
uniform sampler2D uMirrorRoughMap;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float discRNorm = length(vDiscXY) / ${R_OUT.toFixed(2)};
float discCutMask = smoothstep(uCutRadius - 0.014, uCutRadius + 0.006, discRNorm);
vec2 discMirrorUv = vDiscXY / (${(R_OUT * 2).toFixed(2)}) + 0.5;
vec4 mirrorTexel = texture2D(uMirrorMap, discMirrorUv);
diffuseColor.rgb = mix(diffuseColor.rgb, mirrorTexel.rgb, discCutMask);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
float mirrorRough = texture2D(uMirrorRoughMap, discMirrorUv).g;
roughnessFactor = mix(roughnessFactor, mirrorRough, discCutMask);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
metalnessFactor = mix(0.28, 0.94, discCutMask);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float cutEdgeGlow = exp(-pow((discRNorm - uCutRadius) * 145.0, 2.0)) * uCutGlow;
totalEmissiveRadiance += vec3(0.96, 0.36, 0.20) * cutEdgeGlow * 0.72;`
      );
  };

  mat.customProgramCacheKey = () => 'tochka-brake-disc-v1';
  return mat;
}

function buildBrakeRotor(textures, uniforms, radialSegments = 128) {
  const rotorGroup = new THREE.Group();
  const faceMat = createFrictionMaterial(textures, uniforms);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    metalness: 0.78,
    roughness: 0.42,
    envMapIntensity: 1.15,
  });

  const innerVentMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    metalness: 0.72,
    roughness: 0.56,
    envMapIntensity: 1.0,
  });

  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x2d3037,
    metalness: 0.62,
    roughness: 0.48,
    envMapIntensity: 1.15,
  });

  const hatMachinedMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2ad,
    metalness: 0.9,
    roughness: 0.24,
    envMapIntensity: 1.35,
  });

  const holeMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    metalness: 0.3,
    roughness: 0.75,
  });

  // Front & back friction plates
  const plateGeo = new THREE.RingGeometry(R_IN, R_OUT, radialSegments, 6);
  const frontFace = new THREE.Mesh(plateGeo, faceMat);
  frontFace.position.z = HALF_Z;
  rotorGroup.add(frontFace);

  const backFace = new THREE.Mesh(plateGeo, faceMat);
  backFace.position.z = -HALF_Z;
  backFace.rotation.y = Math.PI;
  rotorGroup.add(backFace);

  // Outer circumferential rims for both plates
  const rimGeo = new THREE.CylinderGeometry(R_OUT, R_OUT, PLATE_THICK, radialSegments, 1, true);
  rimGeo.rotateX(Math.PI / 2);

  const frontOuterRim = new THREE.Mesh(rimGeo, rimMat);
  frontOuterRim.position.z = PLATE_GAP * 0.5 + PLATE_THICK * 0.5;
  rotorGroup.add(frontOuterRim);

  const backOuterRim = new THREE.Mesh(rimGeo, rimMat);
  backOuterRim.position.z = -(PLATE_GAP * 0.5 + PLATE_THICK * 0.5);
  rotorGroup.add(backOuterRim);

  // Inner plate caps facing cooling gap
  const backInnerPlaneGeo = new THREE.RingGeometry(R_IN, R_OUT, Math.round(radialSegments * 0.75), 1);
  const frontVentWall = new THREE.Mesh(backInnerPlaneGeo, innerVentMat);
  frontVentWall.position.z = PLATE_GAP * 0.5;
  frontVentWall.rotation.y = Math.PI;
  rotorGroup.add(frontVentWall);

  const backVentWall = new THREE.Mesh(backInnerPlaneGeo, innerVentMat);
  backVentWall.position.z = -PLATE_GAP * 0.5;
  rotorGroup.add(backVentWall);

  // Outer subtle chamfers (torus rings catching edge highlights)
  const bevelGeo = new THREE.TorusGeometry(R_OUT - 0.008, 0.011, 10, radialSegments);
  const frontBevel = new THREE.Mesh(bevelGeo, rimMat);
  frontBevel.position.z = HALF_Z - 0.006;
  rotorGroup.add(frontBevel);

  const backBevel = new THREE.Mesh(bevelGeo, rimMat);
  backBevel.position.z = -(HALF_Z - 0.006);
  rotorGroup.add(backBevel);

  // 32 curved/angled cooling vanes visible in 3/4 and profile angles
  const vaneCount = 32;
  const vaneLength = R_OUT - R_IN - 0.08;
  const vaneGeo = new THREE.BoxGeometry(vaneLength, 0.038, PLATE_GAP + 0.012);
  const vaneMesh = new THREE.InstancedMesh(vaneGeo, innerVentMat, vaneCount);
  const dummy = new THREE.Object3D();
  const midR = (R_OUT + R_IN) * 0.5;

  for (let i = 0; i < vaneCount; i += 1) {
    const theta = (i / vaneCount) * Math.PI * 2;
    dummy.position.set(Math.cos(theta) * midR, Math.sin(theta) * midR, 0);
    dummy.rotation.set(0, 0, theta + 0.24);
    dummy.updateMatrix();
    vaneMesh.setMatrixAt(i, dummy.matrix);
  }
  vaneMesh.instanceMatrix.needsUpdate = true;
  rotorGroup.add(vaneMesh);

  // Cross-drilled perforations (3 curved spirals x 10 sectors = 30 holes)
  const spiralAngles = 10;
  const holesPerSpiral = 3;
  const totalHoles = spiralAngles * holesPerSpiral;
  const holeGeo = new THREE.CylinderGeometry(0.032, 0.032, PLATE_THICK * 2 + PLATE_GAP + 0.008, 16);
  holeGeo.rotateX(Math.PI / 2);
  const holeInstances = new THREE.InstancedMesh(holeGeo, holeMat, totalHoles);

  let idx = 0;
  for (let s = 0; s < spiralAngles; s += 1) {
    const baseAngle = (s / spiralAngles) * Math.PI * 2;
    for (let k = 0; k < holesPerSpiral; k += 1) {
      const r = lerp(R_IN + 0.14, R_OUT - 0.13, k / (holesPerSpiral - 1));
      const a = baseAngle + k * 0.11;
      dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      holeInstances.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    }
  }
  holeInstances.instanceMatrix.needsUpdate = true;
  rotorGroup.add(holeInstances);

  // Center Hat (ступица)
  const hatBarrelGeo = new THREE.CylinderGeometry(0.92, 0.96, 0.44, 64, 1, false);
  hatBarrelGeo.rotateX(Math.PI / 2);
  const hatBarrel = new THREE.Mesh(hatBarrelGeo, hatMat);
  hatBarrel.position.z = 0.08;
  rotorGroup.add(hatBarrel);

  // Machined mounting collar around lug pattern
  const collarGeo = new THREE.RingGeometry(0.42, 0.88, 64, 1);
  const collarFront = new THREE.Mesh(collarGeo, hatMachinedMat);
  collarFront.position.z = 0.302;
  rotorGroup.add(collarFront);

  // Center hub bore ring + recessed bore
  const boreRimGeo = new THREE.TorusGeometry(0.40, 0.022, 12, 48);
  const boreRim = new THREE.Mesh(boreRimGeo, hatMachinedMat);
  boreRim.position.z = 0.305;
  rotorGroup.add(boreRim);

  const boreDarkGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.50, 48);
  boreDarkGeo.rotateX(Math.PI / 2);
  const boreDark = new THREE.Mesh(boreDarkGeo, holeMat);
  boreDark.position.z = 0.07;
  rotorGroup.add(boreDark);

  // 5 Wheel Bolt Holes + chamfer rings
  const lugCount = 5;
  const lugR = 0.65;
  const lugHoleGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.52, 24);
  lugHoleGeo.rotateX(Math.PI / 2);
  const lugChamferGeo = new THREE.TorusGeometry(0.074, 0.011, 10, 28);

  for (let i = 0; i < lugCount; i += 1) {
    const a = (i / lugCount) * Math.PI * 2;
    const lx = Math.cos(a) * lugR;
    const ly = Math.sin(a) * lugR;

    const lugHole = new THREE.Mesh(lugHoleGeo, holeMat);
    lugHole.position.set(lx, ly, 0.06);
    rotorGroup.add(lugHole);

    const lugRing = new THREE.Mesh(lugChamferGeo, hatMat);
    lugRing.position.set(lx, ly, 0.305);
    rotorGroup.add(lugRing);
  }

  return rotorGroup;
}

function buildDualCutters() {
  const cuttersGroup = new THREE.Group();

  const shankMat = new THREE.MeshStandardMaterial({
    color: 0x6f7785,
    metalness: 0.86,
    roughness: 0.30,
    envMapIntensity: 1.35,
  });

  const clampMat = new THREE.MeshStandardMaterial({
    color: 0xc81e2b,
    metalness: 0.42,
    roughness: 0.32,
    envMapIntensity: 1.15,
  });

  const insertMat = new THREE.MeshStandardMaterial({
    color: 0xf0c554,
    metalness: 0.96,
    roughness: 0.16,
    envMapIntensity: 1.5,
  });

  const createSingleCutter = (sideSign) => {
    const arm = new THREE.Group();
    arm.position.set(0, sideSign > 0 ? -0.05 : 0.08, HALF_Z * sideSign + sideSign * 0.012);

    const tipGeo = new THREE.ConeGeometry(0.072, 0.15, 3);
    tipGeo.rotateZ(Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, insertMat);
    tip.position.set(0.07, 0, sideSign * 0.022);
    arm.add(tip);

    const shankGeo = new THREE.BoxGeometry(0.95, 0.125, 0.125);
    const shank = new THREE.Mesh(shankGeo, shankMat);
    shank.position.set(0.55, 0, sideSign * 0.085);
    arm.add(shank);

    const clampGeo = new THREE.BoxGeometry(0.24, 0.15, 0.08);
    const clamp = new THREE.Mesh(clampGeo, clampMat);
    clamp.position.set(0.21, 0, sideSign * 0.13);
    arm.add(clamp);

    return arm;
  };

  const frontCutter = createSingleCutter(1);
  const backCutter = createSingleCutter(-1);
  cuttersGroup.add(frontCutter);
  cuttersGroup.add(backCutter);

  const carriageMat = new THREE.MeshStandardMaterial({
    color: 0x454c58,
    metalness: 0.82,
    roughness: 0.36,
    envMapIntensity: 1.25,
  });
  const carriageGeo = new THREE.BoxGeometry(0.24, 0.24, 0.66);
  const carriage = new THREE.Mesh(carriageGeo, carriageMat);
  carriage.position.set(1.06, 0.015, 0);
  cuttersGroup.add(carriage);

  return cuttersGroup;
}

function initHero3D() {
  const heroSection = document.getElementById('hero');
  const canvas = document.getElementById('hero3dCanvas');
  const navBar = document.getElementById('top');
  const progressBar = document.getElementById('hero3dProgress');
  const beats = Array.from(document.querySelectorAll('.hero-3d__beat'));
  const bgWords = Array.from(document.querySelectorAll('.hero-3d__bg-word'));

  if (!heroSection || !canvas) return;

  const setStaticFallback = () => {
    heroSection.classList.add('is-static-fallback');
    heroSection.classList.remove('is-light');
    navBar?.classList.remove('is-dark');
    beats.forEach((b, i) => b.classList.toggle('is-active', i === 0));
    bgWords.forEach((w, i) => w.classList.toggle('is-active', i === 0));
  };

  if (prefersReducedMotion) {
    setStaticFallback();
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    setStaticFallback();
    return;
  }

  if (!renderer.getContext()) {
    renderer.dispose();
    setStaticFallback();
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0, 7.6);

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const envTarget = createStudioEnvironment(renderer);
  scene.environment = envTarget.texture;

  // Key, fill, and subtle crimson accent lighting
  const ambient = new THREE.AmbientLight(0xffffff, 0.36);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
  keyLight.position.set(4.5, 5.2, 6.4);
  scene.add(keyLight);

  const coolRim = new THREE.DirectionalLight(0xcfe0ff, 1.55);
  coolRim.position.set(-5.5, 2.4, -3.5);
  scene.add(coolRim);

  const crimsonRim = new THREE.PointLight(0xc81e2b, 2.4, 9);
  crimsonRim.position.set(2.4, -2.8, 2.2);
  scene.add(crimsonRim);

  const isMobileInit = window.innerWidth < 768;
  const textures = createDiscTextures(isMobileInit ? 512 : 1024);
  const discUniforms = {
    uCutRadius: { value: 1.08 },
    uCutGlow: { value: 0.0 },
    uMirrorMap: { value: textures.mirrorMap },
    uMirrorRoughMap: { value: textures.roughMirrorMap },
  };

  // Wrapper hierarchy: stageGroup moves/tilts with scroll & mouse; rotorGroup spins around Z
  const stageGroup = new THREE.Group();
  const rotorGroup = buildBrakeRotor(textures, discUniforms, isMobileInit ? 64 : 128);
  const cuttersGroup = buildDualCutters();
  cuttersGroup.visible = false;

  stageGroup.add(rotorGroup);
  stageGroup.add(cuttersGroup);
  scene.add(stageGroup);

  let width = 1280;
  let height = 800;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    const maxDpr = width < 768 ? 1.25 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(canvas);
  }

  // Pointer parallax on fine desktop devices
  let pointerX = 0;
  let pointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  if (finePointer) {
    window.addEventListener(
      'pointermove',
      (e) => {
        pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      },
      { passive: true }
    );
  }

  let targetProgress = 0;
  let smoothProgress = 0;
  let currentBeat = -1;
  let spinAngle = 0;
  let lastTime = performance.now();
  let isHeroVisible = true;
  let isTabVisible = !document.hidden;
  let rafId = 0;

  const computeScrollProgress = () => {
    const rect = heroSection.getBoundingClientRect();
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    targetProgress = clamp01(-rect.top / scrollable);

    // Toggle dark nav while inside Hero sticky section (except light Beat 1)
    const insideHero = rect.top <= 16 && rect.bottom > 80;
    const isLightBeat = smoothProgress >= 0.22 && smoothProgress < 0.50;
    navBar?.classList.toggle('is-dark', insideHero && !isLightBeat);
  };

  window.addEventListener('scroll', computeScrollProgress, { passive: true });

  const syncDomBeat = (p) => {
    let beatIdx = 0;
    if (p >= 0.22 && p < 0.50) beatIdx = 1;
    else if (p >= 0.50 && p < 0.80) beatIdx = 2;
    else if (p >= 0.80) beatIdx = 3;

    const isLight = beatIdx === 1;
    heroSection.classList.toggle('is-light', isLight);

    const rect = heroSection.getBoundingClientRect();
    const insideHero = rect.top <= 16 && rect.bottom > 80;
    navBar?.classList.toggle('is-dark', insideHero && !isLight);

    if (beatIdx !== currentBeat) {
      currentBeat = beatIdx;
      beats.forEach((el, idx) => {
        el.classList.toggle('is-active', idx === beatIdx);
      });
      bgWords.forEach((el, idx) => {
        el.classList.toggle('is-active', idx === beatIdx);
      });
    }

    if (progressBar) {
      progressBar.style.transform = `scaleX(${p.toFixed(4)})`;
    }
  };

  const renderFrame = (now) => {
    if (!isHeroVisible || !isTabVisible) {
      rafId = 0;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const isMobile = width < 768;
    const progressDamping = isMobile ? 3.8 : 8.5;
    smoothProgress += (targetProgress - smoothProgress) * Math.min(1, dt * progressDamping);
    smoothPointerX += (pointerX - smoothPointerX) * Math.min(1, dt * 5.0);
    smoothPointerY += (pointerY - smoothPointerY) * Math.min(1, dt * 5.0);

    const p = smoothProgress;
    const parallaxScale = 1 - smoothstep(0.18, 0.35, p) * 0.7;

    syncDomBeat(p);

    // Phase weights
    const t01 = smoothstep(0.16, 0.30, p); // Beat 0 -> Beat 1 (Zoom + Light)
    const t12 = smoothstep(0.45, 0.57, p); // Beat 1 -> Beat 2 (Lathe Machining)
    const t23 = smoothstep(0.76, 0.87, p); // Beat 2 -> Beat 3 (Final Mirror)

    // Camera distance (aspect-aware on narrow portrait phones so rotor & cutters never clip)
    const narrowScale = isMobile ? Math.max(1, 0.54 / Math.max(0.38, camera.aspect)) : 1;
    const distBase = isMobile ? 10.8 * narrowScale : 8.4;
    const distZoom = isMobile ? 7.0 * narrowScale : 4.8;
    const distCut = isMobile ? 10.8 * narrowScale : 6.7;
    const distFinal = isMobile ? 10.4 * narrowScale : 8.2;

    let camZ = lerp(distBase, distZoom, t01);
    camZ = lerp(camZ, distCut, t12);
    camZ = lerp(camZ, distFinal, t23);
    camera.position.z = camZ;

    // Stage X / Y offset (leaves room for text copy on desktop & mobile)
    const posX1 = isMobile ? 0.0 : 1.05;
    const posX2 = isMobile ? -0.44 : 0.45;
    let stageX = lerp(0, posX1, t01);
    stageX = lerp(stageX, posX2, t12);
    stageX = lerp(stageX, 0, t23);

    const posY0 = isMobile ? 0.16 : 0.06;
    const posY1 = isMobile ? 0.62 : 0.0;
    const posY2 = isMobile ? 0.64 : 0.0;
    const posY3 = isMobile ? 0.34 : 0.05;
    let stageY = lerp(posY0, posY1, t01);
    stageY = lerp(stageY, posY2, t12);
    stageY = lerp(stageY, posY3, t23);

    stageGroup.position.set(stageX, stageY, 0);

    // Stage orientation (Euler angles)
    const rotY0 = 0.48;
    const rotY1 = -0.36;
    const rotY2 = -0.92;
    const rotY3 = 0.28;
    let rotY = lerp(rotY0, rotY1, t01);
    rotY = lerp(rotY, rotY2, t12);
    rotY = lerp(rotY, rotY3, t23);

    const rotX0 = 0.22;
    const rotX1 = 0.10;
    const rotX2 = 0.20;
    const rotX3 = 0.16;
    let rotX = lerp(rotX0, rotX1, t01);
    rotX = lerp(rotX, rotX2, t12);
    rotX = lerp(rotX, rotX3, t23);

    stageGroup.rotation.set(
      rotX + smoothPointerY * 0.14 * parallaxScale,
      rotY + smoothPointerX * 0.20 * parallaxScale,
      0
    );

    // Spin speed boosts during Beat 2 machining pass
    const machiningActivity = smoothstep(0.49, 0.55, p) * (1 - smoothstep(0.79, 0.85, p));
    const spinSpeed = lerp(0.28, 3.6, machiningActivity);
    spinAngle += dt * spinSpeed;
    rotorGroup.rotation.z = spinAngle;

    // Rust -> Mirror shader progress during Beat 2 (p: 0.54 -> 0.78)
    const cutProgress = smoothstep(0.54, 0.78, p);
    const activeCutRadius = p < 0.52 ? 1.08 : p >= 0.80 ? 0.0 : lerp(1.03, 0.54, cutProgress);
    discUniforms.uCutRadius.value = activeCutRadius;
    discUniforms.uCutGlow.value = machiningActivity * (1 - smoothstep(0.76, 0.80, p));

    // Dual 3D lathe cutters slide in from right and track activeCutRadius
    const cutterEngage = smoothstep(0.48, 0.55, p) * (1 - smoothstep(0.77, 0.84, p));
    if (cutterEngage > 0.01) {
      cuttersGroup.visible = true;
      const targetTipX = clamp01(activeCutRadius / 1.0) * R_OUT;
      const parkOffsetX = (1 - cutterEngage) * 2.15;
      cuttersGroup.position.set(targetTipX + parkOffsetX, 0, 0);
    } else {
      cuttersGroup.visible = false;
    }

    // Subtle crimson accent light boost on dark machining beat
    crimsonRim.intensity = lerp(1.8, 3.2, machiningActivity);

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(renderFrame);
  };

  const startLoop = () => {
    if (!rafId && isHeroVisible && isTabVisible) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  document.addEventListener('visibilitychange', () => {
    isTabVisible = !document.hidden;
    if (isTabVisible) {
      startLoop();
    }
  });

  computeScrollProgress();
  smoothProgress = targetProgress;

  if ('IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isHeroVisible = entry.isIntersecting;
          if (isHeroVisible) {
            startLoop();
          } else {
            navBar?.classList.remove('is-dark');
          }
        });
      },
      { threshold: 0.01 }
    );
    heroObserver.observe(heroSection);
  }

  startLoop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHero3D);
} else {
  initHero3D();
}
