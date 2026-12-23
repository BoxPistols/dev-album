// 夕方の海（three.js r160のグローバル版で動く）
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffb07c);
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 3.2, 16);
camera.lookAt(0, 1, 0);

scene.add(new THREE.AmbientLight(0xffffff, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(-6, 10, 8);
scene.add(sun);

// 太陽
const disc = new THREE.Mesh(new THREE.CircleGeometry(6, 32), new THREE.MeshBasicMaterial({ color: 0xffffee }));
disc.position.set(30, 14, -120);
scene.add(disc);

// 海
const seaGeometry = new THREE.PlaneGeometry(120, 120, 120, 120);
seaGeometry.rotateX(-Math.PI / 2);
const sea = new THREE.Mesh(seaGeometry, new THREE.MeshPhongMaterial({ color: 0x1e7fd0, shininess: 60 }));
sea.position.z = -40;
scene.add(sea);

// 岩
const rockMaterial = new THREE.MeshPhongMaterial({ color: 0x888888 });
[[-5, 0, 1, 2.2], [-7.5, -0.3, -1.5, 1.6], [-3.2, -0.4, 2.4, 1]].forEach(([x, y, z, size]) => {
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(size), rockMaterial);
  rock.position.set(x, y, z);
  rock.scale.y = 0.8;
  scene.add(rock);
});

// ブイ
const buoy = new THREE.Group();
const red = new THREE.MeshPhongMaterial({ color: 0xff2020 });
const white = new THREE.MeshPhongMaterial({ color: 0xffffff });
const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 0.8, 24), red);
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 2.2, 16), white);
pole.position.y = 1.4;
const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), red);
lamp.position.y = 2.7;
buoy.add(base, pole, lamp);
buoy.position.set(3.5, 0.3, 4);
scene.add(buoy);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate(ms) {
  const t = ms / 1000, position = seaGeometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    position.setY(i, Math.sin(x * 0.5 + t) * 0.2 + Math.sin(z * 0.4 + t * 1.3) * 0.2);
  }
  position.needsUpdate = true;
  seaGeometry.computeVertexNormals();
  buoy.position.y = 0.3 + Math.sin(t * 1.3) * 0.15;
  buoy.rotation.z = Math.sin(t) * 0.06;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
