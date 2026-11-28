import type { DoorNode } from '@pascal-app/core'

type DoorStyle = Partial<DoorNode>

const glazedSegments: DoorNode['segments'] = [
  {
    type: 'glass',
    heightRatio: 1,
    columnRatios: [1],
    dividerThickness: 0.025,
    panelDepth: 0.008,
    panelInset: 0.035,
  },
]

/**
 * Map standardized IfcDoor operation values to Pascal door families, and the user-defined
 * operations Pascal writes for automatic sliding doors.
 */
export function doorStyleFromIfcOperation(
  operationType: unknown,
  userDefinedOperationType?: unknown,
): DoorStyle {
  const operation = String(operationType ?? '').toUpperCase()
  const userDefined = String(userDefinedOperationType ?? '').toUpperCase()
  if (operation === 'USERDEFINED' && userDefined.startsWith('AUTOMATIC_')) {
    const biParting = userDefined === 'AUTOMATIC_BI_PARTING_SLIDING'
    return {
      doorType: 'sliding',
      slidingStyle: biParting ? 'bi-parting' : 'single',
      leafCount: biParting ? 2 : 1,
      slideDirection: userDefined.endsWith('RIGHT') ? 'right' : 'left',
      trackStyle: 'visible',
      threshold: false,
    }
  }
  const leafCount = operation.startsWith('DOUBLE_DOOR') ? 2 : 1

  if (operation.includes('SLIDING')) {
    return {
      doorType: 'sliding',
      leafCount,
      slideDirection: operation.includes('RIGHT') ? 'right' : 'left',
      trackStyle: 'visible',
      threshold: false,
    }
  }

  if (operation.includes('FOLDING')) {
    return {
      doorType: 'folding',
      leafCount,
    }
  }

  if (operation === 'ROLLINGUP') {
    return {
      doorCategory: 'garage',
      doorType: 'garage-rollup',
      trackStyle: 'overhead',
    }
  }

  if (operation.startsWith('DOUBLE_DOOR')) {
    return { doorType: 'double', leafCount: 2 }
  }

  if (operation.includes('SWING_RIGHT')) return { hingesSide: 'right' }
  if (operation.includes('SWING_LEFT')) return { hingesSide: 'left' }
  return {}
}

/** Apply the standardized Pset_DoorCommon glazing fraction after psets load. */
export function doorGlazingStyle(door: DoorNode, glazingAreaFraction: unknown): DoorStyle {
  const fraction = Number(glazingAreaFraction)
  if (!Number.isFinite(fraction) || fraction <= 0) return {}

  return {
    doorType: door.doorType === 'double' ? 'french' : door.doorType,
    segments: glazedSegments,
    contentPadding: [0.04, 0.05],
  }
}
