import {
  type DoorNode,
  getDoorOpeningSize,
  isOutboardSlidingStyle,
  openingHostFacing,
} from '@pascal-app/core'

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

/** The user-defined operations the exporter writes for automatic sliding doors. */
const AUTOMATIC_SLIDING: Record<string, DoorStyle> = {
  AUTOMATIC_SLIDING_TO_LEFT: { slidingStyle: 'single', leafCount: 1, slideDirection: 'left' },
  AUTOMATIC_SLIDING_TO_RIGHT: { slidingStyle: 'single', leafCount: 1, slideDirection: 'right' },
  AUTOMATIC_BI_PARTING_SLIDING: {
    slidingStyle: 'bi-parting',
    leafCount: 2,
    slideDirection: 'left',
  },
  // IFC has no leaf count: the exporter writes a telescopic door's in its operation.
  AUTOMATIC_TELESCOPIC_2_LEAF_SLIDING_TO_LEFT: {
    slidingStyle: 'telescopic',
    leafCount: 2,
    slideDirection: 'left',
  },
  AUTOMATIC_TELESCOPIC_2_LEAF_SLIDING_TO_RIGHT: {
    slidingStyle: 'telescopic',
    leafCount: 2,
    slideDirection: 'right',
  },
  AUTOMATIC_TELESCOPIC_3_LEAF_SLIDING_TO_LEFT: {
    slidingStyle: 'telescopic',
    leafCount: 3,
    slideDirection: 'left',
  },
  AUTOMATIC_TELESCOPIC_3_LEAF_SLIDING_TO_RIGHT: {
    slidingStyle: 'telescopic',
    leafCount: 3,
    slideDirection: 'right',
  },
  AUTOMATIC_TELESCOPIC_4_LEAF_BI_PARTING_SLIDING: {
    slidingStyle: 'telescopic-bi-parting',
    leafCount: 4,
    slideDirection: 'left',
  },
  AUTOMATIC_TELESCOPIC_6_LEAF_BI_PARTING_SLIDING: {
    slidingStyle: 'telescopic-bi-parting',
    leafCount: 6,
    slideDirection: 'left',
  },
}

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
  const automatic = Object.hasOwn(AUTOMATIC_SLIDING, userDefined)
    ? AUTOMATIC_SLIDING[userDefined]
    : undefined
  if (operation === 'USERDEFINED' && automatic) {
    return {
      doorType: 'sliding',
      ...automatic,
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

/**
 * An automatic sliding door read back with Pset_DoorCommon.HasDrive gets the exposed operator the
 * door panel gives it: IFC says the door is powered, not how its operator is housed.
 */
export function doorDriveStyle(door: DoorNode, hasDrive: unknown): DoorStyle {
  const powered = hasDrive === true || String(hasDrive).toUpperCase() === 'T'
  return powered && door.doorType === 'sliding' && isOutboardSlidingStyle(door.slidingStyle)
    ? { operator: 'exposed' }
    : {}
}

/** A door's IFC4 IfcDoorPanelProperties and IfcDoorLiningProperties.TransomOffset (metres). */
export type IfcDoorLights = {
  panels: Array<{ operation?: unknown; position?: unknown; width?: unknown }>
  transomOffset?: number
}

/**
 * The fixed side panels and transom of a door whose overall size spans them: each FIXEDPANEL
 * IfcDoorPanelProperties at the LEFT or RIGHT is a side panel of its PanelWidth share of the overall
 * width, and the lining's TransomOffset the leaves' height under the transom. The leaves keep the
 * rest. A family without side panels or transom, or panels that leave the leaves no width, keep
 * the overall size. `cutCentred`: the door was placed at its cutout's centre, not its leaves'.
 */
export function doorLightsStyle(
  door: DoorNode,
  lights: IfcDoorLights,
  cutCentred: boolean,
): DoorStyle {
  const share = (position: string) =>
    lights.panels
      .filter(
        (panel) =>
          String(panel.operation ?? '').toUpperCase() === 'FIXEDPANEL' &&
          String(panel.position ?? '').toUpperCase() === position,
      )
      .reduce((sum, panel) => {
        const width = Number(panel.width)
        return Number.isFinite(width) && width > 0 ? sum + width : sum
      }, 0)
  const sidelightLeft = share('LEFT') * door.width
  const sidelightRight = share('RIGHT') * door.width
  const offset = lights.transomOffset
  const transomHeight =
    offset !== undefined && offset > 0 && offset < door.height ? door.height - offset : 0
  const width = door.width - sidelightLeft - sidelightRight
  const sides = sidelightLeft + sidelightRight > 0 && width > 0
  if (!sides && transomHeight === 0) return {}

  const style: DoorStyle = {
    ...(sides ? { width, sidelightLeft, sidelightRight } : {}),
    ...(transomHeight > 0 ? { height: door.height - transomHeight, transomHeight } : {}),
  }
  // Only a family that frames its leaves with fixed lights takes them: its cutout keeps the size.
  const next = { ...door, ...style }
  const size = getDoorOpeningSize(next)
  if (
    Math.abs(size.width - door.width) > 1e-6 ||
    Math.abs(size.height - size.headHeight - door.height) > 1e-6
  ) {
    return {}
  }
  const [x, y, z] = door.position
  return {
    ...style,
    position: [
      cutCentred ? x + size.leafOffsetX * openingHostFacing(next) : x,
      y - transomHeight / 2,
      z,
    ],
  }
}
