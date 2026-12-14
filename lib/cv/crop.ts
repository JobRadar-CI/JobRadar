/** Side of the stored CV photo, in pixels (square). */
export const CROP_OUTPUT = 600;

/**
 * Square crop of a picture shown in a `view`-px square: at zoom 1 the square covers the
 * picture's short side; dragging by (x, y) screen px moves the picture. The result is
 * clamped so the square never leaves the picture.
 */
export function cropBox(
  width: number,
  height: number,
  zoom: number,
  offset: { x: number; y: number },
  view: number,
) {
  const size = Math.min(width, height) / Math.max(1, zoom);
  const pxPerScreen = size / view;
  const centerX = (width - size) / 2 - offset.x * pxPerScreen;
  const centerY = (height - size) / 2 - offset.y * pxPerScreen;
  const sx = Math.min(Math.max(0, centerX), width - size);
  const sy = Math.min(Math.max(0, centerY), height - size);
  return {
    sx,
    sy,
    size,
    /** The offset that matches the clamped position (to stop the picture at its edge). */
    offset: {
      x: ((width - size) / 2 - sx) / pxPerScreen,
      y: ((height - size) / 2 - sy) / pxPerScreen,
    },
  };
}
