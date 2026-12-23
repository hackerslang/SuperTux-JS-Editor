# SuperTux editor.cpp to EditorScene.js - Implementation Mapping

## Overview
This document maps the C++ SuperTux editor to the JavaScript implementation.

## Class Mapping

| C++ (editor.hpp) | JavaScript (editorscene.js) | Notes |
|------------------|---------------------------|-------|
| `Editor` | `EditorScene` | Main class, extends Screen → Phaser.Scene |
| `EditorToolboxWidget` | `EditorToolboxWidget` | Tile/object selection (ported) |
| `EditorLayersWidget` | `EditorLayersWidget` | Layer management (ported) |
| `EditorOverlayWidget` | `EditorOverlayWidget` | Overlay graphics (ported) |
| `EditorToolbarWidget` | `EditorToolbarWidget` | Toolbar controls (ported) |

## Member Variable Mapping

### Core State

| C++ | JavaScript | Type | Purpose |
|-----|-----------|------|---------|
| `m_level` | `level` | Level* | Current level |
| `m_world` | `world` | World* | Current world |
| `m_sector` | `sector` | Sector* | Current sector |
| `m_tileset` | `tileset` | TileSet* | Tileset resource |

### File Management

| C++ | JavaScript | Type | Purpose |
|-----|-----------|------|---------|
| `m_levelfile` | `levelFile` | string | Level file path |
| `m_autosave_levelfile` | `autosaveLevelFile` | string | Autosave file |
| `m_time_since_last_save` | `timeSinceLastSave` | float | Autosave timer |

### Level State Flags

| C++ | JavaScript | Type | Purpose |
|-----|-----------|------|---------|
| `m_levelloaded` | `levelLoaded` | bool | Level loaded? |
| `m_leveltested` | `levelTested` | bool | Testing level? |
| `m_after_setup` | `afterSetup` | bool | Setup complete? |
| `m_temp_level` | `tempLevel` | bool | Temporary level? |
| `m_enabled` | `enabled` | bool | Input enabled? |

### Input State

| C++ | JavaScript | Type | Purpose |
|-----|-----------|------|---------|
| `m_ctrl_pressed` | `ctrlPressed` | bool | Ctrl key |
| `m_shift_pressed` | `shiftPressed` | bool | Shift key |
| `m_alt_pressed` | `altPressed` | bool | Alt key |
| `m_key_zoomed` | `keyZoomed` | bool | Zoomed with key |
| `m_pen_down` | `penDown` | bool | Mouse pressed |
| `m_mouse_pos` | `mousePos` | Vector → {x,y} | Mouse position |

### Request Flags

| C++ | JavaScript | Type | Purpose |
|-----|-----------|------|---------|
| `m_quit_request` | `quitRequest` | bool | Exit request |
| `m_newlevel_request` | `newLevelRequest` | bool | New level |
| `m_reload_request` | `reloadRequest` | bool | Reload level |
| `m_reactivate_request` | `reactivateRequest` | bool | Re-enable |
| `m_deactivate_request` | `deactivateRequest` | bool | Disable |
| `m_save_request` | `saveRequest` | bool | Save request |
| `m_test_request` | `testRequest` | bool | Test request |

### UI Widgets

| C++ | JavaScript | Type | Purpose |
|-----|-----------|------|---------|
| `m_widgets` | `widgets` | vector → array | All widgets |
| `m_controls` | `controls` | vector → array | Property controls |
| `m_toolbox_widget` | `toolboxWidget` | Widget* | Toolbox |
| `m_layers_widget` | `layersWidget` | Widget* | Layers panel |
| `m_overlay_widget` | `overlayWidget` | Widget* | Overlay |
| `m_toolbar_widget` | `toolbarWidget` | Widget* | Toolbar |

### Selection & Editing

| C++ | JavaScript | Type | Purpose |
|-----|-----------|------|---------|
| `m_selected_object` | `selectedObject` | GameObject* | Selected obj |
| `m_layers_widget_needs_refresh` | `layersWidgetNeedsRefresh` | bool | Refresh UI |

### Camera & Display

| C++ | JavaScript | Type | Purpose |
|-----|-----------|------|---------|
| `m_new_scale` | `newScale` | float | Requested zoom |
| `m_scroll_speed` | `scrollSpeed` | float | Pan speed |
| `m_show_draggables` | `showDraggables` | bool | Show/hide |
| `m_show_draggables_hint` | `showDraggablesHint` | Timer | Animation |

## Method Mapping

### Initialization

| C++ | JavaScript | Signature |
|-----|-----------|-----------|
| `Editor::Editor()` | `constructor()` | Initialize |
| `~Editor()` | `shutdown()` | Cleanup |
| `setup()` | `create()` | Setup scene |
| `leave()` | `shutdown()` | Teardown |

### Level Management

| C++ | JavaScript | Signature |
|-----|-----------|-----------|
| `level_from_nothing()` | `levelFromNothing()` | New level |
| `set_level()` | `loadLevel()` | Load level |
| `save_level()` | `saveLevel()` | Save level |
| `reload_level()` | `reloadLevel()` | Reload |
| `get_level_directory()` | `getLevelDirectory()` | Get path |
| `remove_autosave_file()` | `removeAutosaveFile()` | Cleanup |
| `open_level_directory()` | - | Open folder (TODO) |

### Input Handling

| C++ | JavaScript | Signature |
|-----|-----------|-----------|
| `event()` | `handleKeyDown/Up/PointerDown/Up()` | Input events |
| `update_keyboard()` | `handleKeyDown()` | Keyboard |
| (implicit) | `handleMouseWheel()` | Wheel zoom |

### UI Management

| C++ | JavaScript | Signature |
|-----|-----------|-----------|
| `queue_layers_refresh()` | `queueLayersRefresh()` | Queue refresh |
| `select_object()` | `selectObject()` | Select obj |
| (implicit) | `deselectObject()` | Deselect |
| (implicit) | `deleteSelected()` | Delete obj |

### Camera Control

| C++ | JavaScript | Signature |
|-----|-----------|-----------|
| (in update) | `zoomCamera()` | Zoom |
| `scroll()` | `scrollCamera()` | Pan |
| `keep_camera_in_bounds()` | `keepCameraInBounds()` | Clamp |
| (in setup) | `setupCamera()` | Init |

### Testing

| C++ | JavaScript | Signature |
|-----|-----------|-----------|
| `test_level()` | `testLevel()` | Start test |
| (implicit) | `stopTesting()` | Stop test |

### Core Loop

| C++ | JavaScript | Signature |
|-----|-----------|-----------|
| `update()` | `update()` | Frame update |
| `draw()` | `draw()` | Render |

## Constant Mapping

| C++ | JavaScript | Value | Purpose |
|-----|-----------|-------|---------|
| `CAMERA_MIN_ZOOM` | `CAMERA_MIN_ZOOM` | 0.39 | Min zoom |
| `CAMERA_MAX_ZOOM` | `CAMERA_MAX_ZOOM` | 3.0 | Max zoom |
| `CAMERA_ZOOM_SENSITIVITY` | `CAMERA_ZOOM_SENSITIVITY` | 0.05 | Zoom rate |
| `CAMERA_ZOOM_FOCUS_PROGRESSION` | `CAMERA_ZOOM_FOCUS_PROGRESSION` | 8.0 | Focus speed |
| `DEFAULT_SECTOR_NAME` | `DEFAULT_SECTOR_NAME` | "main" | Sector name |
| `LEVEL_DEFAULT_LICENSE` | `LEVEL_DEFAULT_LICENSE` | "CC-BY-SA 4.0+" | License |
| `LAYER_GUI` | `LAYER_GUI` | 10000 | GUI depth |
| `LINE_THICKNESS` | `LINE_THICKNESS` | 1.0 | UI lines |

## Static Methods Mapping

| C++ | JavaScript | Purpose |
|-----|-----------|---------|
| `Editor::is_active()` | `EditorScene.isActive()` | Check if active |
| `Editor::may_deactivate()` | `EditorScene.mayDeactivate()` | Deactivate |
| `Editor::may_reactivate()` | `EditorScene.mayReactivate()` | Reactivate |
| `Editor::s_resaving_in_progress` | `EditorScene.resavingInProgress` | Save flag |
| (implicit) | `EditorScene.currentEditor` | Current instance |

## Keyboard Shortcuts Implemented

| Shortcut | C++ | JavaScript | Action |
|----------|-----|-----------|--------|
| Ctrl+S | ✓ | ✓ | Save |
| Ctrl+Z | ✓ | ✓ | Undo |
| Ctrl+Shift+Z | ✓ | ✓ | Redo |
| Ctrl+Shift+T | ✓ | ✓ | Test |
| Ctrl+H | ✓ | ✓ | Draggables |
| Ctrl+± | ✓ | ✓ | Zoom |
| Delete | ✓ | ✓ | Delete |
| Esc | ✓ | ✓ | Deselect |
| Mouse Wheel | ✓ | ✓ | Zoom |

## Design Pattern Transformations

### C++ Pattern → JavaScript Pattern

#### 1. Pointers to Objects
```cpp
// C++
Editor* editor = Editor::current();
Sector* m_sector;
GameObject* m_selected_object;
```
```javascript
// JavaScript
const editor = EditorScene.currentEditor;
this.sector = null;
this.selectedObject = null;
```

#### 2. Vectors to Arrays
```cpp
// C++
std::vector<std::unique_ptr<Widget>> m_widgets;
```
```javascript
// JavaScript
this.widgets = [];
```

#### 3. Enums to Constants/Strings
```cpp
// C++
enum InputType { DRAW, RECT, CIRCLE };
```
```javascript
// JavaScript
this.inputType = 'DRAW'; // or use class constants
```

#### 4. Callback Functions
```cpp
// C++
std::function<void()> m_post_save;
if (m_post_save) m_post_save();
```
```javascript
// JavaScript
this.postSave = null;
if (this.postSave) this.postSave();
```

#### 5. Timer Objects
```cpp
// C++
Timer m_show_draggables_hint;
```
```javascript
// JavaScript
this.showDraggablesHint = new Timer(1.0);
```

## Architecture Improvements in JavaScript Port

1. **Event-Driven Input**: Uses Phaser's event system instead of manual polling
2. **Request Queue**: Maintains same pattern but simplified
3. **Delta Time**: Frame-rate independent updates
4. **Lazy Evaluation**: Deferred widget refresh and state changes
5. **Composition**: Widget-based architecture maintained
6. **Type Safety**: JSDoc comments provide documentation (can use TypeScript)

## Compatibility Notes

### What Works the Same
- Overall architecture and state management
- Keyboard shortcuts
- Camera zoom constants and logic
- Widget composition system
- Request queue pattern
- Object selection model

### What's Different
- File I/O (browser-based)
- Drawing API (Phaser instead of custom)
- Input handling (Phaser events)
- Scene management (Phaser scenes)
- Timer system (Phaser tweens available)
- Coordinate system (may need adjustment)

### What's Extended
- Widget base class (can override draw/update)
- Callback system (more flexible)
- Request flags (can add more easily)
- State tracking (easier to extend)

## Testing Equivalence

| Feature | C++ Test | JavaScript Test |
|---------|----------|-----------------|
| Load level | Load file | Load from JSON |
| Save level | Write file | Save to storage |
| Zoom camera | Mouse wheel | Scroll event |
| Pan camera | Arrow keys | Keyboard events |
| Select object | Click | Pointer event |
| Delete object | Press Del | Key event |
| Test level | Ctrl+Shift+T | Key event |
| Auto-save | 5 min timer | Update timer |

## Code Size Comparison

| Component | C++ (editor.cpp) | JavaScript | Lines |
|-----------|-----------------|-----------|-------|
| Constructor | ~60 lines | 109 lines | +49 |
| draw() | ~150 lines | 261 lines | +111 |
| update() | ~200 lines | 127 lines | -73 |
| Input handling | ~300 lines | 167 lines | -133 |
| **Total (methods)** | ~710 lines | 664 lines | -46 |
| **With members** | ~100 lines | 109 lines | +9 |
| **TOTAL** | ~810 lines | 773 lines | -37 |

*Note: JavaScript version is more concise due to language features and fewer platform-specific details.*

## Porting Checklist

✅ Class structure
✅ Member variables
✅ Constructor initialization
✅ Level management methods
✅ Input handling
✅ Camera system
✅ Object selection
✅ File operations (async wrappers)
✅ Widgets integration
✅ Request system
✅ Static methods
✅ Keyboard shortcuts
✅ Drawing/rendering stubs
✅ Main update loop
✅ State machine

## Future C++ Updates

If updating the C++ editor.cpp in the future, check these JavaScript methods for required changes:

1. **Constants** (CAMERA_*, DEFAULT_*, etc.)
2. **Input shortcuts** (handleKeyDown method)
3. **State machine** (processRequests method)
4. **Main loop** (update/draw methods)
5. **Camera logic** (zoomCamera, keepCameraInBounds)
6. **File operations** (saveLevel, loadLevel)

## References

- **C++ Original**: https://github.com/SuperTux/supertux/blob/master/src/editor/editor.cpp
- **C++ Header**: https://github.com/SuperTux/supertux/blob/master/src/editor/editor.hpp
- **Phaser 3**: https://phaser.io/
- **JavaScript Class Syntax**: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes
