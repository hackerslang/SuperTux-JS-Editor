# SuperTux-JS Editor Implementation - Complete Index

## 📋 Overview

This directory contains an in-progress Phaser adaptation of the SuperTux level
editor (`editor.cpp` / `editor.hpp`). The current behavior and limitations are
described below; the older implementation documents and statistics are
historical and may describe features that are not yet available.

**Implementation Date**: December 22, 2024
**Source**: SuperTux GitHub editor (https://github.com/SuperTux/supertux/tree/master/src/editor)
**Total Code**: 1,080 lines
**Total Documentation**: 37 KB

## 📂 File Structure

```
SuperTux-JS-Editor/
├── src/scenes/
│   ├── editorscene.js                    [MAIN - 869 lines]
│   └── editor/
│       ├── toolbox_widget.js             [70 lines]
│       ├── layers_widget.js              [47 lines]
│       ├── overlay_widget.js             [48 lines]
│       └── toolbar_widget.js             [46 lines]
│
├── EDITOR_IMPLEMENTATION.md              [Complete guide - 9.6 KB]
├── IMPLEMENTATION_STATUS.md              [Status & checklist - 8.2 KB]
├── EDITOR_QUICK_REFERENCE.md             [API reference - 7.5 KB]
├── MAPPING_CPLUS_PLUS_TO_JS.md           [C++ comparison - 11.7 KB]
└── README_EDITOR.md                      [This file]
```

## 📖 Documentation Guide

Choose the right document based on your needs:

### 1. **For Getting Started** → [EDITOR_QUICK_REFERENCE.md](EDITOR_QUICK_REFERENCE.md)
- Quick start guide
- API method reference
- Keyboard shortcuts
- Code examples
- Troubleshooting

**Start here if you want to:**
- Get the editor running quickly
- Look up a specific method
- See keyboard shortcuts
- Find code examples

### 2. **For Complete Details** → [EDITOR_IMPLEMENTATION.md](EDITOR_IMPLEMENTATION.md)
- Full architecture overview
- Component descriptions
- State management details
- Feature explanations
- Integration requirements
- Extension guide
- Performance notes

**Start here if you want to:**
- Understand the full architecture
- Extend the editor
- Implement new features
- Understand design patterns

### 3. **For Project Planning** → [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md)
- What's implemented (68+ features)
- What's not implemented
- Integration checklist
- Testing checklist
- Known issues and TODOs
- Code quality notes

**Start here if you want to:**
- See what's done vs. pending
- Plan next features
- Create a development roadmap
- Track integration progress

### 4. **For C++ Developers** → [MAPPING_CPLUS_PLUS_TO_JS.md](MAPPING_CPLUS_PLUS_TO_JS.md)
- Class-to-class mapping
- Variable mapping (40+ items)
- Method mapping (20+ items)
- Design pattern transformations
- Code size comparison
- Compatibility notes

**Start here if you want to:**
- Understand C++ to JS conversion
- Port new features from C++
- Compare implementations
- Maintain compatibility

## 🎯 Core Implementation

### Main EditorScene Class (`src/scenes/editorscene.js`)

The scene includes editor lifecycle and interaction methods, some of which
remain placeholders:

#### Lifecycle Methods
- `constructor()` - Initialize all state
- `preload()` - Load assets
- `create()` - Setup scene
- `update(time, delta)` - Frame updates
- `shutdown()` - Cleanup

#### Level Management
- `levelFromNothing()` - Create blank level
- `loadLevel(filename)` - Load level file
- `saveLevel(filename, switchFile)` - Save to file
- `reloadLevel()` - Reload current
- `removeAutosaveFile()` - Clean autosave

`SectorParser.fromNothing(level)` creates a blank 40-by-25-tile sector.
`SectorParser.fromData(data, level)` accepts both current `tilemaps` sector
data and older sectors with a top-level `data` grid. Legacy metadata is
preserved, and top-level `fillTilesForegrounds` is attached to the tilemap.
Use the toolbar's Open button to import a project sector JSON file and Save
or Ctrl+S to download the edited sector JSON. Both current `tilemaps` data and
legacy top-level `data` are supported; other sector metadata is preserved.
The editor does not import `0index.json` or native SuperTux level files.
Opening another file warns before discarding unsaved changes. Invalid files
leave the current sector untouched. Saving is a browser download, not an
in-place overwrite; autosaving is not available.
On startup, the editor shows the blank sector's grid and player spawn.
The layout uses the supplied SuperTux editor icons: a toolbar at the top,
a tile palette on the right, and a layer bar along the bottom. New sectors
show a snowy background until background or gradient layers are added. Loaded
sector backgrounds and gradients are rendered in the editor.

Snow, rain, thunderstorm, and cloud layers can be added from the layer bar.
Right-click a weather layer to change its settings or delete it; changes support
undo and redo. Save exports them in the sector JSON's `weatherLayers` array, for
example `{"type":"rain","enabled":true,"z-pos":100,"intensity":1,"angle":45,"speed":1}`.
The editor and gameplay render the same weather, with viewport-wrapped
particles and lightning flashes. This Phaser adaptation uses SuperTux's particle
assets and behavior as a reference; rain collision/splashes, thunder audio,
lightning tile electrification, and SuperTux scripts are not simulated.
The project cursor shows hover and click states and the current tile-tool icon;
it remains visible while editing.
Use the mouse wheel to pan vertically, Shift+wheel to pan horizontally, and
hold the arrow keys or WASD to pan in any direction. Ctrl slows arrow-key
panning and right Shift speeds it up. Ctrl+plus/minus zooms; the wheel never
changes zoom. The selected tile or rectangular tile pattern appears as a
translucent preview over the editable grid. Tiles in the palette are highlighted
on hover and selection. The bottom bar lists tilemaps in depth order:
click a numbered layer to select it, click `+` to choose a layer type, and
scroll over the bar to reach more layers. The menu lists SuperTux's layer
types. Tilemap, Background and Gradient can be added; the other choices are marked
unavailable. Delete removes a
selected tilemap (but not the last one). Right-click a tilemap to edit its name,
integer Z-position, solidity, size, resize offsets, alpha and RGBA tint.
Use the color picker for tint RGB and the separate field for tint alpha. Resize
offsets shift tiles in tile units; resizing is limited to 1,000,000 tiles per
layer. Speed, draw target (`normal` or `lightmap`), path reference, starting
node and running are saved as metadata only and are not simulated in this
editor. Path creation and editing are not supported. Settings changes can be
undone and redone. Right-click a background or gradient to edit or delete it.
Background settings include image paths, alignment, fill, parallax, scrolling,
offsets and RGBA colour. Choose a bundled background from the paged
dropdown or enter a custom image path. Surface presets use their base image;
surface effects are not simulated. Gradients have RGBA colours and viewport or
whole-sector directions. Enter RGBA as four comma-separated numbers from 0 to
1. Images must be accessible at their paths from the editor server. Draw target
and blend mode are saved as metadata only; lightmap and blend effects are not
simulated. The editor saves its sector JSON, not native SuperTux level files.
The layer behaviour follows SuperTux's
[`Background`](https://github.com/SuperTux/supertux/blob/master/src/object/background.cpp)
and [`Gradient`](https://github.com/SuperTux/supertux/blob/master/src/object/gradient.cpp)
objects.
Other object types
are not shown in the bar, and layer visibility controls are not implemented.
The selected tilemap is available through `layersWidget.getSelectedTilemap()`.
The right-hand toolbox displays the SuperTux tile groups from
`assets/images/tiles.json`, a compact JSON representation of the original
`assets/images/tiles.strf` S-expression structure, for new sectors, or the selected layer's tilesets
(the sector's tilesets when the layer does not define its own) for legacy
sectors. Click or drag over the palette to select a rectangular group of tile

When saving a catalog-based sector, the editor writes Phaser-compatible
`tilesets` for the images used by its tilemaps and remaps catalog tile IDs to
their image-sheet gids. The `catalogTileIds` mapping restores the original IDs
when the sector is reopened in the editor. Image paths are relative to the app
root; the exported JSON does not contain the image files. Tiles that cannot be
represented by a 32-by-32 Phaser tile cause an explicit save error. Click or drag over the palette to select a rectangular group of tile
IDs; scroll the wheel or drag the scrollbar to see more, and use the arrows or
wheel over the group name to switch groups. The selection is
available via `toolboxWidget.getTiles()`, `selectionWidth`, and
`selectionHeight`. The selected tileset path is saved with the sector.
Click **Tiles** or **Objects** at the top right to open a centered group
selector; choose a group, or dismiss it with Cancel or Escape. The arrow
keys, Enter, and mouse wheel also work in the selector. The object groups
come from `assets/images/editor/objects.stoi`; unavailable object preview
images are shown as text. Scroll over the object palette or drag its scrollbar
to reach objects that do not fit on screen. The editor scales to fit the window.
Use **Toggle tile / object mode** in the toolbar to switch between the last
tile and object groups. Tile mode restores the current tile brush; object mode
selects the tool for moving existing objects. Choose an object in the palette,
then click the sector grid to place copies; choose the arrow tool to move
objects again. The eraser removes placed objects, and Delete removes a selected
object; both support undo and redo. The player spawn cannot be erased.
The path-node button is shown but unavailable until a compatible path format is supported.
Tile-only tools are disabled while in object mode.
Enemies and bosses are saved in `creatures`; other catalog entries are saved in
`objects`, using tile coordinates. Placement supports undo and redo. The Phaser
game only implements some catalog entries: snowball, flying snowball, iceblock,
jumpy, and spiky are supported among newly placeable creatures. Bosses and
most other catalog entries are saved and visible in the editor but are not
implemented in gameplay; unsupported entries produce a console warning.
Use Draw to paint a selection, Erase to clear a tile, Box to fill a rectangle,
Fill to fill a connected region, or Replace to replace matching tiles across
the selected layer. Dragging a Draw stroke paints continuously. The palette's
eraser button selects Erase and its drawing button cycles through the four
drawing modes. Special string values and unmapped tile IDs are shown as text.
Use **Select or move objects** in the top toolbar to select and drag the player
spawn and existing `objects` and `creatures` entries with numeric positions.
Positions are moved at pixel precision; Escape cancels a drag or clears the
selection. Undo and Redo support object movement. Enemies and bosses use their
bundled SuperTux sprite actions at their native size and hitbox offset; actions
with multiple frames animate in place. Static actions remain static, and missing
sprite assets fall back to catalog icons or labeled markers. Other known objects
use catalog icons. Editing other kinds of sector data is not yet available. Object markers use 32-by-32
selection bounds rather than the objects' gameplay collision bounds.
The toolbar's Grid button cycles 32, 16, 8, 4 pixels and off; it changes
the display only, not snapping. Undo and Redo support tile strokes and
adding or deleting tilemap, background and gradient layers and editing their
settings; history resets when a sector changes.
Other object editing and playable testing remain disabled.
On a narrow window, scroll over the toolbar to reach the other buttons.
Run the tests with
`node --experimental-vm-modules --test tests\cursor.test.cjs tests\sector_parser.test.cjs tests\layers_widget.test.cjs tests\toolbar_widget.test.cjs tests\toolbox_widget.test.cjs tests\overlay_widget.test.cjs`.

#### Input Handling
- `handleKeyDown(event)` - Keyboard input
- `handleKeyUp(event)` - Key release
- `handlePointerDown(pointer)` - Mouse click
- `handlePointerUp(pointer)` - Mouse release
- `handleMouseWheel(deltaX, deltaY, deltaMode)` - Pan the camera

#### Camera System
- `zoomCamera(amount, keyZoom)` - Zoom
- `scrollCamera(direction, amount)` - Pan
- `keepCameraInBounds()` - Clamp
- `setupCamera()` - Initialize

#### Object Selection
- `selectObject(object)` - Select object
- `deselectObject()` - Clear selection
- `deleteSelected()` - Delete object

#### UI Management
- `queueLayersRefresh()` - Queue refresh
- `refreshUI()` - Apply queued refresh
- `toggleDraggables()` - Toggle visibility

#### Rendering
- `draw()` - Main render method
- `drawPropertiesPanel()` - Object properties
- `drawSelectionIndicator()` - Selection box
- `drawUIBorders()` - UI frame
- `drawTestIndicator()` - Test mode hint

#### State Management
- `processRequests()` - Handle requests
- `reactivate()` - Enable input
- `deactivate()` - Disable input
- `exitEditor()` - Exit editor

#### Utility Methods
- `getPropertiesPanelVisible()` - Check if panel showing
- `updateAutosave(dt)` - Autosave logic
- `testLevel(testPos)` - Start testing
- `stopTesting()` - Return to editor
- `undo()` / `redo()` - Undo and redo tile edits and tilemap layer changes

### Widget Classes

**4 widget classes** providing extensible framework:

#### EditorToolboxWidget (`editor/toolbox_widget.js`)
- Scrollable Phaser palette with tileset groups and rectangular tile selection
- Tile drawing modes, eraser, and object placement from catalog groups

#### EditorLayersWidget (`editor/layers_widget.js`)
- Phaser layer selector with add and scroll controls
- Selects sector tilemap data; prefers a solid tilemap by default
- Right-click tilemaps, backgrounds or gradients for settings
- Other object-layer menus and visibility controls are not yet available

#### EditorOverlayWidget (`editor/overlay_widget.js`)
- Tile painting, erase, box, fill and replace interactions
- Groups each stroke into one undoable edit

#### EditorToolbarWidget (`editor/toolbar_widget.js`)
- Phaser toolbar with file, tile, grid and undo/redo controls
- Unimplemented SuperTux actions are disabled with explanatory tooltips

## 🚀 Quick Start

### 1. Add to Your Game
```javascript
import { EditorScene } from './src/scenes/editorscene.js';

const config = {
  scene: [EditorScene, SectorScene, ...otherScenes]
};
```

### 2. Start the Editor
```javascript
this.scene.start('EditorScene');
```

### 3. Use Features
- **Scroll** - Pan vertically, or scroll the widget under the pointer
- **Shift+scroll** - Pan horizontally
- **Arrow keys / WASD** - Pan the camera
- **Ctrl+plus/minus** - Zoom
- **Delete** - Remove the selected tilemap, except the last one
- **Toolbar** - Open/save a sector, select tile tools, change the grid, or undo/redo edits

## ✅ What's Implemented

### Level Management
- Create new level
- Parse bundled sector data
- Import and export project sector JSON; autosaving is not implemented

### Input System ✅
- 9 keyboard shortcuts
- Mouse click/drag
- Mouse-wheel and keyboard panning
- Modifier tracking

### Camera ✅
- Zoom 0.39x to 3.0x
- Pan/scroll
- Keyboard zoom
- Bounds checking

### Tilemap Layers
- Select, add and delete tilemap layers
- Draw, erase, box-fill, flood-fill and replace tiles
- Undo and redo tile edits, layer additions and deletions, and tilemap settings

### UI Framework ✅
- 4 widget classes
- Request queue
- State machine
- Event delegation

### Rendering ✅
- Widget drawing
- UI borders
- Selection boxes
- Hints and indicators

## ⚠️ What Needs Implementation

### High Priority
1. Further object editing and gameplay support
2. Layer visibility UI and additional object-layer menus (EditorLayersWidget)
3. Object dragging (EditorOverlayWidget)
4. Implement the features behind the disabled toolbar buttons

### Medium Priority
5. Path editing UI
6. Additional terrain and object visualization
7. Background/parallax editing
8. Multi-sector project management

### Low Priority
9. Particle editor integration
10. Performance optimization
11. Advanced features

See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for complete list.

## 🔧 Architecture

### Design Patterns
- **Scene Management**: Phaser Scene lifecycle
- **Request Queue**: Deferred state changes
- **Observer Pattern**: Callbacks for events
- **Composition**: Widget-based UI
- **State Machine**: Mode switching

### Key Classes
- **EditorScene**: Main controller
- **EditorToolboxWidget**: Tile/object tools
- **EditorLayersWidget**: Layer management
- **EditorOverlayWidget**: Visual editing
- **EditorToolbarWidget**: Toolbar commands

### State Management
30+ state variables organized by category:
- Level state (levelLoaded, levelTested, etc.)
- File state (levelFile, autosave, etc.)
- Input state (ctrlPressed, mousePos, etc.)
- Request flags (saveRequest, testRequest, etc.)
- UI state (selectedObject, widgets, etc.)

## 📊 Statistics

| Metric | Count |
|--------|-------|
| Code Lines | 1,080 |
| Main Scene | 869 lines |
| Widget Classes | 4 files, 211 lines |
| Public Methods | 50+ |
| Properties | 40+ |
| Keyboard Shortcuts | 9 |
| Request Flags | 8 |
| Documentation Pages | 4 |
| Documentation Size | 37 KB |

## 🔗 Integration Checklist

Before using, ensure your project has:

- [ ] `Level` class and project sector JSON data
- [ ] `Sector` class with object management
- [ ] `SectorParser` for level parsing
- [ ] `Timer` class for timing
- [ ] GameObject interface with:
  - [ ] `getBbox()` method
  - [ ] `onSelected()` callback
  - [ ] `onDeselected()` callback
  - [ ] `onPointerDown()` method
  - [ ] `onPointerUp()` method
- [ ] `SectorScene` for level testing
- [ ] Asset files for editor UI
- [ ] Asset files for test icon

See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for detailed integration checklist.

## 🧪 Testing

### Manual Testing
1. Create new level
2. Load existing level
3. Test all keyboard shortcuts
4. Try zoom and pan
5. Select and move objects
6. Save level
7. Test level mode
8. Check autosave works

### Unit Testing
Test these core features:
- Level create/load/save
- Input handling
- Camera zoom/pan
- Object selection
- Widget updates
- Request processing

See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for testing checklist.

## 📚 External References

### SuperTux Source Code
- **C++ Editor**: https://github.com/SuperTux/supertux/blob/master/src/editor/editor.cpp
- **C++ Header**: https://github.com/SuperTux/supertux/blob/master/src/editor/editor.hpp
- **Full Editor Directory**: https://github.com/SuperTux/supertux/tree/master/src/editor

### Documentation
- **Phaser 3 Docs**: https://phaser.io/
- **JavaScript Classes**: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes
- **SuperTux Wiki**: https://supertux.org/

## 🎓 Learning Resources

### For Understanding Architecture
1. Read [EDITOR_IMPLEMENTATION.md](EDITOR_IMPLEMENTATION.md)
2. Study the main class structure in `editorscene.js`
3. Review the design patterns section

### For Extending Functionality
1. Check [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for TODOs
2. Review widget stubs in `src/scenes/editor/`
3. Use [EDITOR_QUICK_REFERENCE.md](EDITOR_QUICK_REFERENCE.md) for API

### For C++ Integration
1. Read [MAPPING_CPLUS_PLUS_TO_JS.md](MAPPING_CPLUS_PLUS_TO_JS.md)
2. Cross-reference variable mappings
3. Follow method mapping tables

## 🐛 Troubleshooting

### Common Issues

**Editor won't start**
- Check EditorScene is in scene config
- Verify dependencies exist
- Check browser console for errors

**Widgets not showing**
- Implement `draw()` methods in widgets
- Check layer depths (LAYER_GUI = 10000)
- Verify widget update is called

**Camera not working**
- Check camera is initialized
- Verify zoom values in range
- Call `keepCameraInBounds()`

**Save not working**
- Check that the browser permits downloads
- Look for an error message in the browser or console

See [EDITOR_QUICK_REFERENCE.md](EDITOR_QUICK_REFERENCE.md) for more troubleshooting.

## 📝 License

This implementation is based on SuperTux editor code:
- **GNU General Public License v3.0+**
- Copyright © 2015 Hume2 (original C++ code)
- Adapted for SuperTux-JS project

## ✨ Summary

The editor provides a SuperTux-inspired workspace, tile tools, palette, layer
controls, camera controls, and project sector JSON import/export. Object
editing and playable testing remain unfinished.

---

**Start with [EDITOR_QUICK_REFERENCE.md](EDITOR_QUICK_REFERENCE.md) for immediate usage.**
Reusable integer input: `IntegerTextBox` in
`src/object/ui/widgets/integer_textbox.js` takes `{ scene, x, y, width, height,
value, onChange }`. It accepts signed safe integers, restores incomplete input
on blur, and exposes `getValue()`, `setValue(value)`, `input`, and `destroy()`.
`onChange` runs for valid user edits; `setValue` does not invoke it. Rex input
controls require Phaser's DOM container.
