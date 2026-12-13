uniform float iTime;
uniform vec3 uLightDir;
uniform mat4 uProjectionMatrix;
uniform mat4 uInverseProjectionMatrix;
uniform mat4 uCameraWorldMatrix;

varying vec2 vUv;

// ============================================================================
// NOISE HELPER FUNCTIONS
// ============================================================================

vec2 hash2(vec2 p) {
    return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

float hash1(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// ============================================================================
// TERRAIN NOISE PATTERNS (Centered around y = 0)
// ============================================================================

// ----------------------------------------------------------------------------
// NOISE 1: ROLLING SINE WAVES (Trigonometric Ripples)
// Desmos 2D Preview: Type `y = sin(x) * cos(z)` (or in 2D: `y = sin(x) + 0.5 * sin(x * 2.3)`)
// Concept: Overlapping waves create smooth, predictable rolling hills.
// ----------------------------------------------------------------------------
float terrainSineWaves(vec2 xz) {
    float wave1 = sin(xz.x * 1.2 + iTime * 0.8) * cos(xz.y * 1.2);
    float wave2 = sin(xz.x * 2.5 - xz.y * 1.8) * 0.35;
    return (wave1 + wave2) * 0.45;
}

// ----------------------------------------------------------------------------
// NOISE 2: VORONOI CELLS (Cellular / Cracked Earth)
// Desmos 2D Preview: Type `min(abs(x - 1), abs(x + 1))` to see V-shaped ridges
// where distances to neighboring points meet!
// Concept: Scatters random seed points in a grid and measures distance to the
// nearest seed, creating bowl-like craters or sharp crystal ridges.
// ----------------------------------------------------------------------------
float terrainVoronoi(vec2 xz) {
    vec2 n = floor(xz);
    vec2 f = fract(xz);
    float minDist = 8.0;

    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash2(n + g);
            o = 0.5 + 0.5 * sin(iTime * 0.6 + 6.2831 * o); // Subtle cell pulse
            vec2 r = g + o - f;
            minDist = min(minDist, dot(r, r));
        }
    }
    return sqrt(minDist) * 1.2 - 0.6; // Centered around y = 0
}

// ----------------------------------------------------------------------------
// NOISE 3: VALUE NOISE / SMOOTH HILLS (Interpolated Grid)
// Desmos 2D Preview: Type `y = (1 - cos(pi * fract(x))) / 2` to see a smooth
// S-curve connecting flat grid points.
// Concept: Picks random heights at integer grid corners and smoothly blends
// between them using a cubic Hermite curve (smoothstep).
// ----------------------------------------------------------------------------
float valueNoise(vec2 xz) {
    vec2 i = floor(xz);
    vec2 f = fract(xz);
    vec2 u = f * f * (3.0 - 2.0 * f); // Smooth S-curve interpolation

    float a = hash1(i);
    float b = hash1(i + vec2(1.0, 0.0));
    float c = hash1(i + vec2(0.0, 1.0));
    float d = hash1(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float terrainSmoothHills(vec2 xz) {
    return valueNoise(xz * 0.8) * 1.6 - 0.8;
}

// ----------------------------------------------------------------------------
// NOISE 4: FBM / FRACTAL MOUNTAINS (Layered Octaves)
// Desmos 2D Preview: Type `y = sin(x) + 0.5*sin(2x) + 0.25*sin(4x)`
// Concept: Stacks multiple layers ("octaves") of Value Noise—each layer is
// twice as frequent and half as tall, adding rocky detail to big hills.
// ----------------------------------------------------------------------------
float terrainFractalMountains(vec2 xz) {
    float height = 0.0;
    float amplitude = 0.9;
    float frequency = 0.6;

    for (int i = 0; i < 4; i++) {
        height += valueNoise(xz * frequency) * amplitude;
        frequency *= 2.05; // Double detail each octave
        amplitude *= 0.45; // Shrink height each octave
    }
    return height - 0.8;
}

// ----------------------------------------------------------------------------
// NOISE 5: TERRACED CANYONS (Stepped Quantization)
// Desmos 2D Preview: Type `y = floor(sin(x) * 4) / 4` to see a smooth curve
// chopped into flat stair steps!
// Concept: Takes smooth hills and snaps the height into discrete plateau steps.
// ----------------------------------------------------------------------------
float terrainTerraces(vec2 xz) {
    float rawHeight = valueNoise(xz * 0.7) * 1.8 - 0.9;
    float steps = 5.0;
    // Mix a tiny bit of rawHeight so vertical cliff walls still have slight slope
    return (floor(rawHeight * steps) / steps) + (rawHeight * 0.15);
}

// ============================================================================
// TERRAIN PLAYGROUND: UNCOMMENT ONE NOISE PATTERN AT A TIME!
// ============================================================================

float map(vec3 p) {
    float groundHeight = 0.0;

    // --- NOISE 1: Rolling Sine Waves ---
    // groundHeight = terrainSineWaves(p.xz);

    // --- NOISE 2: Voronoi Cellular Landscape ---
    groundHeight = terrainVoronoi(p.xz * 0.65);

    // --- NOISE 3: Smooth Value Noise Hills ---
    // groundHeight = terrainSmoothHills(p.xz);

    // --- NOISE 4: Fractal FBM Mountains ---
    // groundHeight = terrainFractalMountains(p.xz);

    // --- NOISE 5: Stepped Terraced Canyons ---
    // groundHeight = terrainTerraces(p.xz);

    // Multiply by 0.5 (Lipschitz safety factor) so rays don't overshoot steep peaks
    return (p.y - groundHeight) * 0.5;
}

// ============================================================================
// COLOR PATTERN PLAYGROUND (Uncomment ONE pattern at a time!)
// ============================================================================

vec3 getSurfaceColor(vec3 hitPosition, vec3 surfaceNormal) {
    // Easy-to-read paint colors (Red, Green, Blue from 0.0 to 1.0)
    vec3 colorCoral  = vec3(0.95, 0.35, 0.25);
    vec3 colorCyan   = vec3(0.15, 0.85, 0.90);
    vec3 colorGold   = vec3(1.00, 0.80, 0.20);
    vec3 colorPurple = vec3(0.55, 0.25, 0.95);

    // ------------------------------------------------------------------------
    // PATTERN 1: SOLID PAINT (Constant Numbers)
    // Desmos Concept: y = 0.5 (A flat horizontal line—no matter where x is,
    // the value never changes).
    // ------------------------------------------------------------------------
    // return colorCoral;

    // ------------------------------------------------------------------------
    // PATTERN 2: ELEVATION GRADIENT (Height-Based Biome Coloring)
    // Desmos Concept: Type `y = (x + 1) / 2` to see numbers smoothly climb 
    // from 0.0 in deep valleys to 1.0 on mountain peaks.
    // ------------------------------------------------------------------------
    float heightGradient = clamp((hitPosition.y + 0.5) / 1.0, 0.0, 1.0);
    return mix(colorPurple, colorGold, heightGradient);

    // ------------------------------------------------------------------------
    // PATTERN 3: TOPOGRAPHIC CONTOUR LINES (Repeating Elevation Rings)
    // Desmos Concept: Type `y = step(0.85, fract(x * 4))` to draw crisp map
    // elevation lines every 0.25 units of height!
    // ------------------------------------------------------------------------
    // float contour = step(0.88, fract(hitPosition.y * 5.0));
    // return mix(colorCyan, colorCoral, contour);

    // ------------------------------------------------------------------------
    // PATTERN 4: WAVY CANDY STRIPES (Sine Wave)
    // Desmos Concept: Type `y = 0.5 + 0.5 * sin(x * 10)` to see a wave 
    // bouncing smoothly between 0 and 1.
    // ------------------------------------------------------------------------
    // float wave = 0.5 + 0.5 * sin(hitPosition.x * 6.0 + iTime * 2.0);
    // return mix(colorCoral, colorCyan, wave);

    // ------------------------------------------------------------------------
    // PATTERN 5: 3D CHECKERBOARD (Repeating Sawtooth / floor + mod)
    // Desmos Concept: Type `y = mod(floor(x * 3), 2)` to see space chopped 
    // into alternating 0 and 1 tiles.
    // ------------------------------------------------------------------------
    // vec3 gridCells = floor(hitPosition * 2.0);
    // float checker = mod(gridCells.x + gridCells.y + gridCells.z, 2.0);
    // return mix(colorCyan, colorGold, checker);

    // ------------------------------------------------------------------------
    // PATTERN 6: CLIFF vs. GRASS SLOPE SHADING (Surface Normals)
    // Concept: Checks `surfaceNormal.y` (how flat the ground is). Flat tops
    // get Cyan grass; steep vertical cliff walls get Coral rock!
    // ------------------------------------------------------------------------
    // float flatness = smoothstep(0.55, 0.85, surfaceNormal.y);
    // return mix(colorCoral, colorCyan, flatness);
}

// ============================================================================
// SHARED RAYMARCHING & DEPTH SYNC ENGINE (Do not need to edit)
// ============================================================================

vec3 calcNormal(vec3 p, float t) {
    float eps = max(0.002, 0.0015 * t);
    vec2 e = vec2(eps, 0.0);
    return normalize(vec3(
        map(p + e.xyy) - map(p - e.xyy),
        map(p + e.yxy) - map(p - e.yxy),
        map(p + e.yyx) - map(p - e.yyx)
    ));
}

// ============================================================================
// RENDER SETTINGS
// ============================================================================
const float MAX_RENDER_DIST = 60.0; // Increase this to see further into the horizon
const int MAX_STEPS = 100;           // Increase if distant hills look cut off at shallow angles

void main() {
     // 1. Full-screen ray reconstruction
    vec3 ro = cameraPosition;
    vec4 viewRay = uInverseProjectionMatrix * vec4(vUv, -1.0, 1.0);
    vec3 rd = normalize((uCameraWorldMatrix * vec4(viewRay.xyz, 0.0)).xyz);

    // 2. Raymarch loop with closest-approach tracking
    float t = 0.0;
    bool hit = false;
    float minRatio = 1.0; // Tracks closest near-miss relative to distance
    float bestT = 0.0;    // Stores distance of closest pass for shading

    for (int i = 0; i < MAX_STEPS; i++) {
        float d = map(ro + rd * t);
        float hitThreshold = max(0.001, 0.0015 * t);

        if (d < hitThreshold) {
            hit = true;
            bestT = t;
            break;
        }

        // Record how close the ray came to grazing a crest (normalized by distance t)
        if (t > 0.1) {
            float ratio = (d - hitThreshold) / t;
            if (ratio < minRatio) {
                minRatio = ratio;
                bestT = t;
            }
        }

        t += d;
        if (t > MAX_RENDER_DIST) break;
    }

    // Pixel footprint width (~1.5 pixels of angular softness)
    float aaWidth = 0.0025;
    float edgeAlpha = hit ? 1.0 : 1.0 - smoothstep(0.0, aaWidth, minRatio);

    // Discard pixels that aren't even close to a ridge
    if (edgeAlpha <= 0.001) discard;

    // 3. Depth buffer sync (only write hard depth on solid hits so transparent edges don't clip meshes behind them)
    vec3 hitPos = ro + rd * bestT;
    if (hit) {
        vec4 clipPos = uProjectionMatrix * viewMatrix * vec4(hitPos, 1.0);
        gl_FragDepth = ((clipPos.z / clipPos.w) + 1.0) * 0.5;
    } else {
        gl_FragDepth = 1.0; // Push fringe pixels behind 3D meshes
    }

    // 4. Lighting & Shading (scale normal epsilon by distance to prevent distant sparkle)
    vec3 n = calcNormal(hitPos, bestT);
    float diff = max(dot(n, uLightDir), 0.0);

    vec3 baseColor = getSurfaceColor(hitPos, n);
    vec3 color = baseColor * (diff * 0.85 + 0.25);

    // 5. Distance Fog
    vec3 fogColor = vec3(0.094, 0.094, 0.106);
    float fogFactor = smoothstep(MAX_RENDER_DIST * 0.4, MAX_RENDER_DIST * 0.95, bestT);
    color = mix(color, fogColor, fogFactor);

    gl_FragColor = vec4(color, edgeAlpha);
}
