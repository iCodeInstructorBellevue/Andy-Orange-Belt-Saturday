import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

async function init() {
  const [vertexShader, fragmentShader] = await Promise.all([
    fetch('./shaders/sdf_fullscreen.vert').then((res) => res.text()),
    fetch('./shaders/sdf_fullscreen.frag').then((res) => res.text()),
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

  const canvas = document.querySelector('canvas.wabg1');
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
  // const cube = new THREE.Mesh(
  //   new THREE.BoxGeometry(1.6, 1.6, 1.6),
  //   new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 })
  // );
  // cube.position.set(-0.5, 0, 0);
  // scene.add(cube);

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
  trexMesh.position.set(-0.5, 0.90, -0.59);
  scene.add( trexMesh );
  
  // Raymarched Shadertoy SDF Volume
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

    // cube.rotation.y += 0.005;
    controls.update();
    renderer.render(scene, camera);
  }

  animate();
}

init();
