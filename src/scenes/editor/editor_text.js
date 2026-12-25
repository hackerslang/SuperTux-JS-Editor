export const SUPERTUX_FONT_FAMILY = 'SuperTux-Medium';

export function supertuxTextStyle(style = {}) {
  return {
    fontFamily: SUPERTUX_FONT_FAMILY,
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
