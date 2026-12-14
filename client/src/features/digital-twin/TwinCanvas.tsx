import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { LotCategory, TwinProject } from "@shared/digital-twin";

export type View = "overhead" | "perspective";
type Props = {
  phase: Set<number>; focus: number; project: TwinProject; view: View; reset: number; showPlan: boolean;
  visibleCategories: Record<LotCategory, boolean>;
  selected: number | null; onSelect: (id: number) => void;
};
type Viewer = {
  frame: (view: View) => void; focus: () => void;
  applyLayers: () => void;
};

export default function TwinCanvas(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const settings = useRef(props);
  settings.current = props;
  const viewer = useRef<Viewer | null>(null);
  const [status, setStatus] = useState("Loading 3D model…");
  const project = props.project;

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setStatus("WebGL is unavailable. Lot records and project facts are still available.");
      return;
    }
    setStatus("Loading 3D model…");
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-label", "Interactive Willowbrook model");
    canvas.style.touchAction = "none";
    container.appendChild(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#edeae4");
    scene.add(new THREE.HemisphereLight(0xffffff, 0x686866, 2.3));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(1, 2, 1);
    scene.add(light);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 12000);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    const resize = new ResizeObserver(() => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resize.observe(container);

    let stopped = false;
    let model: THREE.Object3D | undefined;
    let planTexture: THREE.Texture | undefined;
    let planMaterial: THREE.MeshBasicMaterial | undefined;
    let highlight: THREE.BoxHelper | undefined;
    const lots = new Map<number, THREE.Mesh>();
    const original = new Map<number, THREE.Material | THREE.Material[]>();
    const phaseMaterial = new THREE.MeshBasicMaterial({color:0xd1232a,side:THREE.DoubleSide});
    const selectedMaterial = new THREE.MeshBasicMaterial({color:0xffaf22,side:THREE.DoubleSide});
    const raycaster = new THREE.Raycaster();
    const knownLots = new Map(project.dataset.lots.map((lot) => [lot.n, lot]));
    const materials = new Set<THREE.Material>();
    const geometries = new Set<THREE.BufferGeometry>();
    const textures = new Set<THREE.Texture>();

    function clearModel() {
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
      for (const geometry of geometries) geometry.dispose();
      textures.clear();
      materials.clear();
      geometries.clear();
    }

    let pointer: { id: number; x: number; y: number } | null = null;
    function down(event: PointerEvent) {
      pointer = event.isPrimary && event.button === 0 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
    }
    function up(event: PointerEvent) {
      const start = pointer;
      pointer = null;
      if (!start || start.id !== event.pointerId || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return;
      const box = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      ), camera);
      const [hit] = raycaster.intersectObjects([...lots.values()].filter((mesh) => mesh.visible), false);
      if (hit) settings.current.onSelect(hit.object.userData.lotId);
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointerup", up);

    async function load() {
      const manager = new THREE.LoadingManager().setURLModifier((url) => {
        if (url === project.modelUrl || url === project.planUrl || url.startsWith("blob:")) return url;
        throw new Error("External twin resource");
      });
      const loaded = await new GLTFLoader(manager).loadAsync(project.modelUrl);
      model = loaded.scene;
      let plan: THREE.Mesh | undefined;
      model.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        geometries.add(object.geometry);
        for (const material of [object.material].flat()) {
          materials.add(material);
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
        }
        if (object.name === "Preliminary_plat_base") plan = object;
        const match = /^Lot_(\d+)_(rear|front|detached)$/.exec(object.name);
        if (!match) return;
        const id = Number(match[1]);
        if (knownLots.get(id)?.type === match[2] && !lots.has(id)) {
          object.userData.lotId = id;
          lots.set(id, object); original.set(id,object.material);
        }
      });
      if (stopped) {
        clearModel();
        return;
      }
      if (!plan || lots.size !== knownLots.size) throw new Error("Incomplete twin geometry");
      planTexture = await new THREE.TextureLoader(manager).loadAsync(project.planUrl);
      if (stopped) {
        planTexture.dispose();
        return;
      }
      planTexture.flipY = false;
      planTexture.colorSpace = THREE.SRGBColorSpace;
      planTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      planMaterial = new THREE.MeshBasicMaterial({ map: planTexture, side: THREE.DoubleSide });
      plan.material = planMaterial;
      scene.add(model);
      const bounds = new THREE.Box3().setFromObject(model);
      const { center, radius } = bounds.getBoundingSphere(new THREE.Sphere());

      function frame(view: View) {
        const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
        const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
        const distance = radius * 1.06 / Math.sin(Math.min(vertical, horizontal));
        const direction = view === "overhead" ? new THREE.Vector3(0, 1, 0.0001) : new THREE.Vector3(0.75, 0.85, 1);
        camera.position.copy(center).addScaledVector(direction.normalize(), distance);
        controls.target.copy(center);
        controls.maxDistance = distance * 5;
        controls.update();
      }
      function applyLayers() {
        const { selected, showPlan, visibleCategories } = settings.current;
        if (plan) plan.visible = showPlan;
        for (const [id, mesh] of lots) {
          mesh.visible = visibleCategories[knownLots.get(id)!.type];
          mesh.material = selected === id ? selectedMaterial : settings.current.phase.has(id) ? phaseMaterial : original.get(id)!;
        }
        const active = selected == null ? undefined : lots.get(selected);
        if (active?.visible) {
          if (!highlight) {
            highlight = new THREE.BoxHelper(active, 0xca2525);
            scene.add(highlight);
          } else highlight.setFromObject(active);
          highlight.visible = true;
        } else if (highlight) highlight.visible = false;
      }
      function focus(){
        const selected=lots.get(settings.current.selected ?? -1);
        if(!selected?.visible) return;
        const target = new THREE.Box3().setFromObject(selected).getCenter(new THREE.Vector3());
        controls.target.copy(target);
        camera.position.copy(target).add(new THREE.Vector3(28,50,38));
        controls.update();
      }
      viewer.current = { frame, applyLayers, focus };
      frame(settings.current.view);
      applyLayers();
      setStatus("");
      renderer.setAnimationLoop(() => {
        controls.update();
        renderer.render(scene, camera);
      });
    }
    void load().catch(() => {
      if (!stopped) setStatus("The 3D assets could not be loaded. Lot records remain available.");
    });

    return () => {
      stopped = true;
      viewer.current = null;
      renderer.setAnimationLoop(null);
      resize.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up);
      controls.dispose(); phaseMaterial.dispose();selectedMaterial.dispose();
      highlight?.dispose();
      planMaterial?.dispose();
      planTexture?.dispose();
      clearModel();
      renderer.dispose();
      canvas.remove();
    };
  }, [project]);

  useEffect(() => { viewer.current?.frame(props.view); }, [props.view, props.reset]);
  useEffect(() => { viewer.current?.applyLayers(); }, [props.showPlan, props.visibleCategories, props.selected, props.phase]);
  useEffect(()=>{if(props.focus)viewer.current?.focus()},[props.focus]);

  return (
    <div className="relative h-[clamp(300px,55vh,650px)] overflow-hidden rounded-lg border bg-muted">
      <div ref={host} className="absolute inset-0" />
      {status && <p role="status" className="absolute inset-0 grid place-items-center px-6 text-center text-sm">{status}</p>}
    </div>
  );
}
