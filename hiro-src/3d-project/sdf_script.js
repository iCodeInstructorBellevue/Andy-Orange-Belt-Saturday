import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

async function init() {
  const [vertexShader, fragmentShader] = await Promise.all([
    fetch('./shaders/sdf.vert').then((res) => res.text()),
    fetch('./shaders/hiro-sdf.frag').then((res) => res.text()),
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

  // CUSTOM FBX MESH

  // Raymarched Shadertoy SDF Volume
  const sdfUniforms = {
    iTime: { value: 0 },
    iResolution: { value: new THREE.Vector3(window.innerWidth, window.innerHeight, 1) },
    uLightDir: { value: dirLight.position.clone().normalize() },
    uProjectionMatrix: { value: camera.projectionMatrix },
    uBoundsPos: { value: new THREE.Vector3(0.5, 0, 0) },
  };

  const sdfMaterial = new THREE.ShaderMaterial({
    uniforms: sdfUniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide, // Renders inside faces so camera can enter the volume
  });

  // Make sure the bounding box is large enough to contain your entire SDF!
  const sdfBounds = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 3.5, 3.5),
    sdfMaterial
  );
  sdfBounds.position.copy(sdfUniforms.uBoundsPos.value);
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

    // Move the raymarched volume back and forth through the Three.js cube
    const SDF_TRANSLATE_DISTANCE = 5.0
    const SDF_TRANSLATE_SPEED = 0.5
    const x = Math.sin(elapsedTime * SDF_TRANSLATE_SPEED) * SDF_TRANSLATE_DISTANCE;
    sdfUniforms.uBoundsPos.value.x = x;
    sdfBounds.position.x = x;

    cube.rotation.y += 0.005;
    controls.update();
    renderer.render(scene, camera);
  }

  animate();
}

init();
