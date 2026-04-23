# PocketSized UI Architecture & Wireframe (First Pass)

## 1) Global App Shell

- **Window frame + title bar**
  - Project name + unsaved indicator
  - Save/status
  - Window controls

- **Top command rail (global)**
  - Primary actions: New, Open, Save, Share, Undo/Redo
  - Export: PNG | PDF | MP4
  - View controls: Zoom, Grid, Rulers, Snap, Fullscreen Preview
  - Search/command palette shortcut (`⌘/Ctrl + K`)

- **Body = 3 columns + optional bottom strip**
  - `Left Rail`: project/project-tree
  - `Canvas`: center scene editor
  - `Right Rail`: inspector + layers + properties
  - `Bottom Timeline/Notes strip` (contextual, collapsible)

---

## 2) Left Rail (Navigator)

### Purpose
Primary project organization and page hierarchy.

### Core regions
1. **Workspace selector**
   - Recent projects
   - Shared spaces
   - Create project / import project

2. **Project tree**
   - Project
     - Sections
     - Pages
       - Scenes / frames
       - Components (optional)
   - Folder-like behavior for large projects

3. **Template quick list**
   - Favorite templates
   - Suggested for current project type

4. **Local assets quick bucket**
   - Recently used images/videos/fonts
   - Drag source into canvas

### States
- Collapsed (icon rail)
- Expanded (full labels)
- Search and filter within tree
- Multi-select for move/rename/duplicate/delete

### Interactions
- `+` add page at level
- drag to reorder between sections
- right-click context menu (Rename, Duplicate, Move, Delete, Lock)
- breadcrumb when in focused page context

---

## 3) Canvas Center (Primary editor)

### Surface
- Responsive, high-fidelity stage with viewport guides
- Pixel grid + safe area overlays
- Zoom control and pan
- Selection mode, text mode, media mode

### Top of canvas
- Scene title in place
- “Template / page” metadata chip
- Quick action chips: Duplicate, Background, Transitions, Duration

### Main canvas layers
- Base background
- Content blocks:
  - Rich text
  - Image
  - Video
  - Shape
  - Chart
  - Widget
- Resize handles + snap guides
- Alignment and spacing guides

### Right-click / contextual
- Cut, copy, paste
- Bring forward / send backward
- Reset transforms / Auto align
- Lock / hide / delete

### Canvas modes
1. **Edit mode**
2. **Presenter mode** (clean, hide tools)
3. **Export preview mode**

### UX notes
- Avoid clutter: advanced tools should live in inspector
- Keep handles large enough for touch/trackpad comfort

---

## 4) Right Rail (Inspector + Layers)

### Right rail regions (tabs)
- **Layers**
  - Ordered list
  - Visibility, lock, opacity toggles
  - Grouping and quick search

- **Properties**
  - selected object controls:
    - size/position/rotation/opacity
    - fill/stroke/blur
    - text style (font, weight, size, leading, color)
    - media controls (crop, fit, trim)

- **Design tokens / theme**
  - colors, gradients, shadows, shadows presets
  - reusable styles

- **Notes**
  - threaded comments and user annotations
  - inline markers tied to canvas objects

### State behavior
- Collapsible width (`320px`, `420px` presets)
- Selective pinning
- Right rail hidden on small widths

---

## 5) Bottom Strip (Optional: Timeline + Publish)

### Timeline mode
- Frame order and duration bars
- Scene transitions preview
- Rehearse sequence button

### Collaboration mode
- Activity feed for comments
- Presence dots
- Version checkpoints

### Notes mode (if not right rail)
- Global notes per scene/project

---

## 6) Core Flows (Mockup-to-Flow)

### A. First-run flow
1. Open app → home shell
2. Start with template or blank scene
3. Sidebar opens with last project
4. Canvas has one onboarding callout
5. User edits content → preview
6. Export in one step

### B. Build flow
1. Left rail select page
2. Add media via quick assets drag/drop
3. Edit in canvas
4. Tune in inspector
5. Add notes
6. Reorder pages
7. Preview sequence

### C. Export flow
1. Click Export
2. Choose target: PNG / PDF / MP4
3. Configure settings
4. Render progress
5. Delivery to local folder

---

## 7) Wireframe Skeleton (ASCII)

```text
+-----------------------------------------------------------------------------------------+
| [Title/Status]        [Undo] [Redo] [Search] [Export] [Settings]                         |
+-----------------------------------------------------------------------------------------+
| [Nav ▸] |   Project / Page Tree            |        Canvas Stage Area            |[Props ▸] |
|         |----------------------------------|------------------------------------|--------- |
|         |  - Project A                     |                                    | Layers   |
|         |  - Section 1                     |                                    | - Obj 1  |
|         |    - Page 1                      |                                    | - Obj 2  |
|         |  - Section 2                     |                                    |         |
|         |  Templates                      |   [selection + rulers + guides]     | Styles   |
|         |  Assets                         |   [editable artboard]               | - Style |
|         |                                  |                                    |         |
+-----------------------------------------------------------------------------------------+
| Timeline / Notes / Collaboration strip (optional, collapsible)                            |
+-----------------------------------------------------------------------------------------+
```

---

## 8) Interaction Principles for this pass

- Default states are minimal and readable.
- Advanced affordances are discoverable but not aggressive.
- Left/right rails should never hide canvas intent.
- Keep navigation, export, and preview actions one click from current context.
- Consistent keybindings across panels.

---

## 9) Iteration plan (what to build next)

1. Finalize spacing scale and typography stack.
2. Lock panel widths and collapse states.
3. Define object-level inspector fields and defaults.
4. Wire export modal with presets.
5. Add first-pass motion spec (panel and focus transitions).
6. Produce clickable prototype screens from this skeleton.
