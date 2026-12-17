import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { afterDraw, detectSoftwareGl } from './glHelpers';
import { createProceduralTextureSet } from './proceduralTextures';
import {
  createKineticPavilion,
  FinishPreset,
} from './architecturalSculpture';

export type CameraPreset = 'hero' | 'top' | 'detail';

const PRESET_VIEWS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [5.4, 3.6, 6.2], target: [0, 1.95, 0] },
  top: { pos: [0.15, 7.6, 1.4], target: [0, 1.6, 0] },
  detail: { pos: [2.5, 2.7, 2.9], target: [0, 2.38, 0] },
};

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();

export class StudioSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private clock: THREE.Clock;
  private textures: ReturnType<typeof createProceduralTextureSet>;
  private pavilion: ReturnType<typeof createKineticPavilion>;
  private floorMesh: THREE.Mesh;
  private shadowMesh: THREE.Mesh;
  private resizeObserver: ResizeObserver;

  private isSoftwareGl = false;
  private disposed = false;
  private rafId: number | null = null;
  private needsRender = true;
  private autoRotate = true;
  private targetExplode = 0;
  private currentExplode = 0;
  private elapsed = 0;

  private transitioningCamera = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.clock = new THREE.Clock();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.isSoftwareGl = detectSoftwareGl(this.renderer);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const bgColor = new THREE.Color('#0c1222');
    this.scene.background = bgColor;
    this.scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.028);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    this.camera.position.set(...PRESET_VIEWS.hero.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 14.5;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.target.set(...PRESET_VIEWS.hero.target);
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.addEventListener('start', () => {
      this.transitioningCamera = false;
      this.requestRender();
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    // IBL environment for reflections
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    // 3-point warm/cool architectural lighting
    const hemi = new THREE.HemisphereLight('#bfd7ff', '#131a2c', 0.65);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2df', 2.4);
    keyLight.position.set(6, 9, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(this.isSoftwareGl ? 1024 : 2048, this.isSoftwareGl ? 1024 : 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60a5fa', 1.25);
    rimLight.position.set(-6, 4.5, -5);
    this.scene.add(rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const areaLight = new THREE.RectAreaLight('#8b5cf6', 2.2, 4.5, 2.2);
      areaLight.position.set(-3.5, 3.2, 3.2);
      areaLight.lookAt(0, 1.8, 0);
      this.scene.add(areaLight);
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextureSet(maxAniso);

    // Studio floor + radial contact shadow decal
    const floorGeo = new THREE.PlaneGeometry(46, 46);
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.floorGrid,
      roughness: 0.85,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    const shadowGeo = new THREE.PlaneGeometry(5.8, 5.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.005;
    this.scene.add(this.shadowMesh);

    this.pavilion = createKineticPavilion(this.textures, this.isSoftwareGl);
    this.scene.add(this.pavilion.group);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.scheduleNextFrame();
  }

  public getIsSoftwareGl(): boolean {
    return this.isSoftwareGl;
  }

  public requestRender(): void {
    this.needsRender = true;
  }

  public setExplode(amount: number): void {
    this.targetExplode = Math.max(0, Math.min(1, amount));
    this.requestRender();
  }

  public setFinish(finish: FinishPreset): void {
    this.pavilion.applyFinish(finish);
    this.requestRender();
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    this.controls.autoRotate = enabled;
    this.requestRender();
  }

  public setCameraPreset(preset: CameraPreset): void {
    const view = PRESET_VIEWS[preset];
    _goalPos.set(...view.pos);
    _goalTarget.set(...view.target);
    this.transitioningCamera = true;
    this.requestRender();
  }

  public captureSnapshotDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.tick());
  }

  private tick(): void {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    if (Math.abs(this.currentExplode - this.targetExplode) > 0.0005) {
      this.currentExplode = THREE.MathUtils.damp(
        this.currentExplode,
        this.targetExplode,
        6,
        dt
      );
      this.pavilion.updateExplode(this.currentExplode);
      this.needsRender = true;
    }

    if (this.transitioningCamera) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _goalPos.x, 5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _goalPos.y, 5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _goalPos.z, 5, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _goalTarget.x, 5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _goalTarget.y, 5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _goalTarget.z, 5, dt);
      if (
        this.camera.position.distanceTo(_goalPos) < 0.02 &&
        this.controls.target.distanceTo(_goalTarget) < 0.02
      ) {
        this.transitioningCamera = false;
      }
      this.needsRender = true;
    }

    this.pavilion.updateAnimation(this.elapsed, this.currentExplode);
    this.controls.update();

    if (this.needsRender || this.autoRotate) {
      this.renderer.render(this.scene, this.camera);
      this.needsRender = false;
    }

    if (this.isSoftwareGl) {
      afterDraw(this.renderer, () => this.scheduleNextFrame());
    } else {
      this.scheduleNextFrame();
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.pavilion.dispose();
    this.floorMesh.geometry.dispose();
    (this.floorMesh.material as THREE.Material).dispose();
    this.shadowMesh.geometry.dispose();
    (this.shadowMesh.material as THREE.Material).dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
