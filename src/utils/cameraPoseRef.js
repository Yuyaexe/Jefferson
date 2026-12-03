/**
 * Pose atual da câmera (atualizada pelo FirstPersonControls).
 * Evita re-renders do Zustand a cada frame.
 * @type {{ current: null | {
 *   x: number, y: number, z: number,
 *   lookAt: { x: number, y: number, z: number }
 * } }}
 */
export const cameraPoseRef = { current: null }
