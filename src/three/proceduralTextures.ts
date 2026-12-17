import * as THREE from 'three';

export interface ProceduralTextureSet {
  brushedMetal: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  floorGrid: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Brushed architectural metal albedo + fine directional grain
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const mCtx = metalCanvas.getContext('2d')!;
  mCtx.fillStyle = '#dce3f0';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 205 + ((y * 37) % 35);
    mCtx.fillStyle = `rgb(${shade}, ${shade + 4}, ${Math.min(255, shade + 12)})`;
    mCtx.fillRect(0, y, 256, 1);
  }
  const brushedMetal = new THREE.CanvasTexture(metalCanvas);
  brushedMetal.colorSpace = THREE.SRGBColorSpace;
  brushedMetal.wrapS = THREE.RepeatWrapping;
  brushedMetal.wrapT = THREE.RepeatWrapping;
  brushedMetal.repeat.set(2, 2);
  brushedMetal.anisotropy = aniso;

  // 2. Micro roughness map for tactile specular variation
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#707070';
  rCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const val = 88 + ((y * 19) % 64);
    rCtx.fillStyle = `rgb(${val}, ${val}, ${val})`;
    rCtx.fillRect(0, y, 256, 1);
  }
  const metalRoughness = new THREE.CanvasTexture(roughCanvas);
  metalRoughness.wrapS = THREE.RepeatWrapping;
  metalRoughness.wrapT = THREE.RepeatWrapping;
  metalRoughness.repeat.set(3, 3);
  metalRoughness.anisotropy = aniso;

  // 3. Precision studio floor grid texture
  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = 512;
  gridCanvas.height = 512;
  const gCtx = gridCanvas.getContext('2d')!;
  gCtx.fillStyle = '#0d1323';
  gCtx.fillRect(0, 0, 512, 512);
  gCtx.strokeStyle = 'rgba(66, 99, 235, 0.16)';
  gCtx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    gCtx.beginPath();
    gCtx.moveTo(i, 0);
    gCtx.lineTo(i, 512);
    gCtx.stroke();
    gCtx.beginPath();
    gCtx.moveTo(0, i);
    gCtx.lineTo(512, i);
    gCtx.stroke();
  }
  gCtx.strokeStyle = 'rgba(128, 90, 213, 0.28)';
  gCtx.lineWidth = 2;
  gCtx.strokeRect(0, 0, 512, 512);
  const floorGrid = new THREE.CanvasTexture(gridCanvas);
  floorGrid.colorSpace = THREE.SRGBColorSpace;
  floorGrid.wrapS = THREE.RepeatWrapping;
  floorGrid.wrapT = THREE.RepeatWrapping;
  floorGrid.repeat.set(14, 14);
  floorGrid.anisotropy = aniso;

  // 4. Soft radial contact shadow decal under hero plinth
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(5, 8, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(5, 8, 18, 0.28)');
  grad.addColorStop(1, 'rgba(5, 8, 18, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  return {
    brushedMetal,
    metalRoughness,
    floorGrid,
    contactShadow,
    dispose: () => {
      brushedMetal.dispose();
      metalRoughness.dispose();
      floorGrid.dispose();
      contactShadow.dispose();
    },
  };
}
