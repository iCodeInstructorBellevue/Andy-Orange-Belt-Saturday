import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

async function init() {
  const [vertexShader, fragmentShader] = await Promise.all([
    fetch('./shaders/sdf.vert').then((res) => res.text()),
    fetch('./shaders/dima-sdf.frag').then((res) => res.text()),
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

  const canvas = document.querySelector('canvas.webgl');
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
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.6, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 })
  );
  cube.position.set(-0.5, 0, 0);
  scene.add(cube);

  // CUSTOM FBX MESH
  const trexMesh = await fbxLoader.loadAsync( 'Tyrannosaurus Rex.fbx' )
  const objectTexture = await textureLoader.loadAsync("trex.png")
  objectTexture.colorSpace = THREE.SRGBColorSpace
  trexMesh.traverse((child) => {
      if (child.isMesh && child.material) {
          child.material = new THREE.MeshBasicMaterial({ 
            map: objectTexture,
            side: THREE.DoubleSide // this fixes only inner faces being visible ? 
          })
      }
  })
  trexMesh.scale.setScalar(0.02);
  trexMesh.position.set(-0.5, -5, -0.59);
  scene.add( trexMesh );
  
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
