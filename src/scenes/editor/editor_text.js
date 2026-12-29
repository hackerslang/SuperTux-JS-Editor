export const SUPERTUX_FONT_FAMILY = 'SuperTux-Medium';
export const SUPERTUX_TEXT_SHADOW_CSS = '1px 1px 1px #000000';

export function supertuxTitleStyle(style = {}) {
  return {
    fontFamily: SUPERTUX_FONT_FAMILY,
    fontSize: '24px',
    color: '#ffffff',
    stroke: '#1c1c2e',
    strokeThickness: 3,
    resolution: 2,
    padding: { x: 4, y: 4 },
    shadow: {
      offsetX: 2,
      offsetY: 2,
      color: '#000000',
      blur: 2,
      stroke: true,
      fill: true
    },
    ...style
  };
}

export function supertuxTextStyle(style = {}) {
  return {
    fontFamily: SUPERTUX_FONT_FAMILY,
    resolution: 2,
    padding: { right: 3, bottom: 3 },
    ...style,
    shadow: {
      offsetX: 1,
      offsetY: 1,
      color: '#000000',
      blur: 1,
      stroke: false,
      fill: true,
      ...style.shadow
    }
  };
}
