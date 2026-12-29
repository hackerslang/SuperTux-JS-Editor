export function drawPopupFrame(graphics, x, y, width, height) {
  if (width <= 0 || height <= 0) return;

  const radius = Math.min(10, width / 2, height / 2);
  graphics.fillStyle(0x000000, 0.18);
  graphics.fillRoundedRect(x + 5, y + 6, width, height, radius);
  graphics.fillStyle(0x000000, 0.3);
  graphics.fillRoundedRect(x + 2, y + 3, width, height, radius);
  graphics.fillStyle(0x1b2b3d, 0.98);
  graphics.fillRoundedRect(x, y, width, height, radius);

  // Phaser's gradient fill is WebGL-only; bands also work in the canvas renderer.
  for (let offset = 0; offset < height; offset += 2) {
    const bandHeight = Math.min(2, height - offset);
    const edgeDistance = Math.min(offset, height - offset - bandHeight);
    const inset = edgeDistance < radius
      ? radius - Math.sqrt(radius * radius - (radius - edgeDistance) ** 2) : 0;
    const progress = (offset + bandHeight / 2) / height;
    const red = Math.round(44 + (27 - 44) * progress);
    const green = Math.round(65 + (43 - 65) * progress);
    const blue = Math.round(85 + (61 - 85) * progress);
    graphics.fillStyle((red << 16) | (green << 8) | blue, 0.98);
    graphics.fillRect(x + inset, y + offset, Math.max(0, width - inset * 2), bandHeight);
  }

  if (width > 2 && height > 2) {
    graphics.lineStyle(2, 0xb7cde0, 0.6);
    graphics.strokeRoundedRect(x + 1, y + 1, width - 2, height - 2, Math.max(0, radius - 1));
  }
}
