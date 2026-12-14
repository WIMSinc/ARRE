import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildings } from "./district";

export function createDistrict(
  host: HTMLDivElement,
  pins: HTMLButtonElement[],
  pick: (i: number) => void,
) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  host.appendChild(canvas);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2400);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = controls.enableZoom = false;
  controls.maxPolarAngle = Math.PI * 0.41;
  controls.minPolarAngle = 0.04;
  controls.rotateSpeed = 0.6;
  const scene = new T.Scene();
  const sun = new T.DirectionalLight(0xfff5e4, 2.05);
  sun.position.set(-350, 540, 290);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -470,
    right: 470,
    top: 470,
    bottom: -470,
    near: 10,
    far: 1500,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.26;
  sun.shadow.radius = 3;
  scene.add(sun, new T.HemisphereLight(0xf6faff, 0xe4e2dd, 1.79));

  const cube = new T.BoxGeometry();
  const leaf = new T.IcosahedronGeometry(1, 1);
  const material = new T.MeshStandardMaterial({ roughness: 0.8 });
  const focus = new T.MeshBasicMaterial({ color: 0xd1232a });
  const batches: T.InstancedMesh[] = [];
  const anchors = buildings.map(() => new T.Vector3());
  const targets = buildings.map(() => new T.Box3());
  const cursor = new T.Vector2();
  const ray = new T.Raycaster();
  let down = [0, 0];
  canvas.onpointerdown = (e) => {
    down = [e.clientX, e.clientY];
  };
  canvas.onclick = (e) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    cursor.set(
      (2 * e.offsetX) / canvas.clientWidth - 1,
      1 - (2 * e.offsetY) / canvas.clientHeight,
    );
    ray.setFromCamera(cursor, camera);
    let nearest = Infinity,
      index = -1;
    targets.forEach((box, i) => {
      const hit = ray.ray.intersectBox(box, new T.Vector3());
      if (hit && hit.distanceTo(ray.ray.origin) < nearest) {
        nearest = hit.distanceTo(ray.ray.origin);
        index = i;
      }
    });
    if (index >= 0) pick(index);
  };
  function clear() {
    for (const batch of batches) {
      scene.remove(batch);
      batch.dispose();
    }
    batches.length = 0;
  }
  function update(plan: number, selected: number) {
    clear();
    let seed = 75;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    type Part = [number, number, number, number, number, number, number];
    const boxes: Part[] = [],
      leaves: Part[] = [],
      lines: Part[] = [];
    function box(...part: Part) {
      boxes.push(part);
    }
    function tree(x: number, z: number) {
      const r = 5 + random() * 4;
      box(x, 5, z, 1, 10, 1, 0x67584a);
      leaves.push([
        x,
        11,
        z,
        r,
        r * 1.23,
        r,
        random() < 0.5 ? 0x81946a : 0x617b54,
      ]);
      leaves.push([x + r * 0.4, 15, z - 1, r * 0.73, r, r * 0.8, 0x95a677]);
    }
    box(0, -3, 0, 2300, 4, 2300, 0xbfc2c2);
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const x = i * 350,
          z = j * 266;
        box(x, 0, z, 310, 2, 226, 0xe6e6e2);
        for (let k = -4; k <= 4; k++)
          box(x + k * 39, 0, z + 133, 18, 0.2, 1, 0xffffff);
        for (let k = -3; k <= 3; k++)
          box(x + 175, 0, z + k * 38, 1, 0.2, 15, 0xffffff);
        if (!i && !j) continue;
        for (const dx of [-95, 0, 95])
          for (const dz of [-54, 54]) {
            const h = 9 + random() * 32;
            box(x + dx, h / 2, z + dz, 72, h, 83, 0xf2f2f2);
            box(x + dx, h, z + dz, 74, 1, 85, 0xffffff);
            box(x + dx, h + 2, z + dz, 38, 4, 35, 0xf1f1f1);
          }
      }
    for (const sign of [-1, 1]) {
      for (let i = -7; i <= 7; i++) {
        tree(i * 19, sign * 102);
        if (i % 4 !== 0) tree(sign * 141, i * 13);
      }
      for (let i = 0; i < 9; i++) {
        box(sign * (107 + 4 * i), 0, sign * 133, 2, 0.3, 36, 0xffffff);
        box(-sign * 175, 0, sign * (66 + 4 * i), 36, 0.3, 2, 0xffffff);
      }
      box(sign * 107, 1, 62, 44, 2, 62, 0x9eb687);
      for (let i = 0; i < 9; i++)
        tree(sign * (91 + random() * 32), 36 + random() * 54);
      box(sign * 70, 1, 23, 90, 2, 16, 0x99ab7c);
      for (let i = 0; i < 5; i++) tree(sign * (32 + i * 18), 23);
    }
    buildings.forEach(({ x, z, width: w, depth: d, height: h, floors }, i) => {
      const top = h * floors[plan] + 2;
      targets[i].set(
        new T.Vector3(x - w / 2, 0, z - d / 2),
        new T.Vector3(x + w / 2, top, z + d / 2),
      );
      anchors[i].set(x, top + 7, z);
      const frame = i === 2 ? 0xb39069 : 0xecebe5;
      for (let f = 0; f < floors[plan]; f++) {
        const y = 2 + h * f;
        box(x, y + h / 2, z, w - 2, h, d - 2, i === 0 ? 0x52636a : 0x405661);
        box(
          x,
          y + h,
          z,
          w + (i === 0 ? 6 : 1),
          1.5,
          d + (i === 0 ? 6 : 1),
          frame,
        );
        for (const s of [-1, 1]) {
          for (let a = -w / 2 + 2; a < w / 2; a += 7)
            box(
              x + a,
              y + h / 2,
              z + s * (d / 2 - 0.8),
              1.1,
              h,
              1.4,
              i === 1 ? 0x879798 : frame,
            );
          for (let a = -d / 2 + 2; a < d / 2; a += 7)
            box(x + s * (w / 2 - 0.8), y + h / 2, z + a, 1.4, h, 1.1, frame);
          if (i === 0)
            box(x, y + 3, z + s * (d / 2 + 2), w, 2.8, 0.65, 0x97a5a7);
        }
      }
      box(x, top + 1, z, w - 5, 2, d - 5, 0xa9b49c);
      box(x - 8, top + 4, z, w * 0.42, 8, d * 0.48, 0xd9d9d5);
      for (let k = 0; k < 5; k++)
        box(x + w * 0.28, top + 2, z - 12 + k * 6, w * 0.22, 2, 5, 0x4e5d63);
      if (i === selected)
        for (const s of [-1, 1]) {
          lines.push(
            [x, top + 1, z + s * (d / 2 + 2), w + 6, 2, 2, 0xffffff],
            [x + s * (w / 2 + 2), top + 1, z, 2, 2, d + 5, 0xffffff],
          );
          for (const t of [-1, 1])
            lines.push([
              x + s * (w / 2 + 3),
              top / 2,
              z + t * (d / 2 + 3),
              1.6,
              top,
              1.6,
              0xffffff,
            ]);
        }
    });
    function batch(parts: Part[], geo: T.BufferGeometry, mat: T.Material) {
      const mesh = new T.InstancedMesh(geo, mat, parts.length);
      parts.forEach(([x, y, z, w, h, d, c], i) => {
        mesh.setMatrixAt(
          i,
          new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
        );
        mesh.setColorAt(i, new T.Color(c));
      });
      mesh.castShadow = mesh.receiveShadow = mat === material;
      batches.push(mesh);
      scene.add(mesh);
    }
    batch(boxes, cube, material);
    batch(leaves, leaf, material);
    batch(lines, cube, focus);
    renderer.shadowMap.needsUpdate = true;
    draw();
  }
  function draw() {
    renderer.render(scene, camera);
    anchors.forEach((a, i) => {
      const p = a.clone().project(camera);
      pins[i].style.left =
        "clamp(78px," + (p.x + 1) * 50 + "%,calc(100% - 78px))";
      pins[i].style.top = "max(60px," + (1 - p.y) * 50 + "%)";
    });
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    const scale = Math.max(510 / w, 415 / h) / 2;
    Object.assign(camera, {
      left: -w * scale,
      right: w * scale,
      top: h * scale,
      bottom: -h * scale,
    });
    camera.updateProjectionMatrix();
    draw();
  }
  function view(overhead = false) {
    controls.target.set(0, overhead ? 0 : 67, 0);
    camera.position.set(
      ...((overhead ? [0, 900, 38] : [428, 538, 790]) as [
        number,
        number,
        number,
      ]),
    );
    controls.update();
    draw();
  }
  view();
  resize();
  controls.addEventListener("change", draw);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  return {
    update,
    view,
    snapshot() {
      draw();
      return canvas.toDataURL("image/png");
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      clear();
      cube.dispose();
      leaf.dispose();
      material.dispose();
      focus.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
