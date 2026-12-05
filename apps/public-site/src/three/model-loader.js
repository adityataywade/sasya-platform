/**
 * GLB/glTF + Draco Loader Pipeline
 * Ready for Phase 4 CAD/GLB drop-in when engineering delivers the final SCR Alpha A1 asset.
 * Returns null cleanly when no external GLB URL is configured so zero 404 errors occur.
 */

export async function loadOptionalRobotGLB(modelUrl, dracoDecoderPath = './draco/') {
  if (!modelUrl) return null;

  const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/loaders/DRACOLoader.js'),
  ]);

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(dracoDecoderPath);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  try {
    const gltf = await gltfLoader.loadAsync(modelUrl);
    return gltf;
  } finally {
    dracoLoader.dispose();
  }
}

