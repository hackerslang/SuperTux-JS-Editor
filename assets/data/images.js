export var imagesData = {
    "atlas": {
        "tux": {
            "image": "./assets/images/creatures/tux/atlas.png",
            "json": "./assets/images/creatures/tux/atlas.json"
        },
        "ice-spikes": {
            "image": "./assets/images/objects/spikes/ice-spikes.png",
            "json": "./assets/images/objects/spikes/ice-spikes.json"
        }
    },
    "images": {
        "acid-rain": {
            "path": "./assets/images/level/weather/",
            "sprites": [
                {
                    "name": "acid-rain0",
                    "value": "acid-rain0"
                },
                {
                    "name": "acid-rain1",
                    "value": "acid-rain1"
                }
            ]
        },
        "arrow": {
            "path": "./assets/images/level/arrow/",
            "sprites": [
                {
                    "name": "double-arrow-down",
                    "value": "arrows-down"
                },
                {
                    "name": "double-arrow-left",
                    "value": "arrows-left"
                },
                {
                    "name": "double-arrow-right",
                    "value": "arrows-right"
                },
                {
                    "name": "double-arrow-up",
                    "value": "arrows-up"
                }
            ]
        },
        "bullets": {
            "path": "./assets/images/objects/bullets/",
            "sprites": [
                {
                    "name": "firebullet-0",
                    "value": "fire_bullet"
                },
                {
                    "name": "icebullet-0",
                    "value": "ice_bullet"
                },
                {
                    "name": "fire-tail-",
                    "value": "fire_tail-",
                    "start": 1,
                    "end": 4
                }
            ]
        },
        "invisible-wall": {
            "sprites": [
                {
                    "name": "invisible-wall",
                    "value": "./assets/images/level/invisible-wall"
                }
            ]
        },
        "backgrounds": {
            "sprites": [
                {
                    "name": "pile-of-snow",
                    "value": "./assets/images/level/snow/pile-of-snow"
                },
                {
                    "name": "cloud",
                    "value": "./assets/images/doodads/cloud"
                },
                {
                    "name": "grass1",
                    "value": "./assets/images/doodads/grass1"
                },
                {
                    "name": "grass2",
                    "value": "./assets/images/doodads/grass2"
                },
                {
                    "name": "snowy-tree1",
                    "value": "./assets/images/level/snow/snowy_tree1"
                },
                {
                    "name": "snowy-tree2",
                    "value": "./assets/images/level/snow/snowy_tree2"
                },
                {
                    "name": "snowy-tree3",
                    "value": "./assets/images/level/snow/snowy_tree3"
                }
            ]
        },
        "blocks": {
            "path": "./assets/images/level/blocks/",
            "spritesheets": [
                {
                    "name": "wood",
                    "value": "wood",
                    "frameWidth": 32,
                    "frameHeight": 32,
                    "number": 4
                }
            ],
            "sprites": [
                {
                    "name": "brick",
                    "value": "brick"
                },
                {
                    "name": "brick-ice",
                    "value": "brick-ice"
                },
                {
                    "name": "brick-piece",
                    "value": "brick_piece",
                    "start": 1,
                    "end": 6
                },
                {
                    "name": "pieces",
                    "value": "brick_piece",
                    "start": 1,
                    "end": 6
                }
            ]
        },
        "blocks2": {
            "path": "./assets/images/objects/blocks/",
            "sprites": [
                {
                    "name": "wood-single",
                    "value": "wood-tiny"
                },
                {
                    "name": "blue-bonus-block-empty",
                    "value": "empty"
                },
                {
                    "name": "blue-bonus-block",
                    "value": "full-0"
                },
                {
                    "name": "orange-bonus-block-empty",
                    "value": "orange_empty"
                },
                {
                    "name": "orange-bonus-block",
                    "value": "orange-",
                    "start": 0,
                    "end": 4
                },
                {
                    "name": "purple-bonus-block-empty",
                    "value": "purple_empty"
                },
                {
                    "name": "purple-bonus-block",
                    "value": "purple-",
                    "start": 0,
                    "end": 4
                },
                {
                    "name": "retro-info-block",
                    "value": "retro_info"
                },
                {
                    "name": "bonus-block-empty",
                    "value": "empty",
                }
            ]
        },
        "bouncing-snowball": {
            "path": "./assets/images/creatures/bouncing_snowball/",
            "sprites": [
                {
                    "name": "bouncing-snowball-bounce-",
                    "value": "bounce",
                    "start": 1,
                    "end": 3
                },
                {
                    "name": "bouncing-snowball-",
                    "value": "bs",
                    "start": 1,
                    "end": 8
                }
            ]
        },
        "captain-snowball": {
            "path": "./assets/images/creatures/captain_snowball/",
            "sprites": [
                {
                    "name": "captain-snowball-walk-",
                    "value": "captain_left-",
                    "start": 0,
                    "end": 7
                },
                {
                    "name": "captain-snowball-jump-",
                    "value": "captain_jump-",
                    "start": 0,
                    "end": 7
                },
                {
                    "name": "snowball-squished",
                    "value": "captain_left-squished"
                }
            ]
        },
        "coin": {
            "path": "./assets/images/objects/collectibles/",
            "spritesheets": [
                {
                    "name": "coin-moving",
                    "value": "coins",
                    "frameWidth": 32,
                    "frameHeight": 32,
                    "number": 16
                }
            ]
        },
        "hell-coin": {
            "path": "./assets/images/objects/collectibles/",
            "spritesheets": [
                {
                    "name": "hell-coin-moving",
                    "value": "hell-coins",
                    "frameWidth": 32,
                    "frameHeight": 32,
                    "number": 16
                }
            ]
        },
        "fish": {
            "path": "./assets/images/creatures/fish/",
            "sprites": [
                {
                    "name": "fish-up",
                    "value": "up-",
                    "start": 0,
                    "end": 1
                },
                {
                    "name": "fish-down",
                    "value": "down"
                },
                {
                    "name": "lava-fish-closed-mouth",
                    "value": "lava-fish-closed-mouth"
                },
                {
                    "name": "lava-fish-open-mouth",
                    "value": "lava-fish-open-mouth"
                }
            ]
        },
        "flying-snowball": {
            "path": "./assets/images/creatures/flying_snowball/",
            "sprites": [
                {
                    "name": "flying-snowball-",
                    "value": "left-",
                    "start": 0,
                    "end": 3
                },
                {
                    "name": "flying-snowball-melting-",
                    "value": "melting-",
                    "start": 0,
                    "end": 2
                },
                {
                    "name": "flying-snowball-squished",
                    "value": "squished-left"
                }
            ]
        },
        "ghoul": {
            "path": "./assets/images/creatures/ghoul/",
            "sprites": [
                {
                    "name": "ghoul-",
                    "value": "g",
                    "start": 1,
                    "end": 8
                },
                {
                    "name": "ghoul-squished",
                    "value": "d1"
                }
            ]
        },
        "goal": {
            "path": "./assets/image/Level/goal/",
            "sprites": [
                {
                    "name": "goal1-1",
                    "value": "goal1-1"
                },
                {
                    "name": "goal1-2",
                    "value": "goal1-2"
                },
                {
                    "name": "goal1-3",
                    "value": "goal1-3"
                },
                {
                    "name": "goal1-4",
                    "value": "goal1-4"
                },
                {
                    "name": "goal1-5",
                    "value": "goal1-5"
                },
                {
                    "name": "goal2-1",
                    "value": "goal2-1"
                },
                {
                    "name": "goal2-2",
                    "value": "goal2-2"
                },
                {
                    "name": "goal2-3",
                    "value": "goal2-3"
                },
                {
                    "name": "goal2-4",
                    "value": "goal2-4"
                },
                {
                    "name": "goal2-5",
                    "value": "goal2-5"
                },
                {
                    "name": "goal3-1",
                    "value": "goal3-1"
                },
                {
                    "name": "goal3-2",
                    "value": "goal3-2"
                },
                {
                    "name": "goal3-3",
                    "value": "goal3-3"
                },
                {
                    "name": "goal3-4",
                    "value": "goal3-4"
                },
                {
                    "name": "goal3-5",
                    "value": "goal3-5"
                },
                {
                    "name": "goal4-1",
                    "value": "goal4-1"
                },
                {
                    "name": "goal4-2",
                    "value": "goal4-2"
                },
                {
                    "name": "goal4-3",
                    "value": "goal4-3"
                },
                {
                    "name": "goal4-4",
                    "value": "goal4-4"
                },
                {
                    "name": "goal4-5",
                    "value": "goal4-5"
                },
            ]
        },
        "hell": {
            "path": "./assets/images/level/hell/",
            "sprites": [
                {
                    "name": "hell-large-block",
                    "value": "rock-d"
                },
                {
                    "name": "hell-medium-block",
                    "value": "rock-b"
                },
                {
                    "name": "hell-small-block",
                    "value": "rock"
                },
                {
                    "name": "hell-smallest-block",
                    "value": "rock-c"
                }
            ]
        },
        "hell-crusher": {
            "path": "./assets/images/creatures/krosh/",
            "sprites": [
                {
                    "name": "hell-crusher",
                    "value": "hell-crusher"
                }
            ]
        },
        "home-exit": {
            "path": "./assets/images/level/snow/",
            "sprites": [
                {
                    "name": "igloo_bg",
                    "value": "igloo_bg"
                },
                {
                    "name": "igloo_fg",
                    "value": "igloo_fg"
                }
            ]
        },
        "industrial": {
            "path": "./assets/tilemaps/",
            "spritesheets": [
                {
                    "name": "industrial",
                    "value": "industrial",
                    "frameWidth": 32,
                    "frameHeight": 32,
                    "number": 35
                }
            ]
        },
        "jumpy": {
            "path": "./assets/images/creatures/jumpy/",
            "sprites": [
                {
                    "name": "jumpy-down",
                    "value": "left-down"
                },
                {
                    "name": "jumpy-middle",
                    "value": "left-middle"
                },
                {
                    "name": "jumpy-up",
                    "value": "left-up"
                }
            ]
        },
        "krosh": {
            "path": "./assets/images/creatures/krosh/",
            "sprites": [
                {
                    "name": "krosh",
                    "value": "krosh"
                }
            ]
        },
        "lava": {
            "path": "./assets/images/level/castle/",
            "sprites": [
                {
                    "name": "lava",
                    "value": "lava"
                },
                {
                    "name": "lava-extruded",
                    "value": "lava-extruded"
                },
                {
                    "name": "lava-",
                    "value": "lava-",
                    "start": 1,
                    "end": 8
                }
            ]
        },
        "mr-bomb": {
            "path": "./assets/images/creatures/mr_bomb/",
            "sprites": [
                {
                    "name": "mrbomb-left-",
                    "value": "bomb",
                    "start": 1,
                    "end": 8
                },
                {
                    "name": "mrbomb-exploding-",
                    "value": "exploding-left-",
                    "start": 0,
                    "end": 4
                }
            ]
        },
        "mr-iceblock": {
            "path": "./assets/images/creatures/mr_iceblock/",
            "sprites": [
                {
                    "name": "mriceblock-walk-",
                    "value": "iceblock-",
                    "start": 0,
                    "end": 7
                },
                {
                    "name": "mriceblock-stomped-0",
                    "value": "stomped-left"
                }
            ]
        },
        "plasma-gun": {
            "path": "./assets/images/objects/guns/",
            "sprites": [
                {
                    "name": "plasma-gun-bottom",
                    "value": "plasma-gun-bottom"
                },
                {
                    "name": "plasma-gun-weapon",
                    "value": "plasma-gun-weapon"
                },
                {
                    "name": "plasma-stream",
                    "value": "plasma-stream"
                },
                {
                    "name": "plasma",
                    "value": "plasma"
                }
            ]
        },
        "platforms": {
            "path": "./assets/images/objects/platforms/",
            "sprites": [
                {
                    "name": "industrial-platform-large",
                    "value": "industrial-platform-large"
                },
                {
                    "name": "industrial-platform-small",
                    "value": "industrial-platform-small"
                }
            ]
        },
        "powerup": {
            "path": "./assets/images/powerups/",
            "spritesheets": [
                {
                    "name": "star",
                    "value": "star",
                    "frameWidth": 32,
                    "frameHeight": 32,
                    "number": 8
                }
            ],
            "sprites": [
                {
                    "name": "egg",
                    "value": "egg-shade"
                },
                {
                    "name": "plus-",
                    "value": "plus-",
                    "start": 1,
                    "end": 2
                },
                {
                    "name": "fire-flower-",
                    "value": "fire_flower-",
                    "start": 0,
                    "end": 3
                }
            ]
        },
        "slope-particles": {
            "path": "./assets/images/particles/",
            "sprites": [
                {
                    "name": "slope-particle",
                    "value": "slope-particle"
                }
            ]
        },
        "slopes": {
            "path": "./assets/tilemaps/slopes/",
            "sprites": [
                {
                    "name": "snow-slope-1",
                    "value": "snow-slope1"
                },
                {
                    "name": "snow-slope-2",
                    "value": "snow-slope2"
                }
            ]
        },
        "level-misc": {
            "path": "./assets/images/level/misc/",
            "sprites": [
                {
                    "name": "ind-bridge-high",
                    "value": "ind-bridge-high"
                },
                {
                    "name": "ind-bridge-low",
                    "value": "ind-bridge-low"
                },
                {
                    "name": "ind-ladder",
                    "value": "ind-ladder"
                }
            ]
        },
        "freeze": {
            "path": "./assets/images/creatures/freeze/",
            "sprites": [
                {
                    "name": "ice-piece1",
                    "value": "ice_piece1"
                },
                {
                    "name": "ice-piece2", 
                    "value": "ice_piece2"
                }
            ]
        },
        "melting": {
            "path": "./assets/images/creatures/melting/",
            "sprites": [
                {
                    "name": "water-drop-0",
                    "value": "water-drop"
                },
                {
                    "name": "water-splash-",
                    "value": "water-splash-",
                    "start": 0,
                    "end": 5
                },
                {
                    "name": "water-piece-1-",
                    "value": "water-piece-1-",
                    "start": 1,
                    "end": 3
                },
                {
                    "name": "water-piece-2-",
                    "value": "water-piece-2-",
                    "start": 1,
                    "end": 2
                },
                {
                    "name": "spiky-inside-melting-",
                    "value": "spiky_gear-",
                    "start": 0,
                    "end": 4,
                    "repeat": 1
                },
                {
                    "name": "water-particle-",
                    "value": "water-particle-",
                    "start": 0,
                    "end": 3
                }
            ]
        },
        "smoke": {
            "path": "./assets/images/particles/",
            "sprites": [
                {
                    "name": "smoke-",
                    "value": "smoke-",
                    "start": 1,
                    "end": 6
                }
            ]
        },
        "snow": {
            "path": "./assets/images/level/snow/",
            "spritesheets": [
                {
                    "name": "icebridge",
                    "value": "icebridge",
                    "frameWidth": 32,
                    "frameHeight": 32,
                    "number": 4
                }
            ],
            "sprites": [
                {
                    "name": "igloo-fg",
                    "value": "exitfg"
                },
                {
                    "name": "igloo-bg",
                    "value": "exitbg"
                },
                {
                    "name": "cracked-snow-1",
                    "value": "cracked-snow-1"
                },
                {
                    "name": "antarctic-water",
                    "value": "antarctic"
                },
                {
                    "name": "antarctic-water-",
                    "value": "antarctic-",
                    "start": 1,
                    "end": 8
                },
                {
                    "name": "snowy-tree1",
                    "value": "snowy_tree1"
                },
                 {
                    "name": "snowy-tree2",
                    "value": "snowy_tree2"
                },
                {
                    "name": "snowy-tree3",
                    "value": "snowy_tree3"
                }
            ]
        },
        "snowball": {
            "path": "./assets/images/creatures/snowball/",
            "sprites": [
                {
                    "name": "snowball-walk-",
                    "value": "snowball-",
                    "start": 0,
                    "end": 7
                },
                {
                    "name": "snowball-squished",
                    "value": "snowball-squished-left"
                }
            ]
        },
        "smartball": {
            "path": "./assets/images/creatures/smartball/",
            "sprites": [
                {
                    "name": "smartball-walk-",
                    "value": "smartball-",
                    "start": 0,
                    "end": 7
                },
                {
                    "name": "smartball-squished",
                    "value": "smartball-squished"
                }
            ]
        },
        "sparkle": {
            "path": "./assets/images/particles/",
            "sprites": [
                {
                    "name": "sparkle-",
                    "value": "sparkle-",
                    "start": 0,
                    "end": 1
                },
                {
                    "name": "sparkle-dark-",
                    "value": "sparkle-dark-",
                    "start": 0,
                    "end": 1
                }
            ]
        },
        "spiky": {
            "path": "./assets/images/creatures/spiky/",
            "sprites": [
                {
                    "name": "hellspiky-angry",
                    "value": "angry"
                },
                {
                    "name": "spiky-walk-",
                    "value": "spiky-",
                    "start": 0,
                    "end": 7
                },
                {
                    "name": "spiky-sleep-",
                    "value": "spiky_sleep-",
                    "start": 0,
                    "end": 3
                },
                {
                    "name": "hellspiky-walk-",
                    "value": "hellspiky-",
                    "start": 0,
                    "end": 7
                },
                {
                    "name": "hellspiky-motionblur",
                    "value": "hellspiky-motionblur"
                }
            ]
        },
        "creature-thinking": {
            "path": "./assets/images/objects/thinking/",
            "sprites": [
                {
                    "name": "thinking-smaller",
                    "value": "thinking-smaller"
                },
                {
                    "name": "thinking-small",
                    "value": "thinking-small"
                },
                {
                    "name": "thinking-max",
                    "value": "thinking-max"
                },
                {
                    "name": "thinking-lightning",
                    "value": "lightning"
                }
            ]
        },
        "spike": {
            "path": "./assets/images/objects/spikes/",
            "sprites": [
                {
                    "name": "blood-spike-down",
                    "value": "blood-spike-down"
                },
                {
                    "name": "blood-spike-left",
                    "value": "blood-spike-left"
                },
                {
                    "name": "blood-spike-right",
                    "value": "blood-spike-right"
                },
                {
                    "name": "blood-spike-up",
                    "value": "blood-spike-up"
                },

                {
                    "name": "spike-down",
                    "value": "spike-down"
                },
                {
                    "name": "spike-left",
                    "value": "spike-left"
                },
                {
                    "name": "spike-right",
                    "value": "spike-right"
                },
                {
                    "name": "spike-up",
                    "value": "spike-up"
                }
            ]
        },
        "UI": {
            "path": "./assets/images/ui/",
            "sprites": [
                {
                    "name": "healthbar-100",
                    "value": "healthbar-100"
                },
                {
                    "name": "healthbar-66",
                    "value": "healthbar-66"
                },
                {
                    "name": "healthbar-33",
                    "value": "healthbar-33"
                },
                {
                    "name": "healthbar-0",
                    "value": "healthbar-0"
                },
                {
                    "name": "healthbar-border",
                    "value": "healthbar-border"
                },
                {
                    "name": "coins",
                    "value": "coins"
                },
                {
                    "name": "lives",
                    "value": "lives",
                },
                {
                    "name": "clock",
                    "value": "clock"
                },
                {
                    "name": "medium-font-",
                    "value": "fonts/",
                    "start": 0,
                    "end": 9
                }

            ]
        },
        "snow-rocks": {
            "path": "./assets/images/level/snow/",
            "spritesheets": [
                {
                    "name": "snow-rocks",
                    "value": "rocks-snow",
                    "frameWidth": 32,
                    "frameHeight": 32,
                    "number": 16
                }
            ]
        },
        "debug-camera": {
            "path": "./assets/images/ui/debug/camera/",
            "sprites": [
                {
                    "name": "camera-down",
                    "value": "camera-down"
                },
                {
                    "name": "camera-up",
                    "value": "camera-up"
                },
                {
                    "name": "camera-left",
                    "value": "camera-left"
                },
                {
                    "name": "camera-right",
                    "value": "camera-right"
                }
            ]
        },
        "menu": {
            "path": "./assets/images/ui/menu/",
            "sprites": [
                {
                    "name": "menu-background",
                    "value": "menu-background"
                },
                {
                    "name": "back-button",
                    "value": "back"
                },
                {
                    "name": "back-button-hover",
                    "value": "back-hover"
                },
                {
                    "name": "save-game-slot",
                    "value": "save-game-slot"
                },
                {
                    "name": "save-game-slot-hover",
                    "value": "save-game-slot-hover"
                },
                {
                    "name": "paused-title",
                    "value": "paused-title"
                },
                {
                    "name": "press-p-unpause", 
                    "value": "press-p-unpause"
                },

                {
                    "name": "slot-1",
                    "value": "slot-1"
                },
                {
                    "name": "slot-2",
                    "value": "slot-2"
                },
                {
                    "name": "slot-3",
                    "value": "slot-3"
                }
            ]
        },
        "dialog": {
            "path": "./assets/images/ui/dialog/",
            "sprites": [
                {
                    "name": "dialog-bg",
                    "value": "dialog-bg"
                },
                {
                    "name": "no",
                    "value": "no"
                },
                {
                    "name": "no-hover", 
                    "value": "no-hover"
                },
                {
                    "name": "yes",
                    "value": "yes"
                },
                {
                    "name": "yes-hover",
                    "value": "yes-hover"
                },
                {
                    "name": "save-dialog-title",
                    "value": "save-dialog-title"
                },
                {
                    "name": "overwrite-save-game",
                    "value": "overwrite-save-game"
                }
            ]
        },
        "menu-lines": {
            "path": "./assets/images/ui/menu/lines/",
            "sprites": [
                {
                    "name": "hl-mblur-left",
                    "value": "hl-mblur-left"
                },
                {
                    "name": "hl-mid",
                    "value": "hl-mid"
                },
                {
                    "name": "hl-mblur-right",
                    "value": "hl-mblur-right"
                }
            ]
        },
        "gamemenu": {
            "path": "./assets/images/ui/menu/gamemenu/",
            "sprites": [
                {
                    "name": "exit-to-main-menu",
                    "value": "exit-to-main-menu"
                },
                {
                    "name": "exit-to-main-menu-hover",
                    "value": "exit-to-main-menu-hover"
                },
                {
                    "name": "load-game",
                    "value": "load-game"
                },
                {
                    "name": "load-game-hover",
                    "value": "load-game-hover"
                },
                {
                    "name": "save-game",
                    "value": "save-game"
                },
                {
                    "name": "save-game-hover",
                    "value": "save-game-hover"
                },
                {
                    "name": "resume-game", 
                    "value": "resume-game"
                },
                {
                    "name": "resume-game-hover",
                    "value": "resume-game-hover"
                },
                {
                    "name": "settings",
                    "value": "settings"
                },
                {
                    "name": "settings-hover",
                    "value": "settings-hover"
                },
                {
                    "name": "gamemenu-title",
                    "value": "title"
                }
            ]
        },
        "settingsmenu": {
            "path": "./assets/images/ui/menu/settingsmenu/",
            "sprites": [
                {
                    "name": "audio",
                    "value": "audio"
                },
                {
                    "name": "audio-hover",
                    "value": "audio-hover"
                },
                {
                    "name": "gameplay",
                    "value": "gameplay"
                },
                {
                    "name": "gameplay-hover",
                    "value": "gameplay-hover"
                },
                {
                    "name": "key-bindings",
                    "value": "key-bindings"
                },
                {
                    "name": "key-bindings-hover",
                    "value": "key-bindings-hover"
                },
                {
                    "name": "video",
                    "value": "video"
                },
                {
                    "name": "video-hover",
                    "value": "video-hover"
                },
                {
                    "name": "settingsmenu-title",
                    "value": "title"
                },
                {
                    "name": "dot",
                    "value": "dot"
                }
            ]
        }
    }
};