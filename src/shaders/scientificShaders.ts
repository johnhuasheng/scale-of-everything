import * as THREE from 'three';

const GLSL_NOISE_CHUNK = /* glsl */ `
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3D(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);

  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);

  return mix(nxy0, nxy1, f.z);
}

float fbm3D(vec3 p) {
  float val = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 5; i++) {
    val += amp * noise3D(p);
    p = p * 2.03 + vec3(13.1, 7.7, 5.3);
    amp *= 0.5;
  }
  return val;
}
`;

export function createEarthShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uSunDir: { value: new THREE.Vector3(1.0, 0.45, 0.8).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vNormalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uSunDir;

      varying vec3 vNormalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      ${GLSL_NOISE_CHUNK}

      void main() {
        vec3 p = vNormalPos;
        // Procedural multi-octave continents & mountain chains
        float cont = fbm3D(p * 2.6 + vec3(1.4, -0.8, 2.1));
        float detail = fbm3D(p * 9.5);
        float elevation = cont * 0.78 + detail * 0.22;

        float lat = abs(p.y);
        float iceCap = smoothstep(0.76, 0.90, lat + detail * 0.08);

        // Ocean vs Land colors
        vec3 deepOcean = vec3(0.02, 0.12, 0.34);
        vec3 shallowSea = vec3(0.05, 0.36, 0.58);
        vec3 lowlandGreen = vec3(0.11, 0.42, 0.18);
        vec3 desertOchre = vec3(0.62, 0.52, 0.32);
        vec3 alpineRock = vec3(0.45, 0.43, 0.41);

        float landMask = smoothstep(0.505, 0.535, elevation);
        vec3 oceanColor = mix(deepOcean, shallowSea, smoothstep(0.35, 0.505, elevation));

        float aridity = smoothstep(0.12, 0.42, abs(lat - 0.32) < 0.16 ? 0.35 : detail * 0.35);
        vec3 biome = mix(lowlandGreen, desertOchre, clamp(detail * 1.2 - lat * 0.6, 0.0, 1.0));
        biome = mix(biome, alpineRock, smoothstep(0.64, 0.76, elevation));
        biome = mix(biome, vec3(0.95, 0.97, 1.0), smoothstep(0.74, 0.83, elevation));

        vec3 surface = mix(oceanColor, biome, landMask);
        surface = mix(surface, vec3(0.94, 0.97, 1.0), iceCap);

        // Dynamic swirling cloud layer
        vec3 cloudCoord = vec3(
          p.x * cos(uTime * 0.03) - p.z * sin(uTime * 0.03),
          p.y,
          p.x * sin(uTime * 0.03) + p.z * cos(uTime * 0.03)
        );
        float clouds = smoothstep(0.54, 0.76, fbm3D(cloudCoord * 4.8 + vec3(0.0, uTime * 0.01, 0.0)));
        surface = mix(surface, vec3(0.97, 0.98, 1.0), clouds * 0.72);

        // Lighting + ocean glint + atmospheric Rayleigh Fresnel limb
        float ndl = dot(vWorldNormal, uSunDir);
        float diffuse = smoothstep(-0.18, 0.95, ndl);
        vec3 halfVec = normalize(uSunDir + vViewDir);
        float spec = pow(max(dot(vWorldNormal, halfVec), 0.0), 36.0) * (1.0 - landMask) * (1.0 - clouds) * max(ndl, 0.0);

        float fresnel = pow(1.0 - max(dot(vWorldNormal, vViewDir), 0.0), 3.2);
        vec3 rayleighRim = vec3(0.24, 0.64, 1.0) * fresnel * (0.35 + 0.65 * smoothstep(-0.3, 0.5, ndl));

        // Subtle night-side urban glow on continents
        float nightMask = smoothstep(0.08, -0.25, ndl) * landMask * (1.0 - iceCap) * (1.0 - clouds * 0.7);
        float citySpark = smoothstep(0.63, 0.75, fbm3D(p * 26.0));
        vec3 cityLights = vec3(1.0, 0.76, 0.36) * nightMask * citySpark * 0.65;

        vec3 finalColor = surface * (0.10 + 0.92 * diffuse) + vec3(0.7, 0.85, 1.0) * spec * 0.45 + rayleighRim + cityLights;
        gl_FragColor = vec4(finalColor, uOpacity);
      }
    `,
  });
}

export function createPlanetShaderMaterial(
  planetType:
    | 'moon'
    | 'mercury'
    | 'venus'
    | 'mars'
    | 'jupiter'
    | 'saturn'
    | 'uranus'
    | 'neptune'
    | 'pluto'
): THREE.ShaderMaterial {
  const modeMap: Record<string, number> = {
    moon: 0,
    mercury: 1,
    venus: 2,
    mars: 3,
    jupiter: 4,
    saturn: 5,
    uranus: 6,
    neptune: 7,
    pluto: 8,
  };

  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uMode: { value: modeMap[planetType] ?? 0 },
      uSunDir: { value: new THREE.Vector3(1.0, 0.4, 0.75).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uMode;
      uniform vec3 uSunDir;

      varying vec3 vPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      ${GLSL_NOISE_CHUNK}

      void main() {
        vec3 p = vPos;
        vec3 col = vec3(0.7);
        vec3 rimCol = vec3(0.0);

        if (uMode < 1.5) {
          // Moon (0) & Mercury (1): Cratered regolith + dark basaltic maria
          float maria = fbm3D(p * 2.4 + vec3(2.2));
          float craters = abs(fbm3D(p * 14.0) - 0.5) * 2.0;
          vec3 highland = uMode < 0.5 ? vec3(0.74, 0.75, 0.77) : vec3(0.62, 0.59, 0.56);
          vec3 mare = uMode < 0.5 ? vec3(0.34, 0.36, 0.40) : vec3(0.42, 0.39, 0.37);
          col = mix(mare, highland, smoothstep(0.42, 0.62, maria));
          col *= 0.82 + 0.28 * craters;
        } else if (uMode < 2.5) {
          // Venus (2): Swirling golden sulfuric acid clouds
          float swirl = fbm3D(vec3(p.x * 2.5 + uTime * 0.04, p.y * 5.0, p.z * 2.5));
          col = mix(vec3(0.84, 0.68, 0.38), vec3(0.98, 0.91, 0.72), swirl);
          rimCol = vec3(0.98, 0.82, 0.48) * 0.35;
        } else if (uMode < 3.5) {
          // Mars (3): Iron-oxide deserts, dark basalt regions & polar ice caps
          float terrain = fbm3D(p * 3.8 + vec3(4.0));
          col = mix(vec3(0.48, 0.21, 0.11), vec3(0.86, 0.43, 0.21), smoothstep(0.35, 0.68, terrain));
          float polar = smoothstep(0.83, 0.93, abs(p.y) + terrain * 0.05);
          col = mix(col, vec3(0.96, 0.97, 0.99), polar);
          rimCol = vec3(0.92, 0.52, 0.32) * 0.28;
        } else if (uMode < 4.5) {
          // Jupiter (4): Turbulent zonal belts + Great Red Spot
          float turb = fbm3D(vec3(p.x * 3.5 + uTime * 0.025, p.y * 9.0, p.z * 3.5));
          float bands = sin(p.y * 24.0 + turb * 3.4);
          vec3 zone = vec3(0.94, 0.87, 0.74);
          vec3 belt = vec3(0.72, 0.42, 0.24);
          vec3 ochre = vec3(0.85, 0.64, 0.38);
          col = mix(belt, zone, smoothstep(-0.5, 0.55, bands));
          col = mix(col, ochre, turb * 0.35);

          // Great Red Spot around southern tropical latitude y = -0.36
          vec2 spotDelta = vec2(atan(p.z, p.x) - 0.5, (p.y + 0.36) * 2.1);
          float spotDist = length(spotDelta);
          float spotMask = 1.0 - smoothstep(0.16, 0.31, spotDist);
          float spotSwirl = fbm3D(vec3(spotDelta * 12.0, uTime * 0.1));
          col = mix(col, mix(vec3(0.82, 0.24, 0.14), vec3(0.95, 0.48, 0.28), spotSwirl), spotMask);
          rimCol = vec3(0.95, 0.80, 0.58) * 0.22;
        } else if (uMode < 5.5) {
          // Saturn (5): Smooth golden-cream atmospheric bands
          float turb = fbm3D(vec3(p.x * 2.2, p.y * 10.0, p.z * 2.2));
          float bands = sin(p.y * 20.0 + turb * 1.5);
          col = mix(vec3(0.78, 0.66, 0.44), vec3(0.95, 0.88, 0.68), smoothstep(-0.6, 0.6, bands));
          rimCol = vec3(0.96, 0.88, 0.65) * 0.22;
        } else if (uMode < 6.5) {
          // Uranus (6): Smooth cyan methane haze
          float haze = fbm3D(p * 3.0);
          col = mix(vec3(0.36, 0.80, 0.88), vec3(0.64, 0.93, 0.96), smoothstep(-0.4, 0.6, p.y + haze * 0.2));
          rimCol = vec3(0.45, 0.92, 0.98) * 0.3;
        } else if (uMode < 7.5) {
          // Neptune (7): Rich cobalt-azure bands + high white methane cirrus
          float storm = fbm3D(vec3(p.x * 3.5 + uTime * 0.04, p.y * 8.0, p.z * 3.5));
          float bands = sin(p.y * 16.0 + storm * 2.2);
          col = mix(vec3(0.09, 0.25, 0.72), vec3(0.20, 0.48, 0.94), smoothstep(-0.5, 0.5, bands));
          float cirrus = smoothstep(0.70, 0.82, storm);
          col = mix(col, vec3(0.88, 0.95, 1.0), cirrus * 0.65);
          rimCol = vec3(0.28, 0.62, 1.0) * 0.35;
        } else {
          // Pluto (8): Tholin-rust highlands + bright Tombaugh Regio nitrogen-ice heart
          float terrain = fbm3D(p * 4.2);
          col = mix(vec3(0.42, 0.28, 0.24), vec3(0.76, 0.66, 0.58), terrain);
          float heart = 1.0 - smoothstep(0.22, 0.40, length(vec2(atan(p.z, p.x) - 0.3, p.y + 0.08)));
          col = mix(col, vec3(0.95, 0.93, 0.89), heart);
        }

        float ndl = dot(vWorldNormal, uSunDir);
        float diffuse = smoothstep(-0.22, 0.96, ndl);
        float fresnel = pow(1.0 - max(dot(vWorldNormal, vViewDir), 0.0), 3.0);

        vec3 finalCol = col * (0.12 + 0.90 * diffuse) + rimCol * fresnel;
        gl_FragColor = vec4(finalCol, uOpacity);
      }
    `,
  });
}

export function createPlanetaryRingMaterial(
  isSaturn = true
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 1 },
      uInner: { value: isSaturn ? 0.62 : 0.72 },
      uOuter: { value: isSaturn ? 1.14 : 0.93 },
      uIsSaturn: { value: isSaturn ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vLocalXY;
      void main() {
        vLocalXY = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uInner;
      uniform float uOuter;
      uniform float uIsSaturn;
      varying vec2 vLocalXY;

      void main() {
        float r = length(vLocalXY);
        if (r < uInner || r > uOuter) discard;

        float t = (r - uInner) / (uOuter - uInner);
        if (uIsSaturn > 0.5) {
          // C Ring (inner faint), B Ring (dense bright), Cassini Division (gap ~0.64-0.70), A Ring (outer)
          float cRing = smoothstep(0.0, 0.18, t) * 0.35;
          float bRing = smoothstep(0.16, 0.24, t) * (1.0 - smoothstep(0.61, 0.64, t)) * 0.92;
          float aRing = smoothstep(0.70, 0.73, t) * (1.0 - smoothstep(0.95, 1.0, t)) * 0.72;
          // Fine ringlets
          float ringlets = 0.82 + 0.18 * sin(t * 170.0) * cos(t * 63.0);
          // Encke narrow gap at t ~ 0.90
          float encke = 1.0 - 0.75 * exp(-pow((t - 0.90) / 0.012, 2.0));

          float alpha = (cRing + bRing + aRing) * ringlets * encke;
          vec3 col = mix(vec3(0.74, 0.66, 0.52), vec3(0.96, 0.90, 0.76), smoothstep(0.15, 0.55, t));
          gl_FragColor = vec4(col, alpha * uOpacity * 0.92);
        } else {
          // Narrow icy rings of Uranus
          float bands = pow(abs(sin(t * 28.0)), 6.0);
          float edge = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.9, 1.0, t));
          gl_FragColor = vec4(vec3(0.65, 0.90, 0.96), bands * edge * 0.48 * uOpacity);
        }
      }
    `,
  });
}

export function createStarShaderMaterial(tempK = 5772): THREE.ShaderMaterial {
  // Approximate blackbody palette from photospheric temperature
  let core = new THREE.Color('#fff7ed');
  let mid = new THREE.Color('#fbbf24');
  let cool = new THREE.Color('#ea580c');

  if (tempK < 3800) {
    // Red dwarf / Red supergiant (Proxima, Betelgeuse, Stephenson 2-18)
    core = new THREE.Color('#fde047');
    mid = new THREE.Color('#f97316');
    cool = new THREE.Color('#991b1b');
  } else if (tempK < 4800) {
    // Orange giant (Arcturus)
    core = new THREE.Color('#fef3c7');
    mid = new THREE.Color('#fb923c');
    cool = new THREE.Color('#c2410c');
  } else if (tempK > 9500) {
    // Blue supergiant / White dwarf (Rigel, Sirius B)
    core = new THREE.Color('#ffffff');
    mid = new THREE.Color('#93c5fd');
    cool = new THREE.Color('#2563eb');
  }

  const isCoolSupergiant = tempK < 3800 ? 1.0 : 0.0;

  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uCoreColor: { value: core },
      uMidColor: { value: mid },
      uCoolColor: { value: cool },
      uSupergiantPlume: { value: isCoolSupergiant },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSupergiantPlume;
      varying vec3 vPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      ${GLSL_NOISE_CHUNK}

      void main() {
        vec3 normP = normalize(position);
        vPos = normP;
        // Red supergiants (Betelgeuse, VY CMa, Stephenson 2-18) exhibit giant boiling convective plumes
        float plume = uSupergiantPlume * (fbm3D(normP * 3.2 + vec3(uTime * 0.12)) - 0.5) * 0.055;
        vec3 displaced = position * (1.0 + plume);
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vNormalView = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uCoreColor;
      uniform vec3 uMidColor;
      uniform vec3 uCoolColor;

      varying vec3 vPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      ${GLSL_NOISE_CHUNK}

      void main() {
        // Animated solar convection granules & active magnetic regions
        float gran1 = fbm3D(vPos * 9.5 + vec3(uTime * 0.14, -uTime * 0.11, uTime * 0.08));
        float gran2 = fbm3D(vPos * 22.0 - vec3(uTime * 0.22));
        float plasma = gran1 * 0.68 + gran2 * 0.32;

        float ndv = max(dot(vNormalView, vViewDir), 0.0);
        float limbDarkening = pow(ndv, 0.42);

        vec3 col = mix(uCoolColor, uMidColor, smoothstep(0.28, 0.62, plasma * limbDarkening + 0.18));
        col = mix(col, uCoreColor, smoothstep(0.58, 0.86, plasma * limbDarkening + 0.15));

        // Chromospheric bright rim flare
        float rim = pow(1.0 - ndv, 3.2);
        col += uMidColor * rim * 0.65;

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

export function createAccretionDiskMaterial(
  innerColor = '#fde047',
  outerColor = '#ea580c'
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uInnerColor: { value: new THREE.Color(innerColor) },
      uOuterColor: { value: new THREE.Color(outerColor) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vXY;
      void main() {
        vXY = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uInnerColor;
      uniform vec3 uOuterColor;
      varying vec2 vXY;

      ${GLSL_NOISE_CHUNK}

      void main() {
        float r = length(vXY);
        if (r < 0.52 || r > 1.85) discard;

        float angle = atan(vXY.y, vXY.x);
        // Differential Keplerian shear spiral
        float spiral = angle + 4.5 / max(r, 0.4) - uTime * 1.4;
        float plasma = fbm3D(vec3(cos(spiral) * r * 3.2, sin(spiral) * r * 3.2, r * 4.0 - uTime * 0.4));

        float radialFade = smoothstep(0.52, 0.66, r) * (1.0 - smoothstep(1.15, 1.85, r));
        // Relativistic Doppler beaming (left side brighter/bluer)
        float doppler = 0.72 + 0.42 * (-vXY.x / max(r, 0.5));

        // Sharp inner photon ring boost
        float photonRing = exp(-pow((r - 0.58) / 0.035, 2.0)) * 1.5;

        vec3 col = mix(uOuterColor, uInnerColor, smoothstep(1.5, 0.58, r));
        col *= (0.45 + 0.95 * plasma) * doppler;
        col += uInnerColor * photonRing;

        float alpha = clamp((radialFade * (0.35 + 0.75 * plasma) + photonRing * 0.8), 0.0, 1.0);
        gl_FragColor = vec4(col, alpha * uOpacity);
      }
    `,
  });
}

export function createSoftParticleMaterial(baseSize = 16.0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uOpacity: { value: 1 },
      uBaseSize: { value: baseSize },
      uScaleMultiplier: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uBaseSize;
      uniform float uScaleMultiplier;
      varying vec3 vColor;

      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(-mvPosition.z, 0.15);
        gl_PointSize = clamp((uBaseSize * aSize * uScaleMultiplier) / dist, 1.2, 42.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float glow = exp(-d * d * 3.6);
        gl_FragColor = vec4(vColor, glow * uOpacity);
      }
    `,
  });
}
