# EditorScene Implementation - SuperTux-JS Editor

## Overview

The `EditorScene` class is a comprehensive port of the SuperTux C++ editor (`editor.cpp` / `editor.hpp`) to JavaScript/Phaser. It provides a complete level editing environment with tools for creating and modifying SuperTux levels.

## Architecture

### Core Components

#### 1. **EditorScene (Main Class)**
   - Extends `Phaser.Scene`
   - Manages the entire editor lifecycle
   - Handles input, camera, and UI rendering
   - Coordinates all sub-widgets

#### 2. **Editor Widgets**
   - **EditorToolboxWidget**: Tile and object selection tools
   - **EditorLayersWidget**: Layer management and visibility
   - **EditorOverlayWidget**: Visual feedback and draggable object editing
   - **EditorToolbarWidget**: Main toolbar with common commands

### State Management

The editor maintains multiple layers of state:

```javascript
// Level state
levelLoaded      // Is a level currently loaded?
levelTested      // Are we currently testing the level?
tempLevel        // Is this a temporary level?
afterSetup       // Has the editor finished initialization?

// Input state
ctrlPressed      // Control key held?
shiftPressed     // Shift key held?
altPressed       // Alt key held?
penDown          // Mouse button down?
mousePos         // Current mouse position

// File state
levelFile        // Path to current level file
autosaveLevelFile // Path to autosave backup
timeSinceLastSave // Tracks autosave interval

// UI state
selectedObject   // Currently selected game object
selectedObjectControls // Property controls for selected object
layersWidgetNeedsRefresh // Queue layers panel refresh
```

## Key Features Implemented

### 1. Level Management

```javascript
// Create new level from scratch
levelFromNothing()

// Load level from file
loadLevel(levelFile)

// Save level to file
saveLevel(filename, switchFile)

// Reload current level
reloadLevel()

// Auto-save every 5 minutes
updateAutosave(dt)
```

### 2. Input Handling

**Keyboard Shortcuts:**
- `Ctrl+S` - Save level
- `Ctrl+Z` - Undo
- `Ctrl+Shift+Z` - Redo
- `Ctrl+Shift+T` - Test level
- `Ctrl+H` - Toggle draggables visibility
- `Ctrl+±` - Zoom in/out
- `Delete` - Delete selected object
- `Esc` - Deselect current object

**Mouse Interactions:**
- Scroll wheel - Zoom camera
- Left click - Select object
- Drag - Move selected object (via overlay widget)
- Right click - Context menu (via toolbar widget)

### 3. Camera System

```javascript
zoomCamera(zoomAmount, keyZoom)        // Zoom with bounds checking
scrollCamera(direction, amount)         // Pan camera
keepCameraInBounds()                   // Keep camera within level
setupCamera()                          // Initialize camera
```

**Zoom Properties:**
- Min zoom: 0.39x
- Max zoom: 3.0x
- Sensitivity: 0.05 per scroll event
- Focus on mouse when zooming (unless key-zoomed)

### 4. Object Selection & Editing

```javascript
selectObject(object)       // Select an object to edit
deselectObject()          // Deselect current object
deleteSelected()          // Delete selected object
getPropertiesPanelVisible() // Check if properties panel should show
```

When an object is selected:
- Visual indicator (white box) drawn around object
- Properties panel appears on left side
- Object-specific controls displayed
- Object can be manipulated via overlay widget

### 5. Auto-Save System

```javascript
updateAutosave(dt)           // Called every frame
removeAutosaveFile()         // Clean up autosave
```

**Features:**
- Saves every 5 minutes (configurable via `autosaveFrequency`)
- Only saves non-temporary levels
- Saves to `levelfile~` (autosave format)
- Removes autosave on successful save or exit

### 6. Level Testing

```javascript
testLevel(testPos)          // Test level from position
stopTesting()              // Return to editor after testing
```

**Testing Flow:**
1. Save current level to autosave file
2. Load level in SectorScene for testing
3. Keep autosave for quick recovery
4. Return to editor with `stopTesting()`

### 7. UI Rendering

**Drawn Elements:**
- Editor widgets (via Phaser rendering)
- Properties panel (selected object controls)
- Selection indicators (white box around selected object)
- Corner resize indicators
- UI borders (right and bottom)
- Test mode indicator (Ctrl+Shift pressed)
- Draggables hint (when hidden)

## Request System

The editor uses a request queue pattern for state changes:

```javascript
// In update loop
quitRequest          // Exit editor
newLevelRequest      // Create new level
reloadRequest        // Reload current level
reactivateRequest    // Re-enable input after menu/test
deactivateRequest    // Disable input (menu/dialogs)
saveRequest          // Save with specific options
testRequest          // Test level
```

**Benefits:**
- Defers state changes to safe time
- Allows safe transitions between modes
- Prevents conflicts from simultaneous operations

## Integration Points

### Dependencies (Expected)

```javascript
// Should exist in project:
Level              // Level class with save/load
Sector             // Sector class with objects
SectorParser       // Parse sectors from level data
Timer              // Timer for animations/tracking
```

### Expected to implement:

1. **Level Loading/Saving**
   ```javascript
   Level.load(filename)      // Async load
   level.save(filename)      // Save to file
   ```

2. **Sector Management**
   ```javascript
   sector.getGameObjects()   // Get all objects
   sector.removeGameObject() // Delete object
   sector.onEditorSave()     // Hook before save
   ```

3. **Object Interface**
   ```javascript
   object.getBbox()          // Get bounding box
   object.onSelected()       // Called when selected
   object.onDeselected()     // Called when deselected
   object.onPointerDown()    // Handle mouse down
   object.onPointerUp()      // Handle mouse up
   ```

## Usage Example

```javascript
// In your game config
const config = {
  scene: [EditorScene, SectorScene, ...otherScenes]
};

// Starting the editor
this.scene.start('EditorScene');

// In another scene, go to editor
EditorScene.isActive()           // Check if editor running
EditorScene.mayDeactivate()      // Request deactivation
EditorScene.mayReactivate()      // Request reactivation
```

## Extension Points

The implementation provides hooks for extending functionality:

### 1. Custom Widgets
Inherit from `EditorToolboxWidget`, etc. and override `update()`, `draw()` methods.

### 2. Custom Object Types
Objects should implement the editor interface:
- `getBbox()` - Return bounding box
- `onSelected()` - Selection callback
- `onDeselected()` - Deselection callback
- `onPointerDown(pointer)` - Mouse interaction
- `onPointerUp(pointer)` - Mouse release

### 3. Tool Actions
Extend `EditorToolbarWidget.createButtons()` to add custom tools.

### 4. Callbacks
Register callbacks for editor events:
```javascript
editor.onExitCallback = () => { /* cleanup */ }
editor.postSave = () => { /* after save logic */ }
```

## Performance Considerations

1. **Widget Updates**: Only widgets with pending changes update
2. **Layer Refresh**: Deferred via `queueLayersRefresh()` for batching
3. **Camera Bounds**: Only recalculated when camera changes
4. **Object Selection**: Stored as reference, not copied
5. **Draw Calls**: Grouped by layer to minimize state changes

## Known Limitations

1. **Drawing Tools Not Yet Implemented**
   - Tile painting/selection still needs implementation
   - Polygon/shape drawing not yet ported

2. **Path Editing**
   - Path-related functionality stubbed out
   - Needs EditorOverlayWidget enhancement

3. **Particle Editor**
   - Particle editor opening needs integration
   - Would launch separate ParticleEditor scene

4. **Script/Lua Support**
   - Script manager referenced but not fully integrated
   - Level-script editing would need separate UI

5. **Undo/Redo System**
   - Framework in place but not fully implemented
   - Needs integration with operations

## Testing

To test the editor implementation:

1. Create a new scene configuration with EditorScene
2. Implement required dependencies (Level, Sector, etc.)
3. Load the editor scene
4. Test keyboard shortcuts and mouse interactions
5. Verify save/load functionality
6. Test level testing mode
7. Verify autosave works

## Future Enhancements

1. ✓ Implement drawing tools (tiles, objects, polygons)
2. ✓ Complete undo/redo system
3. ✓ Add path editing UI
4. ✓ Implement object properties panel
5. ✓ Add particle editor integration
6. ✓ Implement terrain/tilemap painting
7. ✓ Add object placement helpers (grid snap, etc.)
8. ✓ Implement layer effects (visibility, locking, etc.)
9. ✓ Add background/parallax editing
10. ✓ Implement export/import formats

## References

- **Original C++ Implementation**: https://github.com/SuperTux/supertux/blob/master/src/editor/editor.cpp
- **Editor Header**: https://github.com/SuperTux/supertux/blob/master/src/editor/editor.hpp
- **Phaser Documentation**: https://phaser.io/
- **SuperTux Wiki**: https://supertux.org/

## License

This implementation follows the same license as SuperTux:
- **GNU General Public License v3.0+**
- Copyright © 2015 Hume2 (original C++ code)
- Adapted to JavaScript for SuperTux-JS project
