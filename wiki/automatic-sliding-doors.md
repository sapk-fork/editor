# Automatic sliding doors

An automatic sliding door is the powered glass entrance of shops, offices and hospitals: its leaves slide *out* of the opening, behind fixed side panels or along the wall, so the whole opening becomes passage. Pascal models it as a sliding door with one of four **outboard** sliding styles. It is still a door node: the same Door tool, placement rules, door panel, plan, schedules and exports apply. Patio and bypass doors, whose leaves stay inside the opening, are unchanged.

Select a door and choose **Type → Sliding**, then a **Layout** in the Slide section.

## Terms

- **Leaf**: a moving glass panel.
- **Side panel**: a fixed panel beside the opening, stored as the door's `sidelightLeft` / `sidelightRight`. In the reveal, the open leaves park behind it.
- **Transom**: a fixed light above the leaves (`transomHeight`).
- **Bi-parting**: two sides that part from the centre.
- **Telescopic**: several leaves on their own parallel tracks that move at different speeds and end stacked, so a narrow side panel can take them.
- **Reveal / face mounting**: the leaves stand in the wall opening, or on one face of the wall.
- **Operator**: the motor and track housing over the leaves.
- **Break-out (anti-panic)**: leaves that can also be pushed open like a swing door for an emergency exit.
- **Clear width**: the width a person can walk through with the door fully open.

## Layouts

The Layout row offers Patio, Bypass, **Single** and **Bi-parting**. For Single and Bi-parting, the **Panels** row sets the leaf count; more than one leaf per side makes the door telescopic.

| Layout | Panels | `slidingStyle` | `leafCount` | Preset width | Preset side panel |
| --- | --- | --- | --- | --- | --- |
| Single | 1 | `single` | 1 | 1.00 m | 1.03 m, on the parking side |
| Single | 2 | `telescopic` | 2 | 1.20 m | 0.70 m, on the parking side |
| Single | 3 | `telescopic` | 3 | 1.50 m | 0.60 m, on the parking side |
| Bi-parting | 2 | `bi-parting` | 2 | 1.10 m | 0.60 m each side |
| Bi-parting | 4 (2 + 2) | `telescopic-bi-parting` | 4 | 2.00 m | 0.60 m each side |
| Bi-parting | 6 (3 + 3) | `telescopic-bi-parting` | 6 | 2.40 m | 0.50 m each side |

Choosing a layout or a panel count writes that preset: width, side panels sized so the open leaves clear the whole opening, the **All glass** style (unless you picked another style yourself), no pull handle and an exposed operator. These are generic market sizes, not values from a standard. The **Panel** row (Left / Right) sets which way a one-sided door opens (`slideDirection`) and moves its side panel to the new parking side, so the order of the two rows does not matter; a bi-parting door has no such row.

Going back to Patio or Bypass, or changing the door type, removes the side panels and every automatic-door field (operator, mounting, floor guide, break-out). Patio gets its 1.5 m width and handle back.

## Settings

All of these are in the door panel's Slide section, except break-out (Hardware). Every field is optional: a door that does not set it stores nothing, so existing scenes load unchanged.

- **Width** (Dimensions): the opening the leaves close, 0.5 to 3 m.
- **Left / Right sidelight** (Dimensions): the side panels, from 0 up to the door's width plus 0.03 m (a leaf and its lap). Swing-door sidelights keep their 0.6 m cap.
- **Transom** (Dimensions): 0 to 0.6 m.
- **Operator**: None (a manual door, no housing), **Exposed** (a header box over the leaves), **Flush** (built into the head; only a 0.1 m cover strip shows over the leaves) or **Hidden** (nothing shows). Exposed and flush add an **Operator** paint slot, in the frame's finish until painted.
- **Operator height** (exposed only): 0.05 to 0.5 m, default 0.15 m.
- **Mounting**: **In the reveal** (default) or **On the face**. A face-mounted door stands on the wall face the door faces; flip the door for the other face.
- **Overlap** (face only): how far the closed leaves lap past each jamb and the head, 0 to 0.3 m, default 0.05 m.
- **Offset from wall** (face only): the gap between the wall face and the leaves, 0 to 0.2 m, default 0.02 m.
- **Floor guide**: **Pins** by the jambs (default), a floor **Track** under the whole run, or **None**.
- **Open**: 0 to 100 %, the `operationState` that animates the leaves.
- **Clear width**: read-only, the passage fully open, whatever the Open slider shows. It is off-centre for a single leaf or uneven side panels.
- **Break-out (anti-panic)** (Hardware): marks the leaves as emergency break-out leaves.

## How it is computed

Each side of the opening is split into equal pitches, one per leaf. Leaf `i`, counted from the parking side, rides track `i` and travels `i` pitches, so telescopic leaves move at 1 : 2 : … : n and end stacked. In the reveal, a leaf can park only within its side panel, minus the panel's frame member. When the panel is too narrow, the parked stack still covers part of the opening, and the clear width shrinks accordingly. With no side panel, a door in the reveal cannot open at all: its clear width is 0. On the face, the leaves park on the wall beside the opening and always clear it.

The 3D door, the plan, the panel's clear width, the agent tools and the usage checks all read this one computation (`packages/core/src/lib/door-sliding.ts`).

## Wall fit

The cutout is the leaves plus the side panels, the transom and, for an exposed operator in the reveal, the operator box at its top. On the face, the box sits on the wall over the leaves, so the wall must reach the box's top. When the wall is too low, only the transom shrinks; the leaves and the operator box never do. The Door tool, moving a door and pasting a door with its wall all apply this rule. For agents, `add_door` and `move_node` refuse a door that still does not fit (`wall_too_low`), `create_room` skips it with the same code, and `author_scene` reports it as a defect.

Face mounting does not reserve the wall beside the opening where the open leaves park, as for the existing sliding doors. Keep that run of wall clear of other openings and wall items yourself.

## Rendering, plan and exports

- **3D**: each leaf on its own track in front of the frame plane, on the door's front face; fixed side panels and transom; the operator box or cover strip; pins or track on the floor. The leaves follow the Open slider. The door is included in GLB export.
- **Plan**: each leaf drawn closed on its own track line, a dashed outline where it parks, and one arrow per moving side. An operator overhead is dashed: an exposed box's outline, or a flush cover's line. A break-out door adds one dashed quarter arc per leaf, hinged at its parking-side edge and swinging toward the door's front face. The plan symbol does not follow the Open slider.
- **Schedules**: the door schedule's operation reads Slide Left / Right (single leaf), Bi-parting, Telescopic Left / Right or Telescopic Bi-parting. Both door schedules list "Automatic operator" and "Break-out" in the hardware when they apply.
- **IFC**: an automatic door exports as `OperationType = USERDEFINED`. `UserDefinedOperationType` carries the layout, leaf count and direction, for example `AUTOMATIC_SLIDING_TO_LEFT`, `AUTOMATIC_BI_PARTING_SLIDING`, `AUTOMATIC_TELESCOPIC_3_LEAF_SLIDING_TO_RIGHT` or `AUTOMATIC_TELESCOPIC_6_LEAF_BI_PARTING_SLIDING`. `Pset_DoorCommon.HasDrive` is `true` when the door has an operator, and `Pset_DoorCommon.FireExit` is `true` only when break-out is on. On import, these values are read back as the same layout, leaf count and direction, and `HasDrive` as an exposed operator.

## Agents and MCP

`add_door`, `create_room`, `author_scene` and `apply_patch` take the same fields as the panel: `doorType: 'sliding'`, `slidingStyle`, `slideDirection`, `leafCount`, `sidelightLeft` / `sidelightRight`, `transomHeight`, `operator`, `operatorHeight`, `mounting`, `mountingOverlap`, `mountingOffset`, `floorGuide`, `breakOut` and `style: 'all-glass'`.

- Agent tools write no preset. An agent sets the side panels itself; give each one a leaf's width for the door to clear its opening.
- A `leafCount` the style cannot draw is refused by `add_door` (`leaf_count_mismatch`); `author_scene` writes the style's default count and reports it.
- `add_door` returns `clearWidth` (metres, fully open) and `clearSpan` (`{ left, right }`, along the door from its centre). `apply_patch` returns the same, per automatic door it created or updated, in `doorFacts`.

The `pascal-3d` skill carries the same rules for agents.

## Limits

- Width is capped at 3 m in the panel, and the transom at 0.6 m, as for the other sliding doors.
- Clear width is reported only for the automatic styles. Patio, bypass and swing doors report none. Break-out does not change the figure.
- Side panels have no break-out arcs; only the leaves do.
- The tracks stand in front of the frame plane, one leaf depth and gap apart. With three tracks, the stack can stand proud of a thin wall.
- A face-mounted operator box sits right over the leaves. With a transom taller than the leaves' overlap, the box covers the bottom of the transom on that face.
- IFC keeps that a door is automatic, not how its operator is housed: flush and hidden operators come back exposed. Mounting, floor guide and break-out are not read back.
- Not modelled: curved and revolving doors, automatic folding doors, airlocks, sensors, safety zones and the operator's mechanism.
