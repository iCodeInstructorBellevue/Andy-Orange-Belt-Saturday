import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

async function init() {
  const [vertexShader, fragmentShader] = await Promise.all([
    fetch('./shaders/sdf_fullscreen.vert').then((res) => res.text()),
    fetch('./shaders/sdf_fullscreen_2d.frag').then((res) => res.text()),
  ]);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x18181b);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(3.5, 2.5, 4.5);


  const fbxLoader = new FBXLoader();
  const textureLoader = new THREE.TextureLoader();

  const canvas = document.querySelector('canvas.tricube');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxDistance = 30;

  // Lights
  const dirLight = new THREE.DirectionalLight(0xffffff, 2.5);
  dirLight.position.set(5, 8, 5);
  scene.add(dirLight, new THREE.AmbientLight(0xffffff, 0.4));

  // Standard Three.js Mesh (will intersect with the raymarched SDF)
const geometry = new THREE.BoxGeometry(1, 1, 1)
const creeper = await textureLoader.loadAsync("minecraft-creeper-drawing.jpeg")
const material = new THREE.MeshBasicMaterial({ 
    // color: 0xff0000 
    map: creeper
})
const cube = new THREE.Mesh(geometry, material)
// cube.position.x=0.7
// cube.position.y=-0.6
// cube.position.z=1
scene.add(cube)

  
  const sdfUniforms = {
    iTime: { value: 0 },
    uLightDir: { value: dirLight.position.clone().normalize() },
    uProjectionMatrix: { value: camera.projectionMatrix },
    uInverseProjectionMatrix: { value: camera.projectionMatrixInverse },
    uCameraWorldMatrix: { value: camera.matrixWorld },
  };

  const sdfMaterial = new THREE.ShaderMaterial({
    uniforms: sdfUniforms,
    vertexShader,
    fragmentShader,
    depthWrite: true,
    transparent: true, // Required for alpha-blended edge antialiasing
  });

  const sdfBounds = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sdfMaterial);
  sdfBounds.frustumCulled = false; // Prevents Three.js from hiding the quad
  scene.add(sdfBounds);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    sdfUniforms.iResolution.value.set(window.innerWidth, window.innerHeight, 1);
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);

    const elapsedTime = clock.getElapsedTime();
    sdfUniforms.iTime.value = elapsedTime;

    cube.rotation.y += 0.005;
    controls.update();
    renderer.render(scene, camera);
  }

  animate();
}

init();
