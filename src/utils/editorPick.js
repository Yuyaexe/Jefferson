/** Distância extra (m) para preferir prop/token quase colado no mapa. */
const NEAR_PICK_SLACK = 2.5

/**
 * Sobe na hierarquia até achar um alvo de seleção do editor.
 * @param {import('three').Object3D | null | undefined} object
 * @returns {{ kind: string, id: string } | null}
 */
export function getEditorPick(object) {
  let current = object
  while (current) {
    const kind = current.userData?.editorPick
    const id = current.userData?.editorPickId
    if (kind && id != null) return { kind, id: String(id) }
    current = current.parent
  }
  return null
}

/**
 * True se o objeto faz parte do gizmo TransformControls.
 * @param {import('three').Object3D | null | undefined} object
 */
export function isTransformControlsObject(object) {
  let current = object
  while (current) {
    if (current.isTransformControls) return true
    if (current.type === 'TransformControlsPlane') return true
    if (typeof current.type === 'string' && current.type.includes('TransformControls')) {
      return true
    }
    current = current.parent
  }
  return false
}

/**
 * True se o ray acertou o gizmo na frente (ou colado) do hit atual.
 * @param {Array<{ object: import('three').Object3D, distance: number }>} intersections
 * @param {number} hitDistance
 */
export function hitTransformControlsNear(intersections, hitDistance = 0) {
  if (!intersections?.length) return false
  return intersections.some(
    (hit) =>
      isTransformControlsObject(hit.object) && hit.distance <= hitDistance + 0.15
  )
}

/**
 * Escolhe o id a selecionar a partir das interseções do ray.
 * Props/tokens ganham prioridade sobre o ambiente quando estão perto da superfície clicada.
 * @param {Array<{ object: import('three').Object3D, distance: number }>} intersections
 * @returns {string | null}
 */
export function resolveEditorSelection(intersections) {
  if (!intersections?.length) return null

  const front = intersections[0]?.distance ?? 0
  let bestProp = null
  let bestEnv = null

  for (const hit of intersections) {
    if (isTransformControlsObject(hit.object)) continue
    const pick = getEditorPick(hit.object)
    if (!pick) continue

    if (pick.kind === 'environment') {
      if (!bestEnv) bestEnv = pick
      continue
    }

    if (pick.kind === 'prop' || pick.kind === 'token') {
      if (hit.distance <= front + NEAR_PICK_SLACK) {
        return pick.id
      }
      if (!bestProp) bestProp = pick
    }
  }

  return bestProp?.id || bestEnv?.id || null
}
