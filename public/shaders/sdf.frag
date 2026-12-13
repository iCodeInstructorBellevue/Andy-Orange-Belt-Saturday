uniform float iTime;
uniform vec3 iResolution;
uniform vec3 uLightDir;
uniform mat4 uProjectionMatrix;
uniform vec3 uBoundsPos; // Center of the bounding box in world space

varying vec3 vWorldPos;

// ============================================================================
// SHARED SDF SCENE (Paste/Edit SDF math here!)
// ============================================================================

// ============================================================================
// LEVEL 1: THE SPHERE (Basic Distance)
// ============================================================================
// Desmos 2D Preview: Type `sqrt(x^2 + y^2) - 1 = 0` into Desmos.
// Concept: Measures straight-line distance from the center (0,0,0), then
// subtracts the radius so the surface sits right at distance = 0.

float shapeSphere(vec3 point, float radius) {
    float distanceFromCenter = length(point);
    return distanceFromCenter - radius;
}


// ============================================================================
// LEVEL 2: THE ROUNDED BOX (3D Coordinates & Clamp/Max)
// ============================================================================
// Desmos 2D Preview: Type `max(abs(x) - 1, abs(y) - 0.5) = 0` into Desmos.
// Concept: Mirrors space into positive quadrants with abs(), subtracts the 
// box's half-size, and measures outside + inside distances separately.

float shapeBox(vec3 point, vec3 halfSize, float cornerRoundness) {
    // Mirror the point so we only calculate one corner of the box
    vec3 distanceToWall = abs(point) - halfSize;
    
    // Distance if the point is outside the box
    float outsideDistance = length(max(distanceToWall, 0.0));
    
    // Distance if the point is trapped inside the box
    float insideDistance = min(max(distanceToWall.x, max(distanceToWall.y, distanceToWall.z)), 0.0);
    
    return outsideDistance + insideDistance - cornerRoundness;
}


// ============================================================================
// LEVEL 3: THE DONUT / TORUS (Combining Two Circles)
// ============================================================================
// Desmos 2D Preview: Type `(sqrt(x^2 + y^2) - 1.5)^2 + z^2 = 0.4^2` (or in 2D:
// `abs(sqrt(x^2 + y^2) - 1.5) - 0.4 = 0` for a 2D ring).
// Concept: First finds a ring on the flat XZ floor, then wraps a second circle
// around that ring using the Y height.

float shapeDonut(vec3 point, float ringRadius, float tubeThickness) {
    // Distance from the center Y-axis to the main ring circle
    float distanceToRing = length(point.xz) - ringRadius;
    
    // 2D distance from the ring's core to the surface of the tube
    vec2 tubeCrossSection = vec2(distanceToRing, point.y);
    return length(tubeCrossSection) - tubeThickness;
}


// ============================================================================
// LEVEL 4: THE CAPSULE / PILL (Clamping Along a Line)
// ============================================================================
// Desmos 2D Preview: Type `length(x, y - clamp(y, -1, 1)) - 0.4 = 0` 
// (written in Desmos as: `sqrt(x^2 + (y - min(max(y, -1), 1))^2) - 0.4 = 0`).
// Concept: Stretches a sphere into a pill by squashing the Y-coordinate onto
// a vertical line segment before measuring distance.

float shapeCapsule(vec3 point, float halfHeight, float thickness) {
    // Keep Y locked between -halfHeight and +halfHeight
    vec3 closestPointOnLine = point;
    closestPointOnLine.y = clamp(point.y, -halfHeight, halfHeight);
    
    return length(point - closestPointOnLine) - thickness;
}


// ============================================================================
// LEVEL 5: COMBINING SHAPES (Union, Carve, & Liquid Blend)
// ============================================================================
// Desmos 2D Preview: 
// - Combine: `min(f(x,y), g(x,y)) = 0`
// - Carve:   `max(f(x,y), -g(x,y)) = 0`
// Concept: Because SDFs are just numbers, min() glues shapes together, 
// max() carves holes, and smoothBlend() melts them together like clay.

float combineShapes(float shapeA, float shapeB) {
    return min(shapeA, shapeB);
}

float carveHole(float mainShape, float cutterShape) {
    // Flipping cutterShape negative turns its inside into outside!
    return max(mainShape, -cutterShape);
}

float liquidBlend(float shapeA, float shapeB, float meltAmount) {
    float blendRatio = clamp(0.5 + 0.5 * (shapeB - shapeA) / meltAmount, 0.0, 1.0);
    return mix(shapeB, shapeA, blendRatio) - meltAmount * blendRatio * (1.0 - blendRatio);
}


// ============================================================================
// LEVEL 6: BENDING & TWISTING SPACE (Domain Warping)
// ============================================================================
// Desmos 2D Preview: Type `y = sin(x * 3)` to see a wave warping a straight line.
// Concept: Instead of changing the shape's math, we twist the coordinate grid 
// BEFORE passing it into a normal box or donut!

vec3 twistSpace(vec3 point, float twistStrength) {
    float twistAngle = point.y * twistStrength;
    float cosAngle = cos(twistAngle);
    float sinAngle = sin(twistAngle);
    
    // Rotate X and Z around the vertical Y axis
    vec3 twistedPoint = point;
    twistedPoint.x = point.x * cosAngle - point.z * sinAngle;
    twistedPoint.z = point.x * sinAngle + point.z * cosAngle;
    return twistedPoint;
}

// ============================================================================
// LEVEL 7: INFINITE REPETITION (The "Fake" Fractal / Modulo Grid)
// ============================================================================
// Desmos 2D Preview: Type `sqrt((mod(x + 1, 2) - 1)^2 + (mod(y + 1, 2) - 1)^2) - 0.5 = 0`
// Concept: Instead of drawing 1,000 spheres, we use mod() to wrap space into
// an infinite grid of 2x2x2 rooms, then draw ONE sphere inside that room!
float shapeInfiniteGrid(vec3 point) {
    float cellSize = 1.7;
    // Wrap coordinates so every cell repeats from -halfCell to +halfCell
    vec3 repeatedPoint = mod(point + 0.5 * cellSize, cellSize) - 0.5 * cellSize;
    return shapeSphere(repeatedPoint, 0.35);
}

// ============================================================================
// LEVEL 8: THE MENGER SPONGE (Recursive Folding & Carving)
// ============================================================================
// Desmos 2D Preview: Type `abs(x)` and `abs(abs(x) - 0.5)` to see space folding
// like an accordion.
// Concept: Starts with a solid cube, then loops 4 times. In each loop, it folds
// space into symmetries, shrinks the coordinate grid by 3x, and punches a cross-
// shaped hole through the center.
float shapeMengerSponge(vec3 point) {
    float scale = 1.7;
    point /= scale;
    // Start with a solid outer cube
    float mainCube = shapeBox(point, vec3(0.8), 0.0);
    float tileDensity = 1.0;

    for (int i = 0; i < 4; i++) {
        // Wrap space into repeating 2x2x2 tiles scaled by the current iteration (through `tileDensity`)
        vec3 a = mod(point * tileDensity, 2.0) - 1.0;
        tileDensity *= 3.0;
        
        // Fold space into positive octants and sort axes (creates 3D cross symmetry)
        vec3 r = abs(1.0 - 3.0 * abs(a));
        float da = max(r.x, r.y);
        float db = max(r.y, r.z);
        float dc = max(r.z, r.x);
        
        // Distance to the infinite 3D cross-shaped cutter
        float crossCutter = (min(da, min(db, dc)) - 1.0) / tileDensity;

        // Carve the cross out of the main cube!
        mainCube = max(mainCube, crossCutter);
    }
    return mainCube * scale;
}

// ============================================================================
// LEVEL 9: SIERPINSKI TETRAHEDRON (Kaleidoscopic IFS / Plane Folding)
// ============================================================================
// Desmos 2D Preview: Type `y = abs(x)` (a V-shape mirror). Folding across diagonal
// lines creates triangular kaleidoscopes.
// Concept: Uses three diagonal mirror planes (x+y, x+z, y+z). If a point lands
// on the negative side of a mirror, we reflect it across, then zoom up by 1.7x.
float shapeSierpinski(vec3 point) {
    float scale = 1.7;
    vec3 z = point / scale;
    float zoomFactor  = 1.7;
    vec3 offset = vec3(0.75); // Controls where the pyramid corners sit
    int iterations = 8;

    for (int n = 0; n < iterations; n++) {
        // Fold across 3 diagonal mirror planes to create tetrahedral symmetry
        if (z.x + z.y < 0.0) z.xy = -z.yx;
        if (z.x + z.z < 0.0) z.xz = -z.zx;
        if (z.y + z.z < 0.0) z.yz = -z.zy;

        // Zoom into the corner for the next smaller copy
        z = z * zoomFactor  - offset * (zoomFactor  - 1.0);
    }

    // Measure distance to the final tiny corner and divide by total zoom
    return (length(z) - 0.5) * pow(zoomFactor , -float(iterations)) * scale;
}

// ============================================================================
// LEVEL 10: THE MANDELBULB (3D Spherical Power Fractal)
// ============================================================================
// Desmos 2D Preview: Complex numbers z = z^2 + c (Mandelbrot set).
// Concept: Converts Cartesian (x,y,z) into spherical angles (theta, phi),
// multiplies those angles by `power` (usually 8), and raises radius to `power`.
// Because space stretches wildly, it tracks a "derivative" (dr) to keep raymarching safe.
float shapeMandelbulb(vec3 point) {
    float scale = 1.7;
    point /= scale;
    // 1. Bounding sphere guard: If outside radius 1.25, return exact sphere distance!
    // This prevents far-away space distortion from bending incoming rays.
    float boundDist = length(point) - 1.25;
    if (boundDist > 0.1) return boundDist * scale;

    vec3 z = point;
    float dr = 1.0;
    float r = 0.0;
    float power = 8.0;

    for (int i = 0; i < 8; i++) {
        r = length(z);
        if (r > 2.0) break;

        float theta = acos(clamp(z.z / r, -1.0, 1.0)); // clamp prevents NaN glitches!
        float phi = atan(z.y, z.x);
        dr = pow(r, power - 1.0) * power * dr + 1.0;

        float zr = pow(r, power);
        theta = theta * power;
        phi = phi * power;

        z = zr * vec3(sin(theta) * cos(phi), sin(phi) * sin(theta), cos(theta));
        z += point;
    }
    return (0.5 * log(r) * r / dr) * scale;
}

// ============================================================================
// PLAYGROUND: UNCOMMENT ONE LEVEL AT A TIME TO TEST!
// ============================================================================

float map(vec3 point) {
    // --- LEVEL 1: Simple Sphere ---
    // return shapeSphere(point, 1.8);

    // --- LEVEL 2: Rounded Box ---
    // return shapeBox(point, vec3(0.6, 0.6, 0.6), 0.01);

    // --- LEVEL 3: Donut ---
    // return shapeDonut(point, 0.75, 0.25);

    // --- LEVEL 4: Capsule ---
    // return shapeCapsule(point, 0.2, 0.2);

    // --- LEVEL 5: Hollow Box with Liquid Orbiting Sphere ---
    float outerBox = shapeBox(point, vec3(0.65, 0.65, 0.65), 0.08);
    float innerHole = shapeSphere(point, 0.82);
    float hollowCage = carveHole(outerBox, innerHole);

    vec3 movingOffset = vec3(sin(iTime * 2.0) * 0.9, 0.0, cos(iTime * 2.0) * 0.9);
    float orbitingBlob = shapeSphere(point - movingOffset, 0.35);
    
    return liquidBlend(hollowCage, orbitingBlob, 0.25);

    // --- LEVEL 6: Twisted Box (Uncomment below and comment Level 5 above) ---
    // vec3 warpedPoint = twistSpace(point, sin(iTime) * 2.5);
    // return shapeBox(warpedPoint, vec3(0.5, 0.8, 0.5), 0.05);

    // --- LEVEL 7: Infinite Sphere Grid ---
    // return shapeInfiniteGrid(point);

    // --- LEVEL 8: Menger Sponge ---
    // return shapeMengerSponge(point);

    // --- LEVEL 9: Sierpinski Tetrahedron ---
    // return shapeSierpinski(point);

    // --- LEVEL 10: Mandelbulb  ---
    // return shapeMandelbulb(point);
}

// ============================================================================
// COLOR PATTERN PLAYGROUND (Uncomment ONE pattern at a time!)
// ============================================================================

float hash2D(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    
    // Cubic Hermite smoothstep curve
    vec2 s = f * f * (3.0 - 2.0 * f);
    
    // Four corners of the grid cell
    float a = hash2D(i);
    float b = hash2D(i + vec2(1.0, 0.0));
    float c = hash2D(i + vec2(0.0, 1.0));
    float d = hash2D(i + vec2(1.0, 1.0));
    
    // Bilinear interpolation
    return mix(mix(a, b, s.x), mix(c, d, s.x), s.y);
}

vec2 hashVoronoi(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
}

// Returns a scalar weight: 0.0 at the hard edge, 1.0 inside the cell
// x: UV coordinates (scaled by desired grid size)
// edgeThickness: width of the border line (e.g., 0.05)
// smoothness: anti-aliasing falloff (e.g., 0.01 for crisp, 0.0 for pixel-aliased)
float voronoi(vec2 x, float edgeThickness, float smoothness) {
    vec2 n = floor(x);
    vec2 f = fract(x);

    // Pass 1: Find the closest cell center
    vec2 mg, mr;
    float md = 8.0;

    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hashVoronoi(n + g);
            // Optional: animate points with `o = 0.5 + 0.5 * sin(u_time + 6.2831 * o);`
            
            vec2 r = g + o - f;
            float d = dot(r, r);

            if (d < md) {
                md = d;
                mr = r;
                mg = g;
            }
        }
    }

    // Pass 2: Compute exact perpendicular distance to the closest border
    md = 8.0;
    for (int j = -2; j <= 2; j++) {
        for (int i = -2; i <= 2; i++) {
            vec2 g = mg + vec2(float(i), float(j));
            vec2 o = hashVoronoi(n + g);
            // Must match any animation applied in Pass 1
            
            vec2 r = g + o - f;

            // Skip the closest cell itself
            if (dot(mr - r, mr - r) > 0.00001) {
                // Project onto the bisector vector between the two cell centers
                md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
            }
        }
    }

    // Convert border distance into a hard-edged scalar weight
    return smoothstep(edgeThickness, edgeThickness + smoothness, md);
}

// 1. 3D Hash [0.0, 1.0] (Replaces 2D hashWorld)
float hashWorld(vec3 p3) {
    p3 += 0.0;
    uvec3 q = floatBitsToUint(p3);
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    return float(q.x) * (1.0 / float(0xffffffffu));
}

// 2. Smooth 3D Value Noise
float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    // Cubic Hermite curve for smooth interpolation
    vec3 u = f * f * (3.0 - 2.0 * f);

    // Sample all 8 corners of the 3D grid cube
    float a = hashWorld(i + vec3(0.0, 0.0, 0.0));
    float b = hashWorld(i + vec3(1.0, 0.0, 0.0));
    float c = hashWorld(i + vec3(0.0, 1.0, 0.0));
    float d = hashWorld(i + vec3(1.0, 1.0, 0.0));
    
    float e = hashWorld(i + vec3(0.0, 0.0, 1.0));
    float f2 = hashWorld(i + vec3(1.0, 0.0, 1.0));
    float g = hashWorld(i + vec3(0.0, 1.0, 1.0));
    float h = hashWorld(i + vec3(1.0, 1.0, 1.0));

    // Trilinear interpolation across X, Y, and Z
    float z0 = mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    float z1 = mix(mix(e, f2, u.x), mix(g, h, u.x), u.y);

    return mix(z0, z1, u.z);
}

// 3. 3D Fractional Brownian Motion (layers detail)
float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;
    
    // 3D rotation matrix (rotates around both Z and X axes) to prevent 3D grid-aligned artifacts
    float c = cos(0.5);
    float s = sin(0.5);
    mat3 rot = mat3(
        c,     s,     0.0,
       -s * c, c * c, s,
        s * s,-c * s, c
    );
    
    for (int i = 0; i < 6; i++) {
        value += amplitude * noise(p);
        p = rot * p * 2.0 + vec3(100.0);
        amplitude *= 0.5;
    }
    return value;
}

// 4. Main World Map Function
// Input: vec3 uv (scale your UVs before passing, e.g., uv * 3.0)
// Output: float elevation [0.0 to 1.0] (Sea level is roughly ~0.5)
float worldMapNoise(vec3 p) {
    // 1. First domain warp layer across X, Y, and Z
    vec3 q = vec3(
        fbm(p + vec3(0.0, 0.0, 0.0)),
        fbm(p + vec3(5.2, 1.3, 2.8)),
        fbm(p + vec3(2.1, 7.4, 4.9))
    );

    // 2. Second domain warp layer for swirling tectonic shapes
    vec3 r = vec3(
        fbm(p + 4.0 * q + vec3(1.7, 9.2, 3.4)),
        fbm(p + 4.0 * q + vec3(8.3, 2.8, 6.1)),
        fbm(p + 4.0 * q + vec3(4.5, 3.9, 8.7))
    );

    // 3. Final height evaluation
    float height = fbm(p + 4.0 * r);
    
    // Flatten ocean floors and sharpen continents
    return smoothstep(0.15, 0.85, height);
}

vec3 hash33(vec3 p3) {
    uvec3 q = floatBitsToUint(p3);
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    return vec3(q) * (1.0 / float(0xffffffffu));
}

float hash31(vec3 p3) {
    uvec3 q = floatBitsToUint(p3);
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    q = ((q >> 16u) ^ q.yzx) * 1111111111u;
    return float(q.x) * (1.0 / float(0xffffffffu));
}

vec3 getSurfaceColor(vec3 hitPosition, vec3 surfaceNormal) {
    // Define a few easy-to-read paint colors (Red, Green, Blue from 0.0 to 1.0)
    vec3 colorCoral  = vec3(0.95, 0.35, 0.25);
    vec3 colorCyan   = vec3(0.15, 0.85, 0.90);
    vec3 colorGold   = vec3(1.00, 0.80, 0.20);
    vec3 colorPurple = vec3(0.55, 0.25, 0.95);
    vec3 colorBlue   = vec3(0.0, 0.615, 0.768);
    vec3 colorGreen  = vec3(50.0/255.0, 65.0/255.0, 34.0/255.0);

    // ------------------------------------------------------------------------
    // PATTERN 1: SOLID PAINT (Constant Numbers)
    // Desmos Concept: y = 0.5 (A flat horizontal line—no matter where x is,
    // the value never changes).
    // ------------------------------------------------------------------------
    // return colorCoral;


    // ------------------------------------------------------------------------
    // PATTERN 2: VERTICAL GRADIENT (Linear Interpolation / mix)
    // Desmos Concept: Type `y = (x + 1) / 2` to see numbers smoothly climb 
    // from 0.0 to 1.0 across space.
    // ------------------------------------------------------------------------
    // float heightGradient = clamp((hitPosition.y + 0.8) / 1.6, 0.0, 1.0);
    // return mix(colorPurple, colorGold, heightGradient);


    // ------------------------------------------------------------------------
    // PATTERN 3: WAVY CANDY STRIPES (Sine Wave)
    // Desmos Concept: Type `y = 0.5 + 0.5 * sin(x * 10)` to see a wave 
    // bouncing smoothly between 0 and 1.
    // ------------------------------------------------------------------------
    // float wave = 0.5 + 0.5 * sin(hitPosition.y * 12.0 + iTime * 3.0);
    // return mix(colorCoral, colorCyan, wave);

    // splotches
    // float weight = step(0.5, noise2D(hitPosition.yz));
    // return mix(colorCoral, colorCyan, weight);

    // voronoi
    // float weight = step(0.5, voronoi(hitPosition.yz, 0.03, 0.01));
    // return mix(colorCoral, colorCyan, weight);

    // world ?
    // float weight = worldMapNoise(surfaceNormal.yx);
    // float weight = length(surfaceNormal.yz) / 2.0;
    // float elevation = worldMapNoise(surfaceNormal.xyz * 10.0);
    // float latitude = abs(surfaceNormal.y);
    // float biomeNoise = fbm(surfaceNormal.xyz * 20.0) * 0.15;
    // float adjustedLatitude = clamp(latitude + biomeNoise, 0.0, 1.0);

    // vec3 deepOcean = vec3(0.01, 0.08, 0.25);
    // vec3 shallowWater = vec3(0.0, 0.45, 0.65);
    // vec3 beachSand = vec3(0.76, 0.70, 0.5);
    // vec3 forestGreen = vec3(0.13, 0.28, 0.10);
    // vec3 desertYellow = vec3(0.72, 0.58, 0.36);
    // vec3 mountainRock = vec3(0.32, 0.29, 0.27);
    // vec3 snowWhite = vec3(0.95, 0.96, 0.98);

    // if (elevation < 0.5) {
    //     // do water
    //     float depth = smoothstep(0.15, 0.5, elevation);
    //     vec3 waterColor = mix(deepOcean, shallowWater, depth);

    //     float iceWeight = smoothstep(0.78, 0.88, adjustedLatitude);
    //     return mix(waterColor, snowWhite, iceWeight);
    // } 
    // else {
    //     // do land
    //     float landHeight = (elevation - 0.5) * 2.0;
    //     float desertWeight = smoothstep(0.12, 0.28, adjustedLatitude) 
    //                             * (1.0 - smoothstep(0.35, 0.52, adjustedLatitude));
    //     vec3 baseLand = mix(forestGreen, desertYellow, desertWeight);
    //     vec3 color = mix(beachSand, baseLand, smoothstep(0.0, 0.06, landHeight));
    //     color = mix(color, mountainRock, smoothstep(0.45, 0.72, landHeight));
    //     color = mix(color, snowWhite, smoothstep(0.72, 0.9, landHeight));
    //     float polarWeight = smoothstep(0.7, 0.82, adjustedLatitude);
    //     color = mix(color, snowWhite, polarWeight);
    //     return color;
    // }

    // return mix(colorGreen, colorBlue, elevation);
    // return surfaceNormal;


    // ------------------------------------------------------------------------
    // PATTERN 4: SHARP ZEBRA STRIPES (step function)
    // Desmos Concept: Type `y = step(0, sin(x * 10))` (or `sin(x * 10) > 0`) 
    // to see a smooth wave turn into sharp on/off square blocks!
    // ------------------------------------------------------------------------
    // float sharpStripe = step(0.0, sin(hitPosition.x * 10.0));
    // return mix(colorGold, colorPurple, sharpStripe);


    // ------------------------------------------------------------------------
    // PATTERN 5: 3D CHECKERBOARD (Repeating Sawtooth / fract)
    // Desmos Concept: Type `y = mod(floor(x * 3), 2)` to see space chopped 
    // into alternating 0 and 1 tiles.
    // ------------------------------------------------------------------------
    vec3 gridCells = floor(hitPosition * 4.0);
    float checker = mod(gridCells.x + gridCells.y + gridCells.z, 2.0);
    return mix(colorCyan, colorGold, checker);


    // ------------------------------------------------------------------------
    // PATTERN 6: SLOPE / DIRECTION COLORING (Surface Normals)
    // Concept: Colors faces based on which way they point! 
    // X-facing walls = Red, Y-facing roofs = Green, Z-facing walls = Blue.
    // ------------------------------------------------------------------------
    // return surfaceNormal * 0.5 + 0.5;
}


// ============================================================================
// SHARED RAYMARCHING & DEPTH SYNC ENGINE (Do not need to edit)
// ============================================================================

vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.001, 0.0);
    return normalize(vec3(
        map(p + e.xyy) - map(p - e.xyy),
        map(p + e.yxy) - map(p - e.yxy),
        map(p + e.yyx) - map(p - e.yyx)
    ));
}

// ============================================================================
// THREEJS DRIVER
// ============================================================================

void main() {
    // 1. Ray setup in Three.js World Space
    vec3 ro = cameraPosition;
    vec3 rd = normalize(vWorldPos - cameraPosition);

    float t = 0.0;
    bool hit = false;

    // 2. Raymarch loop
    for (int i = 0; i < 80; i++) {
        vec3 p = ro + rd * t;
        // Shift 'p' by uBoundsPos so the SDF moves with the Three.js bounding box
        float d = map(p - uBoundsPos); 
        if (d < 0.001) {
            hit = true;
            break;
        }
        t += d;
        if (t > 50.0) break;
    }

    if (!hit) discard;

    // 3. Sync raymarched hit depth with Three.js depth buffer
    vec3 hitPos = ro + rd * t;
    vec4 clipPos = uProjectionMatrix * viewMatrix * vec4(hitPos, 1.0);
    float ndcDepth = clipPos.z / clipPos.w;
    gl_FragDepth = (ndcDepth + 1.0) * 0.5;

    // 4. Lighting & Shading
    vec3 n = calcNormal(hitPos - uBoundsPos);
    float diff = max(dot(n, uLightDir), 0.0);
    
    // Shadertoy-style dynamic color based on normal and iTime
    // vec3 baseColor = 0.5 + 0.5 * cos(iTime + n.xyx + vec3(0.0, 2.0, 4.0));
    // vec3 color = baseColor * (diff * 0.85 + 0.25);
    vec3 baseColor = getSurfaceColor(hitPos, n);
    vec3 color = baseColor * (diff * 0.85 + 0.25);

    gl_FragColor = vec4(color, 1.0);
}

// ============================================================================
// SHADERTOY DRIVER
// ============================================================================

// void mainImage(out vec4 fragColor, in vec2 fragCoord) {
//     // Normalize pixel coordinates (-1 to 1) with aspect ratio fix
//     vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

//     // Virtual Shadertoy Camera (replaces Three.js cameraPosition & vWorldPos)
//     vec3 ro = vec3(0.0, 0.0, 3.0);           // Camera position
//     vec3 rd = normalize(vec3(uv, -1.0));    // Ray direction

//     // Raymarch loop (Identical logic to Three.js)
//     float t = 0.0;
//     bool hit = false;
//     for (int i = 0; i < 80; i++) {
//         vec3 p = ro + rd * t;
//         float d = map(p);
//         if (d < 0.001) {
//             hit = true;
//             break;
//         }
//         t += d;
//         if (t > 50.0) break;
//     }

//     // Background color (replaces 'discard' in Three.js)
//     vec3 color = vec3(0.09, 0.09, 0.11); 

//     if (hit) {
//         vec3 hitPos = ro + rd * t;
//         vec3 n = calcNormal(hitPos);
        
//         // Replace Three.js uLightDir with a fixed light direction
//         vec3 lightDir = normalize(vec3(5.0, 8.0, 5.0));
//         float diff = max(dot(n, lightDir), 0.0);
        
//         // Identical coloring code to Three.js
//         // vec3 baseColor = 0.5 + 0.5 * cos(iTime + n.xyx + vec3(0.0, 2.0, 4.0));
//         // color = baseColor * (diff * 0.85 + 0.25);

//         vec3 baseColor = getSurfaceColor(hitPos, n);
//         color = baseColor * (diff * 0.85 + 0.25);
//     }

//     fragColor = vec4(color, 1.0);
// }