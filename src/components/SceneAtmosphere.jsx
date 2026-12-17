import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DEFAULT_ATMOSPHERE } from '../stores/gameStore'

const DAY_PRESETS = {
  dawn: {
    sunMult: 0.85,
    ambientMult: 0.9,
    sunPos: [24, 3.2, 8],
    warmTint: '#ffc08a',
    zenith: '#5a7eb8',
    horizon: '#ffd0a0',
    mid: '#a8c0e0',
    ground: '#3a4050'
  },
  day: {
    sunMult: 1,
    ambientMult: 1,
    sunPos: [12, 22, 10],
    warmTint: null,
    zenith: '#3d7fd4',
    horizon: '#c6e2ff',
    mid: '#6aa8e8',
    ground: '#6b8499'
  },
  dusk: {
    sunMult: 0.9,
    ambientMult: 0.65,
    // sol baixo, um pouco acima do horizonte
    sunPos: [-26, 2.4, 5],
    warmTint: '#ffb078',
    // zênite azul frio → lilás → pêssego no horizonte (sem neon)
    zenith: '#243056',
    mid: '#8a6a8e',
    horizon: '#f0a878',
    ground: '#2c2838'
  },
  night: {
    // Ainda noite, mas com fill pra leitura do mapa/tokens
    sunMult: 0.22,
    ambientMult: 0.62,
    sunPos: [8, 18, -12],
    warmTint: '#9aacff',
    zenith: '#0a1024',
    mid: '#152040',
    horizon: '#2a3a5c',
    ground: '#0c1018'
  }
}

const WEATHER_PRESETS = {
  clear: { sunMult: 1, fogMult: 1, stormBlend: 0, cloudCover: 0.05 },
  cloudy: { sunMult: 0.55, fogMult: 1.35, stormBlend: 0.15, cloudCover: 0.55 },
  rain: { sunMult: 0.4, fogMult: 1.8, stormBlend: 0.45, cloudCover: 0.8 },
  storm: { sunMult: 0.25, fogMult: 2.4, stormBlend: 0.7, cloudCover: 0.95 },
  snow: { sunMult: 0.5, fogMult: 1.6, stormBlend: 0.2, cloudCover: 0.7 }
}

function mixHex(a, b, t) {
  const ca = new THREE.Color(a)
  const cb = new THREE.Color(b)
  return `#${ca.lerp(cb, Math.min(1, Math.max(0, t))).getHexString()}`
}

function darkenHex(hex, amount = 0.55) {
  const c = new THREE.Color(hex)
  c.multiplyScalar(1 - amount)
  return `#${c.getHexString()}`
}

function CameraAnchor({ children }) {
  const ref = useRef()
  const { camera } = useThree()
  useFrame(() => {
    if (!ref.current) return
    ref.current.position.copy(camera.position)
  })
  return <group ref={ref}>{children}</group>
}

/**
 * IBL leve a partir das cores do céu — props FBX (carro etc.) refletem/recebem a luz do ambiente.
 */
function SceneIBL({ zenith, mid, horizon, ground, sunDir, sunColor, intensity = 0.7 }) {
  const { gl, scene } = useThree()
  // Arrays novos a cada render rebentavam o PMREM → flash branco
  const sunKey = Array.isArray(sunDir)
    ? `${sunDir[0]},${sunDir[1]},${sunDir[2]}`
    : '0,1,0'
  const intensityKey = Number(intensity).toFixed(3)

  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    pmrem.compileEquirectangularShader()

    const envScene = new THREE.Scene()
    const skyGeo = new THREE.SphereGeometry(50, 32, 16)
    const sx = Number(String(sunKey).split(',')[0]) || 0
    const sy = Number(String(sunKey).split(',')[1]) || 1
    const sz = Number(String(sunKey).split(',')[2]) || 0
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(zenith) },
        uMid: { value: new THREE.Color(mid) },
        uHorizon: { value: new THREE.Color(horizon) },
        uGround: { value: new THREE.Color(ground) },
        uSunDir: {
          value: new THREE.Vector3(sx, sy, sz).normalize()
        },
        uSunColor: { value: new THREE.Color(sunColor) }
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vDir;
        void main() {
          vec3 dir = normalize(vDir);
          float h = dir.y;
          vec3 col = h > 0.0
            ? mix(uHorizon, mix(uMid, uZenith, smoothstep(0.0, 0.85, h)), smoothstep(0.0, 0.35, h))
            : mix(uHorizon, uGround, smoothstep(0.0, -0.7, h));
          float sun = pow(max(0.0, dot(dir, uSunDir)), 24.0);
          col += uSunColor * sun * 0.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
    const skyMesh = new THREE.Mesh(skyGeo, skyMat)
    envScene.add(skyMesh)

    const rt = pmrem.fromScene(envScene, 0.04)
    const prevEnv = scene.environment
    scene.environment = rt.texture
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = Number(intensityKey)
    }

    skyGeo.dispose()
    skyMat.dispose()
    pmrem.dispose()

    return () => {
      if (scene.environment === rt.texture) scene.environment = prevEnv || null
      rt.texture.dispose()
      rt.dispose?.()
    }
  }, [gl, scene, zenith, mid, horizon, ground, sunKey, sunColor, intensityKey])

  return null
}

const skyVertex = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(worldPos.xyz - cameraPosition);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragment = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunIntensity;
  uniform float uCloudCover;
  uniform float uNight;
  uniform float uSunset;
  uniform float uTime;
  uniform float uDeepNight;
  uniform float uMoonVis;
  uniform float uGodRay;
  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float hash3(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash3(i);
    float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  // Célula 2D esférica → estrela redonda (sem blocos)
  float starCell2D(vec2 uv, float thresh, float radius) {
    vec2 ip = floor(uv);
    vec2 f = fract(uv) - 0.5;
    float n = hash(ip);
    if (n < thresh) return 0.0;
    vec2 o = vec2(hash(ip + 19.7), hash(ip + 43.1)) - 0.5;
    float d = length(f - o * 0.55);
    float tw = 0.82 + 0.18 * sin(uTime * (1.6 + n * 2.2) + n * 35.0);
    float core = 1.0 - smoothstep(0.0, radius * 0.4, d);
    float halo = 1.0 - smoothstep(0.0, radius, d);
    return (core * 1.25 + halo * 0.3) * ((n - thresh) / max(0.001, 1.0 - thresh)) * tw;
  }

  float starField(vec3 rd, float scale, float thresh, float radius) {
    float az = atan(rd.z, rd.x);
    float el = asin(clamp(rd.y, -1.0, 1.0));
    // um único campo — o blend a/b criava faixas verticais escuras
    return starCell2D(vec2(az, el) * scale, thresh, radius);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = dir.y;

    float elev = h;
    float t1 = smoothstep(-0.08, 0.32, elev);
    float t2 = smoothstep(0.15, 0.78, elev);
    vec3 col = mix(uHorizon, uMid, t1);
    col = mix(col, uZenith, t2);

    float groundT = smoothstep(0.06, -0.35, elev);
    col = mix(col, uGround, groundT);

    // brilho atmosférico no horizonte (noite + crepúsculo); some em deep night
    float airglow = exp(-pow(elev * 3.8, 2.0));
    float glowAmt = mix(0.12, 0.55, max(uSunset, uNight * 0.55)) * (1.0 - uDeepNight * 0.95);
    col += uHorizon * airglow * glowAmt;
    if (uNight > 0.5) {
      col += vec3(0.12, 0.18, 0.38) * airglow * 0.45 * uNight * (1.0 - uDeepNight);
      col += vec3(0.05, 0.08, 0.16) * smoothstep(0.55, -0.05, elev) * 0.35 * uNight * (1.0 - uDeepNight);
    }

    float sunsetBand = exp(-pow((elev - 0.01) * 4.2, 2.0)) * uSunset;
    vec3 peach = mix(uHorizon, vec3(1.0, 0.72, 0.42), 0.35);
    col = mix(col, peach, sunsetBand * 0.38);
    float roseBand = exp(-pow((elev - 0.16) * 5.5, 2.0)) * uSunset;
    col = mix(col, mix(uMid, vec3(0.72, 0.42, 0.58), 0.4), roseBand * 0.22);

    // sol: disco pequeno + coroa suave (sem bola amarela enorme)
    vec3 sunD = normalize(uSunDir);
    float sunDot = max(dot(dir, sunD), 0.0);
    float sunAng = acos(clamp(sunDot, -1.0, 1.0));
    float sunVis = uSunIntensity * (1.0 - smoothstep(0.25, 0.75, uNight));

    float discR = mix(0.018, 0.026, uSunset);
    float disc = 1.0 - smoothstep(discR * 0.55, discR, sunAng);
    float rim = smoothstep(discR * 1.35, discR * 0.7, sunAng)
              * (1.0 - smoothstep(discR * 0.7, discR * 0.2, sunAng));
    float corona = exp(-sunAng * mix(55.0, 28.0, uSunset)) * mix(0.35, 0.7, uSunset);
    float haze = exp(-sunAng * mix(12.0, 6.5, uSunset)) * mix(0.08, 0.22, uSunset);
    float god = 0.65 + uGodRay * 1.8;

    vec3 coreCol = mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.78, 0.35), uSunset * 0.85);
    vec3 rimCol = mix(uSunColor, vec3(1.0, 0.45, 0.18), 0.55 * uSunset);
    col += coreCol * disc * mix(1.2, 1.65, uSunset) * sunVis;
    col += rimCol * rim * 0.85 * sunVis;
    col += mix(uSunColor, peach, 0.4) * (corona + haze) * sunVis * god;

    // scattering atmosférico largo no crepúsculo
    float scatter = pow(sunDot, 1.8) * uSunset * 0.14 * sunVis;
    col += mix(uHorizon, rimCol, 0.4) * scatter;

    float clouds = 0.0;

    // lua limpa + halo (uMoonVis / deep night apagam)
    if (uNight > 0.55 && uMoonVis > 0.01) {
      vec3 moonDir = normalize(uSunDir.y > 0.05 ? uSunDir : vec3(0.35, 0.7, -0.55));
      float moonAng = acos(clamp(dot(dir, moonDir), -1.0, 1.0));
      float moonR = 0.034;
      float moonDisc = 1.0 - smoothstep(moonR * 0.75, moonR, moonAng);
      float softGlow = exp(-moonAng * 32.0) * 0.42;
      float wideGlow = exp(-moonAng * 9.0) * 0.1;
      float farGlow = exp(-moonAng * 3.2) * 0.035;
      float crater = 0.08 * sin(dir.x * 55.0 + dir.y * 40.0) * sin(dir.z * 48.0);
      float limb = pow(max(0.0, 1.0 - moonAng / max(moonR, 0.001)), 0.5);
      vec3 moonCol = mix(vec3(0.7, 0.74, 0.86), vec3(0.96, 0.97, 1.0), limb);
      moonCol *= 1.0 - max(0.0, crater) * moonDisc;
      float mv = uMoonVis * uNight;
      col += moonCol * moonDisc * 1.2 * mv;
      col += vec3(0.65, 0.78, 1.0) * (softGlow + wideGlow + farGlow) * mv;
      col += vec3(0.15, 0.22, 0.4) * pow(max(dot(dir, moonDir), 0.0), 4.0) * 0.1 * mv;
    }

    if (uCloudCover > 0.08 && h > -0.02 && uNight < 0.5) {
      vec2 uv = dir.xz / max(h + 0.4, 0.05);
      uv += vec2(uTime * 0.01, uTime * 0.006);
      float n = noise(uv * 2.2) * 0.55 + noise(uv * 5.5) * 0.45;
      clouds = smoothstep(1.05 - uCloudCover, 1.0, n) * smoothstep(-0.02, 0.4, h);
      vec3 cloudCol = mix(uHorizon * 0.9, vec3(0.85, 0.82, 0.88), 0.4);
      if (uSunset > 0.3) cloudCol = mix(cloudCol, uSunColor, 0.35);
      col = mix(col, cloudCol, clouds * (0.4 + uCloudCover * 0.3));
    } else if (uCloudCover > 0.35 && uNight >= 0.5 && h > 0.0) {
      vec2 uv = dir.xz / max(h + 0.4, 0.05);
      uv += vec2(uTime * 0.008, uTime * 0.004);
      float n = noise(uv * 2.0) * 0.6 + noise(uv * 4.5) * 0.4;
      clouds = smoothstep(1.12 - uCloudCover, 1.02, n) * smoothstep(0.0, 0.35, h);
      col = mix(col, uMid * 1.45, clouds * 0.32);
    }

    // estrelas (reduzidas em deep night — foco nos spots)
    if (uNight > 0.5 && h > 0.03) {
      float skyMask = smoothstep(0.03, 0.22, h) * (1.0 - clouds * 0.85) * uNight;
      skyMask *= mix(1.0, 0.15, uDeepNight);
      float s1 = starField(dir, 52.0, 0.86, 0.045);
      float s2 = starField(dir, 28.0, 0.92, 0.06);
      float s3 = starField(dir, 14.0, 0.965, 0.09);
      col += vec3(0.82, 0.9, 1.0) * (s1 * 0.55 + s2 * 0.75) * skyMask;
      col += vec3(1.0, 0.96, 0.88) * s3 * 1.15 * skyMask;
    }

    if (uDeepNight > 0.5) {
      col *= mix(1.0, 0.08, uDeepNight);
    }


    gl_FragColor = vec4(col, 1.0);
  }
`

function SkyDome({
  zenith,
  mid,
  horizon,
  ground,
  sunDir,
  sunColor,
  sunIntensity,
  cloudCover,
  night,
  sunset,
  deepNight = 0,
  moonVis = 1,
  godRay = 0.35
}) {
  const matRef = useRef()
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(zenith) },
      uMid: { value: new THREE.Color(mid) },
      uHorizon: { value: new THREE.Color(horizon) },
      uGround: { value: new THREE.Color(ground) },
      uSunDir: { value: new THREE.Vector3(...sunDir).normalize() },
      uSunColor: { value: new THREE.Color(sunColor) },
      uSunIntensity: { value: sunIntensity },
      uCloudCover: { value: cloudCover },
      uNight: { value: night },
      uSunset: { value: sunset },
      uTime: { value: 0 },
      uDeepNight: { value: deepNight },
      uMoonVis: { value: moonVis },
      uGodRay: { value: godRay }
    }),
    []
  )

  useFrame((_, delta) => {
    const u = matRef.current?.uniforms
    if (!u) return
    u.uZenith.value.set(zenith)
    u.uMid.value.set(mid)
    u.uHorizon.value.set(horizon)
    u.uGround.value.set(ground)
    u.uSunDir.value.set(...sunDir).normalize()
    u.uSunColor.value.set(sunColor)
    u.uSunIntensity.value = sunIntensity
    u.uCloudCover.value = cloudCover
    u.uNight.value = night
    u.uSunset.value = sunset
    u.uDeepNight.value = deepNight
    u.uMoonVis.value = moonVis
    u.uGodRay.value = godRay
    u.uTime.value += delta
  })

  return (
    <mesh renderOrder={-1000} frustumCulled={false}>
      <sphereGeometry args={[800, 64, 32]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthTest={false}
        depthWrite={false}
        fog={false}
        toneMapped
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
      />
    </mesh>
  )
}

const auroraVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const auroraFragment = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    float elev = d.y;

    // Ondas contínuas em x/z (sem atan → sem costura vertical)
    float n1 = sin(d.x * 5.5 + uTime * 0.38) * cos(d.z * 4.8 - uTime * 0.28);
    float n2 = sin(d.x * 9.5 - d.z * 6.5 + uTime * 0.62);
    float n3 = cos(d.x * 3.2 + d.z * 8.0 - uTime * 0.22);
    float n4 = sin((d.x + d.z) * 7.0 + uTime * 0.45) * cos((d.x - d.z) * 5.0);

    float wave = n1 * 0.07 + n2 * 0.05 + n3 * 0.04;
    float band = smoothstep(0.06, 0.32, elev + wave)
               * (1.0 - smoothstep(0.38, 0.88, elev + wave * 0.55));

    float curtains = 0.4 + 0.6 * pow(abs(n1 * 0.55 + n2 * 0.45), 0.75);
    curtains *= 0.65 + 0.35 * abs(n4);
    float shimmer = 0.72 + 0.28 * sin(uTime * 1.35 + d.x * 9.0 + d.z * 7.0);

    float t = 0.5 + 0.5 * n3;
    vec3 col = mix(uColorA, uColorB, clamp(t, 0.0, 1.0));
    col = mix(col, uColorA * 1.15, abs(n2) * 0.25);

    // some suave no horizonte (sem corte de hemisfério)
    float bottomFade = smoothstep(-0.02, 0.18, elev);
    float topFade = 1.0 - smoothstep(0.82, 0.98, elev);
    float alpha = band * curtains * shimmer * uIntensity * 0.95 * bottomFade * topFade;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(col, alpha);
  }
`

function AuroraDome({ colorA, colorB, intensity }) {
  const matRef = useRef()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: intensity },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) }
    }),
    []
  )

  useFrame((_, delta) => {
    if (!matRef.current) return
    matRef.current.uniforms.uTime.value += delta
    matRef.current.uniforms.uIntensity.value = intensity
    matRef.current.uniforms.uColorA.value.set(colorA)
    matRef.current.uniforms.uColorB.value.set(colorB)
  })

  return (
    <mesh renderOrder={-5} frustumCulled={false} scale={[1, 1.05, 1]}>
      {/* esfera quase completa — fade por shader, sem borda de malha */}
      <sphereGeometry args={[150, 64, 48]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
        fog={false}
        vertexShader={auroraVertex}
        fragmentShader={auroraFragment}
        uniforms={uniforms}
      />
    </mesh>
  )
}

function makeRainTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  const grad = ctx.createLinearGradient(16, 0, 16, 128)
  grad.addColorStop(0, 'rgba(200,220,255,0)')
  grad.addColorStop(0.2, 'rgba(200,220,255,0.35)')
  grad.addColorStop(0.55, 'rgba(230,240,255,0.95)')
  grad.addColorStop(1, 'rgba(180,200,230,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.ellipse(16, 64, 3.5, 58, 0, 0, Math.PI * 2)
  ctx.fill()
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

function makeSnowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  const cx = 64
  const cy = 64
  // glow soft
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 58)
  glow.addColorStop(0, 'rgba(255,255,255,1)')
  glow.addColorStop(0.25, 'rgba(235,245,255,0.85)')
  glow.addColorStop(0.55, 'rgba(200,220,255,0.25)')
  glow.addColorStop(1, 'rgba(180,200,230,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 128, 128)
  // crystal arms
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36)
    ctx.stroke()
    const bx = cx + Math.cos(a) * 22
    const by = cy + Math.sin(a) * 22
    ctx.beginPath()
    ctx.moveTo(bx, by)
    ctx.lineTo(bx + Math.cos(a + 0.7) * 10, by + Math.sin(a + 0.7) * 10)
    ctx.moveTo(bx, by)
    ctx.lineTo(bx + Math.cos(a - 0.7) * 10, by + Math.sin(a - 0.7) * 10)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

let cachedRainTex = null
let cachedSnowTex = null
function getRainTexture() {
  if (!cachedRainTex) cachedRainTex = makeRainTexture()
  return cachedRainTex
}
function getSnowTexture() {
  if (!cachedSnowTex) cachedSnowTex = makeSnowTexture()
  return cachedSnowTex
}

function WeatherParticles({ mode, stormColor, intensity }) {
  const pointsRef = useRef()
  const amount = Math.max(0, Math.min(1, intensity ?? 0.5))
  const isSnow = mode === 'snow'
  const isStorm = mode === 'storm'

  // Densidade sobe de verdade com o slider (não só velocidade)
  const baseCount = isSnow ? 2200 : isStorm ? 4500 : 3200
  const count = Math.max(
    80,
    Math.floor(baseCount * (0.08 + amount * amount * 0.92))
  )

  const spread = isSnow ? 48 : 55
  const height = isSnow ? 32 : 36

  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const vel = new Float32Array(count)
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * spread
      pos[i * 3 + 1] = Math.random() * height
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread
      if (isSnow) {
        vel[i] = 0.6 + Math.random() * (1.2 + amount * 2.5)
      } else {
        vel[i] = 10 + Math.random() * (8 + amount * 22)
      }
    }
    return { positions: pos, velocities: vel }
  }, [count, isSnow, amount, spread, height])

  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return g
  }, [positions])

  const map = useMemo(() => (isSnow ? getSnowTexture() : getRainTexture()), [isSnow])

  useFrame((_, delta) => {
    const pts = pointsRef.current
    if (!pts) return
    const arr = pts.geometry.attributes.position.array
    const wind = isSnow ? 1.4 + amount * 1.8 : 2.2 + amount * 4
    const speedBoost = isSnow
      ? 0.7 + amount * 1.1
      : 0.85 + amount * 1.6
    const tilt = isSnow ? 0 : amount * 3.5
    for (let i = 0; i < count; i += 1) {
      arr[i * 3 + 1] -= velocities[i] * speedBoost * delta
      arr[i * 3] += (Math.sin(arr[i * 3 + 1] * 0.35 + i) * wind - tilt) * delta
      if (!isSnow) {
        arr[i * 3 + 2] += Math.cos(i * 0.2) * wind * 0.25 * delta
      }
      if (arr[i * 3 + 1] < -3) {
        arr[i * 3] = (Math.random() - 0.5) * spread
        arr[i * 3 + 1] = height * 0.55 + Math.random() * height * 0.55
        arr[i * 3 + 2] = (Math.random() - 0.5) * spread
      }
    }
    pts.geometry.attributes.position.needsUpdate = true
  })

  const color = isSnow ? '#ffffff' : (stormColor || '#b8c8dc')
  const particleSize = isSnow
    ? 0.22 + amount * 0.45
    : 0.35 + amount * 0.95
  const opacity = isSnow
    ? 0.55 + amount * 0.4
    : 0.4 + amount * 0.55

  return (
    <points ref={pointsRef} geometry={geom} frustumCulled={false}>
      <pointsMaterial
        map={map}
        color={color}
        size={particleSize}
        sizeAttenuation
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={isSnow ? THREE.NormalBlending : THREE.AdditiveBlending}
        alphaTest={0.02}
        fog
      />
    </points>
  )
}

function buildLightningPath(start, end, generations = 4) {
  let points = [start.clone(), end.clone()]
  let offset = start.distanceTo(end) * 0.28
  for (let g = 0; g < generations; g += 1) {
    const next = []
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i]
      const b = points[i + 1]
      const mid = a.clone().add(b).multiplyScalar(0.5)
      mid.x += (Math.random() - 0.5) * offset
      mid.y += (Math.random() - 0.5) * offset * 0.35
      mid.z += (Math.random() - 0.5) * offset
      next.push(a, mid)
    }
    next.push(points[points.length - 1])
    points = next
    offset *= 0.5
  }
  return points
}

function LightningFX({ enabled, intensity, stormColor }) {
  const lightRef = useRef()
  const ambientFlashRef = useRef()
  const boltRef = useRef()
  const nextFlash = useRef(0.4 + Math.random() * 1.2)
  const flashLeft = useRef(0)
  const boltVisible = useRef(0)

  const boltLine = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    const maxPts = 64
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(maxPts * 3), 3)
    )
    geometry.setDrawRange(0, 0)
    geometry.userData.maxPts = maxPts

    const material = new THREE.LineBasicMaterial({
      color: stormColor || '#eaf2ff',
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })

    const line = new THREE.Line(geometry, material)
    line.frustumCulled = false
    line.visible = false
    return line
  }, [])

  useEffect(() => {
    const mat = boltLine.material
    if (mat) mat.color.set(stormColor || '#eaf2ff')
  }, [boltLine, stormColor])

  useEffect(() => {
    return () => {
      boltLine.geometry?.dispose?.()
      boltLine.material?.dispose?.()
    }
  }, [boltLine])

  const spawnBolt = () => {
    const start = new THREE.Vector3(
      (Math.random() - 0.5) * 50,
      22 + Math.random() * 14,
      (Math.random() - 0.5) * 50
    )
    const end = new THREE.Vector3(
      start.x + (Math.random() - 0.5) * 18,
      -2 + Math.random() * 6,
      start.z + (Math.random() - 0.5) * 18
    )
    const path = buildLightningPath(start, end, 5)
    const geometry = boltLine.geometry
    const attr = geometry.attributes.position
    const maxPts = geometry.userData.maxPts
    const n = Math.min(path.length, maxPts)
    for (let i = 0; i < n; i += 1) {
      attr.setXYZ(i, path[i].x, path[i].y, path[i].z)
    }
    attr.needsUpdate = true
    geometry.setDrawRange(0, n)
    geometry.computeBoundingSphere()
    if (lightRef.current) {
      lightRef.current.position.copy(path[Math.floor(n * 0.35)])
    }
  }

  useFrame((_, delta) => {
    const light = lightRef.current
    const amb = ambientFlashRef.current
    const bolt = boltRef.current || boltLine
    if (!light || !amb) return

    if (!enabled) {
      light.intensity = 0
      amb.intensity = 0
      bolt.visible = false
      return
    }

    const power = Math.max(0.15, intensity || 0.5)

    if (flashLeft.current > 0) {
      flashLeft.current -= delta
      boltVisible.current -= delta
      const flicker = 0.55 + Math.random() * 0.9
      light.intensity = flicker * power * 55
      amb.intensity = flicker * power * 2.8
      bolt.visible = boltVisible.current > 0
      // micro-rajadas no mesmo flash
      if (Math.random() < 0.12 * power) {
        light.intensity *= 1.6
        amb.intensity *= 1.4
      }
      if (flashLeft.current <= 0) {
        light.intensity = 0
        amb.intensity = 0
        bolt.visible = false
        // quanto maior a intensidade, mais raios por segundo
        nextFlash.current = (0.15 + Math.random() * (1.8 - power * 1.4)) / (0.35 + power * 1.8)
      }
      return
    }

    nextFlash.current -= delta
    if (nextFlash.current <= 0) {
      spawnBolt()
      flashLeft.current = 0.07 + Math.random() * 0.14 + power * 0.08
      boltVisible.current = flashLeft.current * (0.7 + Math.random() * 0.5)
      // rajada: vários raios seguidos
      if (Math.random() < 0.25 + power * 0.55) {
        flashLeft.current += 0.1 + Math.random() * 0.2
      }
      if (Math.random() < power * 0.45) {
        // segundo raio quase imediato
        nextFlash.current = 0.05 + Math.random() * 0.12
      }
    }
  })

  return (
    <>
      <pointLight
        ref={lightRef}
        color="#e8f2ff"
        intensity={0}
        distance={120}
        decay={1.6}
      />
      <ambientLight ref={ambientFlashRef} color="#cfdfff" intensity={0} />
      <primitive ref={boltRef} object={boltLine} />
    </>
  )
}

function SceneFog({ enabled, color, density }) {
  const { scene } = useThree()

  useEffect(() => {
    if (!enabled) {
      scene.fog = null
      return undefined
    }
    scene.fog = new THREE.FogExp2(color, density)
    return () => {
      scene.fog = null
    }
  }, [scene, enabled, color, density])

  return null
}

function SceneExposure({ exposure = 1 }) {
  const { gl } = useThree()
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = Math.min(1.5, Math.max(0.25, Number(exposure) || 1))
  }, [gl, exposure])
  return null
}

function makeSmokeTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30)
  g.addColorStop(0, 'rgba(255,255,255,0.55)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.18)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

let cachedSmokeTex = null
function getSmokeTexture() {
  if (!cachedSmokeTex) cachedSmokeTex = makeSmokeTexture()
  return cachedSmokeTex
}

/**
 * Fumaça lenta no mundo — “volume” barato perto dos focos.
 */
function SmokeParticles({ intensity = 0.45, color = '#a8b0bc', lights = [] }) {
  const pointsRef = useRef()
  const amount = Math.max(0.05, Math.min(1, intensity))
  const count = Math.floor(280 + amount * 720)
  const spread = 42
  const height = 14

  const tint = useMemo(() => {
    const spots = (lights || []).filter(
      (l) => l && (l.type === 'spot' || l.type === 'point') && (l.intensity || 0) > 0.05
    )
    if (!spots.length) return color
    const c = new THREE.Color(color)
    const mix = new THREE.Color(spots[0].color || '#ffc080')
    return `#${c.lerp(mix, 0.45).getHexString()}`
  }, [color, lights])

  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const vel = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * spread
      pos[i * 3 + 1] = Math.random() * height
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread
      vel[i * 3] = (Math.random() - 0.5) * 0.35
      vel[i * 3 + 1] = 0.15 + Math.random() * 0.45
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.35
    }
    return { positions: pos, velocities: vel }
  }, [count, spread, height])

  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return g
  }, [positions])

  const map = useMemo(() => getSmokeTexture(), [])

  useFrame((_, delta) => {
    const pts = pointsRef.current
    if (!pts) return
    const arr = pts.geometry.attributes.position.array
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] += velocities[i * 3] * delta
      arr[i * 3 + 1] += velocities[i * 3 + 1] * amount * delta
      arr[i * 3 + 2] += velocities[i * 3 + 2] * delta
      if (arr[i * 3 + 1] > height) {
        arr[i * 3] = (Math.random() - 0.5) * spread
        arr[i * 3 + 1] = 0
        arr[i * 3 + 2] = (Math.random() - 0.5) * spread
      }
    }
    pts.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={pointsRef} geometry={geom} frustumCulled={false} position={[0, 0.4, 0]}>
      <pointsMaterial
        map={map}
        color={tint}
        size={1.1 + amount * 2.2}
        sizeAttenuation
        transparent
        opacity={0.12 + amount * 0.28}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        alphaTest={0.01}
        fog
      />
    </points>
  )
}

function SpotLightWithTarget({ light }) {
  const lightRef = useRef(null)
  const targetRef = useRef(null)
  const pos = light.position || { x: 0, y: 5, z: 0 }
  const target = light.target || { x: pos.x ?? 0, y: 0, z: pos.z ?? 0 }
  const intensity = Math.max(0, Number(light.intensity) || 0)

  useLayoutEffect(() => {
    const spot = lightRef.current
    const aim = targetRef.current
    if (!spot || !aim) return undefined
    spot.target = aim
    // Garante que o alvo está na cena (matrixWorld atualiza)
    if (aim.parent == null && spot.parent) {
      spot.parent.add(aim)
    }
    return undefined
  }, [light.id, target.x, target.y, target.z])

  return (
    <>
      <spotLight
        ref={lightRef}
        position={[pos.x ?? 0, pos.y ?? 5, pos.z ?? 0]}
        intensity={intensity}
        color={light.color || '#ffd9a8'}
        distance={Math.max(2, Number(light.distance) || 28)}
        angle={Math.max(0.05, Number(light.angle) || 0.45)}
        penumbra={Math.min(1, Math.max(0, Number(light.penumbra) || 0.45))}
        decay={2}
        castShadow={Boolean(light.castShadow)}
      />
      <object3D
        ref={targetRef}
        position={[target.x ?? 0, target.y ?? 0, target.z ?? 0]}
      />
    </>
  )
}

function SceneFocusLights({ lights }) {
  const list = Array.isArray(lights) ? lights.slice(0, 5) : []
  return (
    <>
      {list.map((light) => {
        if (!light?.id) return null
        const pos = light.position || { x: 0, y: 4, z: 0 }
        const color = light.color || '#ffd9a8'
        const intensity = Math.max(0, Number(light.intensity) || 0)
        if (light.type === 'directional') {
          return (
            <directionalLight
              key={light.id}
              position={[pos.x ?? 0, pos.y ?? 8, pos.z ?? 4]}
              intensity={intensity}
              color={color}
              castShadow={Boolean(light.castShadow)}
            />
          )
        }
        if (light.type === 'spot') {
          return <SpotLightWithTarget key={light.id} light={light} />
        }
        return (
          <pointLight
            key={light.id}
            position={[pos.x ?? 0, pos.y ?? 3, pos.z ?? 0]}
            intensity={intensity}
            color={color}
            distance={Math.max(2, Number(light.distance) || 22)}
            decay={2}
            castShadow={Boolean(light.castShadow)}
          />
        )
      })}
    </>
  )
}



/**
 * Aplica céu, névoa, luzes, clima e aurora a partir de map.atmosphere.
 */
export function SceneAtmosphere({ atmosphere }) {
  const cfg = useMemo(
    () => ({ ...DEFAULT_ATMOSPHERE, ...(atmosphere || {}) }),
    [atmosphere]
  )

  const day = DAY_PRESETS[cfg.dayState] || DAY_PRESETS.day
  const weather = WEATHER_PRESETS[cfg.weather] || WEATHER_PRESETS.clear

  const ambientIntensity = cfg.ambientIntensity * day.ambientMult
  const sunIntensity = cfg.sunIntensity * day.sunMult * weather.sunMult

  const isDusk = cfg.dayState === 'dusk'
  const isDawn = cfg.dayState === 'dawn'
  const isNight = cfg.dayState === 'night'
  const deepNight = isNight && Boolean(cfg.deepNight)

  const nightDarkness = Math.min(1, Math.max(0, Number(cfg.nightDarkness) || 0))
  const moonIntensity = Math.max(0, Number(cfg.moonIntensity) || 0)
  const fillLight = Math.min(
    1,
    Math.max(0, cfg.fillLight === undefined || cfg.fillLight === null ? (deepNight ? 0 : 1) : Number(cfg.fillLight))
  )
  const iblStrength = Math.min(
    2,
    Math.max(0, cfg.iblStrength === undefined || cfg.iblStrength === null ? 1 : Number(cfg.iblStrength))
  )
  const exposure = Math.min(
    1.5,
    Math.max(0.25, cfg.exposure === undefined || cfg.exposure === null ? 1 : Number(cfg.exposure))
  )
  const godRaySky = Math.min(
    1,
    Math.max(0, cfg.godRaySky === undefined || cfg.godRaySky === null ? 0.35 : Number(cfg.godRaySky))
  )

  // deepNight: nightLift pode ir a 0; senão piso antigo ~0.12
  const nightLift = isNight
    ? deepNight
      ? (1 - nightDarkness) * fillLight
      : (1 - nightDarkness * 0.88) * fillLight
    : 1

  const darkAmt = deepNight ? Math.min(1, nightDarkness * 0.92 + 0.35) : nightDarkness * 0.55

  // Paleta do estado do dia + skyColor do usuário (presets atualizam os dois)
  const skyZenith = isNight
    ? darkenHex(mixHex(day.zenith, cfg.skyColor, 0.22), darkAmt)
    : isDusk || isDawn
      ? mixHex(day.zenith, cfg.skyColor, 0.18)
      : mixHex(day.zenith, cfg.skyColor, 0.55)
  const skyMid = weather.stormBlend > 0
    ? mixHex(day.mid, cfg.stormColor, weather.stormBlend * 0.45)
    : isNight
      ? darkenHex(mixHex(day.mid, cfg.skyColor, 0.28), darkAmt * 0.9)
      : isDusk || isDawn
        ? mixHex(day.mid, cfg.skyColor, 0.25)
        : mixHex(day.mid, cfg.skyColor, 0.2)
  const skyHorizon = weather.stormBlend > 0
    ? mixHex(day.horizon, cfg.stormColor, weather.stormBlend * 0.35)
    : isNight
      ? darkenHex(mixHex(day.horizon, cfg.skyColor, 0.2), darkAmt * 0.85)
      : isDusk || isDawn
        ? mixHex(day.horizon, cfg.skyColor, 0.55)
        : mixHex(day.horizon, cfg.skyColor, 0.15)
  const skyGround = weather.stormBlend > 0
    ? mixHex(day.ground, cfg.stormColor, weather.stormBlend * 0.4)
    : isNight
      ? darkenHex(day.ground, Math.min(1, darkAmt + 0.15))
      : day.ground

  const bgColor = deepNight ? darkenHex(skyZenith, 0.75) : skyZenith

  const fogColor =
    weather.stormBlend > 0
      ? mixHex(cfg.fogColor, cfg.stormColor, weather.stormBlend)
      : isNight
        ? darkenHex(cfg.fogColor || '#243048', deepNight ? 0.7 : nightDarkness * 0.5)
        : isDusk
          ? mixHex(cfg.fogColor, skyHorizon, 0.35)
          : cfg.fogColor

  const precipBoost =
    cfg.weather === 'snow'
      ? cfg.snowIntensity
      : cfg.weather === 'rain' || cfg.weather === 'storm'
        ? cfg.rainIntensity
        : 0

  const fogDensity =
    (isNight
      ? cfg.fogDensity * (1 + nightDarkness * 0.65)
      : cfg.fogDensity) *
    weather.fogMult *
    (1 + precipBoost * 0.85)

  const hemiSky = isNight
    ? darkenHex('#8a9ccc', deepNight ? 0.85 : nightDarkness * 0.45)
    : day.warmTint
      ? mixHex(cfg.ambientTone, day.warmTint, isDusk ? 0.45 : 0.35)
      : cfg.ambientTone
  const hemiGround = darkenHex(
    isNight ? '#5a6680' : cfg.ambientTone,
    isNight ? (deepNight ? 0.9 : 0.55 + nightDarkness * 0.25) : 0.55
  )

  const nightAmbient = ambientIntensity * nightLift
  const nightHemi = 0.85 * day.ambientMult * nightLift
  const nightMoon =
    moonIntensity * (0.55 + (1 - nightDarkness) * 0.45) * (deepNight ? 1 : nightLift || 1)

  const nightFactor = isNight ? 1 : 0
  const sunsetFactor = isDusk ? 1 : isDawn ? 0.65 : 0
  const deepNightFactor = deepNight ? Math.min(1, 0.55 + nightDarkness * 0.45) : 0
  const moonVis = isNight
    ? Math.min(1, moonIntensity / 1.2) * (1 - deepNightFactor * 0.95)
    : 0

  const showRain = cfg.weather === 'rain' || cfg.weather === 'storm'
  const showSnow = cfg.weather === 'snow'
  const isStorm = cfg.weather === 'storm'
  const rainAmount = isStorm
    ? Math.min(1, cfg.rainIntensity * 1.1 + 0.25)
    : cfg.rainIntensity
  const showLightning =
    cfg.lightningEnabled && (isStorm || (cfg.weather === 'rain' && cfg.rainIntensity > 0.55))
  const lightningPower = isStorm
    ? Math.min(1, cfg.lightningIntensity * 1.15 + 0.15)
    : cfg.lightningIntensity
  const heavyRain = showRain && rainAmount > 0.55

  const keySunColor = isNight
    ? cfg.moonColor || '#b4c4ff'
    : cfg.sunColor ||
      (isDusk ? '#ff9a50' : isDawn ? '#ffe0b0' : day.warmTint || '#fff6d6')

  const skySunColor = isNight
    ? cfg.moonColor || '#b4c4ff'
    : isDusk
      ? '#ff9a50'
      : isDawn
        ? '#ffe0b0'
        : cfg.sunColor || day.warmTint || '#fff6d6'

  const dirColor = isNight
    ? cfg.moonColor || '#b4c4ff'
    : cfg.sunColor || day.warmTint || '#ffffff'

  const hemiDay = 0.55 * day.ambientMult
  const iblBase = isNight ? 0.35 * nightLift : 0.75
  const sceneLights = Array.isArray(cfg.lights) ? cfg.lights : []

  return (
    <>
      <SceneExposure exposure={exposure} />
      <color attach="background" args={[bgColor]} />
      <SceneFog enabled={cfg.fogEnabled} color={fogColor} density={fogDensity} />

      <hemisphereLight
        color={hemiSky}
        groundColor={hemiGround}
        intensity={isNight ? nightHemi : hemiDay}
      />
      <ambientLight
        intensity={isNight ? nightAmbient : ambientIntensity}
        color={
          isNight
            ? darkenHex(
                mixHex(cfg.ambientTone, '#a8b8e8', 0.35),
                deepNight ? 0.75 : nightDarkness * 0.35
              )
            : cfg.ambientTone
        }
      />
      <directionalLight
        position={day.sunPos}
        intensity={
          isNight ? nightMoon : sunIntensity * (1 - precipBoost * 0.35)
        }
        castShadow={!isNight}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={250}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-bias={-0.0002}
        color={dirColor}
      />

      <SceneFocusLights lights={sceneLights} />

      <SceneIBL
        zenith={skyZenith}
        mid={skyMid}
        horizon={skyHorizon}
        ground={skyGround}
        sunDir={day.sunPos}
        sunColor={keySunColor}
        intensity={iblBase * iblStrength}
      />

      {cfg.smokeEnabled && (
        <SmokeParticles
          intensity={cfg.smokeIntensity}
          color={cfg.smokeColor}
          lights={sceneLights}
        />
      )}

      <CameraAnchor>
        <SkyDome
          key={`sky-${cfg.dayState}-${cfg.skyPreset || 'custom'}-${cfg.presetTick || 0}`}
          zenith={skyZenith}
          mid={skyMid}
          horizon={skyHorizon}
          ground={skyGround}
          sunDir={day.sunPos}
          sunColor={skySunColor}
          sunIntensity={
            isNight
              ? 0
              : Math.min(1.35, sunIntensity * (isDusk || isDawn ? 1.1 : 1))
          }
          cloudCover={
            isNight && cfg.weather === 'clear'
              ? 0
              : Math.min(1, weather.cloudCover + precipBoost * 0.25)
          }
          night={nightFactor}
          sunset={sunsetFactor}
          deepNight={deepNightFactor}
          moonVis={moonVis}
          godRay={godRaySky}
        />

        {cfg.auroraEnabled && !deepNight && (
          <AuroraDome
            colorA={cfg.auroraColorA}
            colorB={cfg.auroraColorB}
            intensity={cfg.auroraIntensity * (cfg.dayState === 'night' ? 1.25 : 0.75)}
          />
        )}

        {showRain && (
          <WeatherParticles
            mode={isStorm ? 'storm' : 'rain'}
            stormColor={cfg.stormColor}
            intensity={rainAmount}
          />
        )}
        {heavyRain && (
          <WeatherParticles
            mode={isStorm ? 'storm' : 'rain'}
            stormColor={cfg.stormColor}
            intensity={Math.min(1, rainAmount * 0.85)}
          />
        )}
        {showSnow && (
          <WeatherParticles
            mode="snow"
            stormColor={cfg.stormColor}
            intensity={cfg.snowIntensity}
          />
        )}

        <LightningFX
          enabled={showLightning && !deepNight}
          intensity={lightningPower}
          stormColor={cfg.stormColor}
        />
      </CameraAnchor>
    </>
  )
}


export default SceneAtmosphere
