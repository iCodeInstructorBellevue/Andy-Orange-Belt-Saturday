uniform float iTime;
uniform vec3 uLightDir;
uniform mat4 uProjectionMatrix;
uniform mat4 uInverseProjectionMatrix;
uniform mat4 uCameraWorldMatrix;

varying vec2 vUv;

float hash1D(float n) {
    return fract(sin(n) * 43758.5453123);
}

float noise1D(float x) {
    float i = floor(x);
    float f = fract(x);
    float s = f * f * (3.0 - 2.0 * f); // Smoothstep curve
    return mix(hash1D(i), hash1D(i + 1.0), s);
}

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


void main() {
    gl_FragColor = vec4(vUv.x); 
    // gl_FragColor = vec4(step(0.0, vUv.x)); 
    // gl_FragColor = vec4(smoothstep(0.0, 1.0, vUv.x)); 

    // gl_FragColor = vec4((vUv.x + 1.0) / 2.0); 
    // gl_FragColor = vec4(step(0.25, (vUv.x + 1.0) / 2.0)); 
    // gl_FragColor = vec4(smoothstep(0.0, 1.0, (vUv.x + 1.0) / 2.0)); 

    // gl_FragColor = vec4(smoothstep(0.4, 0.6, (vUv.x + 1.0) / 2.0));

    float aspectRatio = uProjectionMatrix[1][1] / uProjectionMatrix[0][0];
    
    // vec2 center = vUv - vec2(0.5, 0.5); // Center at (0,0)
    // center.x *= aspectRatio;
    // float d = length(center);
    // float circle = step(d, 0.3);
    // gl_FragColor = vec4(circle);



    // vec2 grid = fract(vUv * 5.0) - 0.5; 
    // grid.x *= aspectRatio;
    // float circles = step(length(grid), 0.3);   
    // gl_FragColor = vec4(circles);



    // vec2 pos = vUv - 0.5;
    // pos.x *= aspectRatio;
    // float r = length(pos);
    // float theta = atan(pos.y, pos.x);
    // float petals = cos(theta * 5.0) * 0.1 + 0.3;
    // float flower = step(r, petals);
    // gl_FragColor = vec4(flower);



    // vec2 pos = vUv - 0.5;
    // pos.x *= aspectRatio;
    // // Box SDF
    // vec2 d = abs(pos) - vec2(0.2, 0.1);
    // float boxSDF = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    
    // float circle_size = 0.2;
    // // Circle SDF offset slightly to the right
    // float circleSDF = length(pos - vec2(circle_size, 0.0)) - circle_size;
    // // Circle SDF offset slightly to the left
    // float circleSDF2 = length(pos + vec2(circle_size, 0.0)) - circle_size;

    // float combinedSDF = min(min(boxSDF, circleSDF), circleSDF2);
    // // Fill inside where distance <= 0.0
    // float shape = step(combinedSDF, 0.0);
    
    // gl_FragColor = vec4(shape);


    // float n = noise1D(vUv.x * 10.0);
    // // Fill everything below the noise curve in white
    // float wave = step(vUv.y, n);
    // gl_FragColor = vec4(wave);


    // vec2 gridPos = vUv * 6.0;
    // gridPos.x *= aspectRatio;
    // // Drift slowly over time (adjust 0.25 to speed up or slow down)
    // gridPos += vec2(iTime * 0.25, iTime * 0.15); 
    // float n = noise2D(gridPos);
    // gl_FragColor = vec4(n);
}