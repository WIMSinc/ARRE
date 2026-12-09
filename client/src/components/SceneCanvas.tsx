import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Button } from "@/components/ui/button";
import type { SceneDetails, Vector } from "@shared/scene";

type Props = Pick<SceneDetails, "hotspots" | "viewpoint"> & {
  url: string;
  onPlace?: (position: Vector) => void;
  onCapture?: (viewpoint: NonNullable<SceneDetails["viewpoint"]>) => void;
};

function disposeModel(model: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of [object.material].flat()) materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) textures.add(value);
    }
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
  for (const geometry of geometries) geometry.dispose();
}

export default function SceneCanvas({ url, viewpoint, hotspots, onPlace, onCapture }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlePlace = useRef(onPlace);
  handlePlace.current = onPlace;
  const cameraState = useRef<{ camera: THREE.PerspectiveCamera; controls: OrbitControls }>();
  const markerState = useRef<{ group: THREE.Group; radius: number }>();
  const [status, setStatus] = useState<"loading" | "ready" | "webgl" | "error">("loading");

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setStatus("webgl");
      return;
    }
    setStatus("loading");
    const abort = new AbortController();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#171717");
    scene.add(new THREE.HemisphereLight(0xffffff, 0x686868, 2.2));
    const light = new THREE.DirectionalLight(0xffffff, 2.5);
    light.position.set(5, 10, 7);
    scene.add(light);
    const markerGroup = new THREE.Group();
    scene.add(markerGroup);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 1000);
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-label", "Interactive property model");
    canvas.style.touchAction = "none";
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    cameraState.current = { camera, controls };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(canvas);
    const resize = new ResizeObserver(() => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    });
    resize.observe(container);

    let model: THREE.Object3D | undefined;
    const raycaster = new THREE.Raycaster();
    let start: { x: number; y: number } | undefined;
    const pointerDown = (event: PointerEvent) => {
      start = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined;
    };
    const pointerUp = (event: PointerEvent) => {
      if (!handlePlace.current || !start || !model ||
          Math.hypot(start.x - event.clientX, start.y - event.clientY) > 5) return;
      const bounds = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(
        (event.clientX - bounds.left) / bounds.width * 2 - 1,
        1 - (event.clientY - bounds.top) / bounds.height * 2,
      ), camera);
      const [hit] = raycaster.intersectObject(model, true);
      if (hit) handlePlace.current(hit.point.toArray());
    };
    canvas.addEventListener("pointerdown", pointerDown);
    canvas.addEventListener("pointerup", pointerUp);

    async function load() {
      const response = await fetch(url, { signal: abort.signal });
      if (!response.ok) throw new Error("Model unavailable");
      const loader = new GLTFLoader();
      // Uploaded GLBs must be self-contained. Block any external references a loader still encounters.
      loader.manager = new THREE.LoadingManager().setURLModifier((resource) => {
        if (!resource.startsWith("blob:") && !resource.startsWith("data:")) {
          throw new Error("External model resource");
        }
        return resource;
      });
      const { scene: loaded } = await loader.parseAsync(await response.arrayBuffer(), "");
      if (abort.signal.aborted) {
        disposeModel(loaded);
        return;
      }
      model = loaded;
      scene.add(model);
      const bounds = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
      const radius = Math.max(bounds.radius, 0.01);
      camera.near = radius / 1000;
      camera.far = radius * 1000;
      camera.updateProjectionMatrix();
      controls.target.copy(bounds.center);
      camera.position.copy(bounds.center).add(new THREE.Vector3(1, 0.65, 1).normalize().multiplyScalar(radius * 3.6));
      controls.update();
      markerState.current = { group: markerGroup, radius };
      renderer.setAnimationLoop(() => {
        controls.update();
        renderer.render(scene, camera);
      });
      setStatus("ready");
    }

    void load().catch(() => {
      if (!abort.signal.aborted) setStatus("error");
    });
    return () => {
      abort.abort();
      resize.disconnect();
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointerup", pointerUp);
      renderer.setAnimationLoop(null);
      controls.dispose();
      if (model) disposeModel(model);
      renderer.dispose();
      canvas.remove();
      cameraState.current = undefined;
      markerState.current = undefined;
    };
  }, [url]);

  useEffect(() => {
    const state = cameraState.current;
    if (status !== "ready" || !state || !viewpoint) return;
    state.camera.position.fromArray(viewpoint.position);
    state.controls.target.fromArray(viewpoint.target);
    state.controls.update();
  }, [status, viewpoint]);

  useEffect(() => {
    const markers = markerState.current;
    if (!markers || status !== "ready" || hotspots.length === 0) return;
    const geometry = new THREE.SphereGeometry(markers.radius * 0.025, 12, 8);
    const material = new THREE.MeshBasicMaterial({ color: "#f87171", depthTest: false });
    for (const hotspot of hotspots) {
      const marker = new THREE.Mesh(geometry, material);
      marker.position.fromArray(hotspot.position);
      marker.renderOrder = 1;
      markers.group.add(marker);
    }
    return () => {
      markers.group.clear();
      geometry.dispose();
      material.dispose();
    };
  }, [status, hotspots]);

  return (
    <div>
      <div className="relative h-72 overflow-hidden rounded-lg bg-slate-900 sm:h-96">
        <div ref={host} className="absolute inset-0" />
        {status !== "ready" && (
          <div role="status" className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-slate-200">
            {status === "loading" && "Loading model…"}
            {status === "webgl" && "This browser needs WebGL to display the 3D model."}
            {status === "error" && "This model could not be displayed. Try a self-contained GLB with standard meshes and textures."}
          </div>
        )}
      </div>
      {status === "ready" && onCapture && (
        <Button className="mt-3" variant="outline" onClick={() => {
          const state = cameraState.current;
          if (state) onCapture({ position: state.camera.position.toArray(), target: state.controls.target.toArray() });
        }}>Use current view as starting point</Button>
      )}
    </div>
  );
}
