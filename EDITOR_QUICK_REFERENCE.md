# EditorScene Quick Reference Guide

## Overview
Complete JavaScript port of SuperTux editor.cpp to Phaser 3. Provides level editing with tools, layers, camera, and testing.

## Files Created

| File | Lines | Purpose |
|------|-------|---------|
| `src/scenes/editorscene.js` | 869 | Main editor scene class |
| `src/scenes/editor/toolbox_widget.js` | 70 | Tile and object selection |
| `src/scenes/editor/layers_widget.js` | 47 | Layer management UI |
| `src/scenes/editor/overlay_widget.js` | 48 | Visual editing overlay |
| `src/scenes/editor/toolbar_widget.js` | 46 | Toolbar controls |
| `EDITOR_IMPLEMENTATION.md` | - | Full documentation |
| `IMPLEMENTATION_STATUS.md` | - | Status and checklist |

## Total Implementation: 1,000+ lines of code

## Quick Start

```javascript
// Add to scene config
const config = {
  scene: [EditorScene, SectorScene]
};

// Start editor
this.scene.start('EditorScene');

// In another scene
EditorScene.currentEditor.loadLevel('path/to/level.lvl');
```

## Core Methods

### Level Management
- `levelFromNothing()` - Create blank level
- `loadLevel(filename)` - Load level file
- `saveLevel(filename)` - Save to file
- `reloadLevel()` - Reload current
- `testLevel(pos)` - Start testing

### Input
- `selectObject(obj)` - Select object
- `deselectObject()` - Clear selection
- `deleteSelected()` - Delete object

### Camera
- `zoomCamera(amount, keyZoom)` - Zoom
- `scrollCamera(direction, amount)` - Pan
- `keepCameraInBounds()` - Clamp camera

### UI
- `queueLayersRefresh()` - Refresh UI
- `toggleDraggables()` - Show/hide draggables
- `getPropertiesPanelVisible()` - Check panel

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl+S` | Save |
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` | Redo |
| `Ctrl+Shift+T` | Test Level |
| `Ctrl+H` | Toggle Draggables |
| `Ctrl+±` | Zoom |
| `Delete` | Delete Object |
| `Esc` | Deselect |
| Scroll Wheel | Zoom |

## Properties

### Level State
```javascript
editor.level           // Current level
editor.sector          // Current sector
editor.levelLoaded     // Is level loaded?
editor.levelTested     // Are we testing?
editor.tempLevel       // Is temp level?
editor.levelFile       // File path
editor.selectedObject  // Selected game object
```

### Input State
```javascript
editor.ctrlPressed     // Ctrl held
editor.shiftPressed    // Shift held
editor.altPressed      // Alt held
editor.penDown         // Mouse down
editor.mousePos        // {x, y}
```

### Camera
```javascript
editor.newScale        // Requested zoom
editor.showDraggables  // Draggables visible?
editor.scrollSpeed     // Pan speed
```

## Events & Callbacks

```javascript
// On exit
editor.onExitCallback = () => {
  console.log("Editor exiting");
};

// After save
editor.postSave = () => {
  console.log("Level saved!");
};
```

## Widget Interface

Each widget implements:
```javascript
widget.update(dt)      // Update logic
widget.draw()          // Render UI
```

### EditorToolboxWidget
```javascript
toolbox.getTiles()           // Selected tiles
toolbox.getObject()          // Selected object class
toolbox.selectTileGroup(id)  // Switch tile group
toolbox.selectObjectGroup(id) // Switch object group
```

### EditorLayersWidget
```javascript
layers.getSelectedTilemap()  // Current tilemap
layers.addLayer(layer)       // Add to list
layers.refresh()             // Update display
layers.selectLayer(layer)    // Select layer
```

### EditorOverlayWidget
```javascript
overlay.setShowDraggables(show) // Toggle visibility
overlay.updateAutotileset()     // Auto-tile detection
overlay.editPath(path, obj)     // Edit path
```

### EditorToolbarWidget
```javascript
toolbar.addButton(name, label, onClick) // Add button
toolbar.onButtonClick(name)             // Handle click
```

## Request System

The editor uses deferred requests for state changes:

```javascript
// These are queued and processed in update()
editor.quitRequest = true;           // Exit
editor.newLevelRequest = true;        // New level
editor.reloadRequest = true;          // Reload
editor.saveRequest = true;            // Save
editor.testRequest = true;            // Test
editor.reactivateRequest = true;      // Re-enable
editor.deactivateRequest = true;      // Disable
```

## Static Methods

```javascript
EditorScene.isActive()           // Is editor active?
EditorScene.mayDeactivate()      // Request disable
EditorScene.mayReactivate()      // Request enable
EditorScene.currentEditor        // Get instance
EditorScene.resavingInProgress   // Resave status
```

## Expected Dependencies

Your project should provide:

```javascript
// Level class
class Level {
  static load(filename) { /* async */ }
  save(filename) { }
  getSectors() { }
  addSector(sector) { }
  initialize() { }
}

// Sector class
class Sector {
  getGameObjects() { }
  removeGameObject(obj) { }
  onEditorSave() { }
  setName(name) { }
}

// GameObject interface
class GameObject {
  getBbox() { return {left, top, right, bottom} }
  onSelected() { }
  onDeselected() { }
  onPointerDown(pointer) { }
  onPointerUp(pointer) { }
}

// SectorParser
class SectorParser {
  static fromNothing(level) { }
}

// Timer
class Timer {
  constructor(duration) { }
  start() { }
  update(dt) { }
  getProgress() { }
}
```

## Performance Notes

- Uses Phaser 3 rendering pipeline
- Request queue prevents conflicts
- Deferred widget refresh for efficiency
- Layer-based depth sorting
- Input events delegated to widgets

## Extension Points

### Add Custom Tool
```javascript
class CustomTool extends EditorToolboxWidget {
  update(dt) {
    super.update(dt);
    // Custom logic
  }
  
  draw() {
    super.draw();
    // Custom rendering
  }
}
```

### Add Custom Widget
```javascript
class CustomWidget {
  constructor(editorScene) {
    this.editor = editorScene;
  }
  
  update(dt) { }
  draw() { }
}

// Register
editor.widgets.push(new CustomWidget(editor));
```

### Add Custom Shortcut
```javascript
// In handleKeyDown()
case Phaser.Input.Keyboard.KeyCodes.X:
  if (this.ctrlPressed) {
    this.customAction();
  }
  break;
```

## Common Patterns

### Save and Close
```javascript
editor.saveLevel()
     .then(() => editor.exitEditor());
```

### Edit Object
```javascript
editor.selectObject(gameObject);
// Properties panel appears automatically
// User edits via UI controls
```

### Test from Position
```javascript
const spawnPos = {x: 100, y: 50};
editor.testLevel(spawnPos);
```

### Reload After External Change
```javascript
editor.reloadRequest = true;
// Will reload in next update cycle
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Widgets not showing | Check `update()` and `draw()` implementations |
| Camera stuck | Call `keepCameraInBounds()` |
| Objects can't be selected | Verify `getBbox()` method |
| Save not working | Check Level class has `save()` method |
| No autosave | Verify `autosaveFrequency` and timer |

## References

- [SuperTux Editor (C++)][1]
- [Phaser 3 Documentation][2]
- [Implementation Details][3]
- [Status & Checklist][4]

[1]: https://github.com/SuperTux/supertux/tree/master/src/editor
[2]: https://phaser.io/
[3]: ./EDITOR_IMPLEMENTATION.md
[4]: ./IMPLEMENTATION_STATUS.md
