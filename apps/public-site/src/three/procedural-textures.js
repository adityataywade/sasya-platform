import * as THREE from 'three';

/**
 * Generates compact, self-contained procedural textures for the PV cells and industrial deck
 * so the 3D hero requires zero external texture downloads.
 */
export function createHeroTextures(maxAnisotropy = 4) {
  const textures = [];

  // 1. Photovoltaic monocrystalline cell texture (512x512)
  const pvCanvas = document.createElement('canvas');
  pvCanvas.width = 512;
  pvCanvas.height = 512;
  const pvCtx = pvCanvas.getContext('2d');

  pvCtx.fillStyle = '#0f283d';
  pvCtx.fillRect(0, 0, 512, 512);

  const cols = 6;
  const rows = 10;
  const padX = 4;
  const padY = 3;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = c * cellW + padX;
      const y = r * cellH + padY;
      const w = cellW - padX * 2;
      const h = cellH - padY * 2;

      const grad = pvCtx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#12334e');
      grad.addColorStop(0.5, '#174060');
      grad.addColorStop(1, '#0e283f');
      pvCtx.fillStyle = grad;
      pvCtx.fillRect(x, y, w, h);

      // Subtle vertical busbars
      pvCtx.fillStyle = 'rgba(182, 210, 232, 0.28)';
      pvCtx.fillRect(x + w * 0.25, y, 1, h);
      pvCtx.fillRect(x + w * 0.5, y, 1, h);
      pvCtx.fillRect(x + w * 0.75, y, 1, h);

      // Fine cell border
      pvCtx.strokeStyle = 'rgba(165, 200, 224, 0.22)';
      pvCtx.lineWidth = 1;
      pvCtx.strokeRect(x, y, w, h);
    }
  }

  const pvTexture = new THREE.CanvasTexture(pvCanvas);
  pvTexture.colorSpace = THREE.SRGBColorSpace;
  pvTexture.wrapS = THREE.RepeatWrapping;
  pvTexture.wrapT = THREE.RepeatWrapping;
  pvTexture.anisotropy = maxAnisotropy;
  textures.push(pvTexture);

  // 2. Industrial ground grid texture (512x512)
  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = 512;
  gridCanvas.height = 512;
  const gCtx = gridCanvas.getContext('2d');

  gCtx.fillStyle = '#0d1a29';
  gCtx.fillRect(0, 0, 512, 512);

  gCtx.strokeStyle = 'rgba(167, 216, 142, 0.08)';
  gCtx.lineWidth = 1;
  const step = 64;
  for (let i = 0; i <= 512; i += step) {
    gCtx.beginPath();
    gCtx.moveTo(i, 0);
    gCtx.lineTo(i, 512);
    gCtx.stroke();

    gCtx.beginPath();
    gCtx.moveTo(0, i);
    gCtx.lineTo(512, i);
    gCtx.stroke();
  }

  gCtx.strokeStyle = 'rgba(36, 61, 88, 0.45)';
  gCtx.lineWidth = 2;
  gCtx.strokeRect(0, 0, 512, 512);

  const groundTexture = new THREE.CanvasTexture(gridCanvas);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.wrapS = THREE.RepeatWrapping;
  groundTexture.wrapT = THREE.RepeatWrapping;
  groundTexture.repeat.set(16, 16);
  groundTexture.anisotropy = maxAnisotropy;
  textures.push(groundTexture);

  return {
    pvTexture,
    groundTexture,
    dispose() {
      textures.forEach((tex) => tex.dispose());
    },
  };
}

