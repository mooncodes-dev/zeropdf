import { degrees } from '@cantoo/pdf-lib';

// Helpers to place content in "visual" page coordinates (top-left of what the user sees)
// when a page has /Rotate 0/90/180/270.
export function visualInfo(page) {
  const { width, height } = page.getSize();
  const rot = (((page.getRotation().angle || 0) % 360) + 360) % 360;
  const swapped = rot === 90 || rot === 270;
  return { vw: swapped ? height : width, vh: swapped ? width : height, rot, width, height };
}

// x: distance from left (pt), y: distance from bottom (pt) in visual space.
export function toPdfPoint(page, x, y) {
  const { width, height, rot } = visualInfo(page);
  switch (rot) {
    case 90: return { x: width - y, y: x, rotate: degrees(90) };
    case 180: return { x: width - x, y: height - y, rotate: degrees(180) };
    case 270: return { x: y, y: height - x, rotate: degrees(-90) };
    default: return { x, y, rotate: degrees(0) };
  }
}
