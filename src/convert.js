/**
 * @file convert.js
 * @description Converters between point data and viewport representations.
 */

import * as transform from "./transform.js";
import * as shapes from "./shapes.js";

/**
 * Converts an array of points into a 2‑D viewport array.
 *
 * @param {Array} points - Points in the form [x, y, pointData].
 * @param {Object} [options={}] - Configuration options.
 * @param {Object} [options.emptyPointData={ char: " " }] - Data for empty cells.
 * @param {Object} [options.pointData={ char: "*" }] - Default data for points.
 * @param {number} [options.viewportHeight=100] - Height of the viewport.
 * @param {number} [options.viewportWidth=100] - Width of the viewport.
 * @param {boolean} [options.keepViewportScale=false] - Preserve original scale.
 * @param {Array|null} [options.bounds=null] - Custom bounds [xMax, xMin, yMax, yMin].
 * @param {boolean} [options.flipY=true] - Flip Y‑axis.
 * @returns {Array<Array<Object>>} 2‑D array representing the viewport.
 */
export function pointsToViewport(points, options = {}) {
  const {
    emptyPointData = { char: " " },
    pointData = { char: "*" },
    viewportHeight = 100,
    viewportWidth = 100,
    keepViewportScale = false,
    bounds = null,
    flipY = true,
  } = options;

  let activeBounds = bounds;
  if (keepViewportScale && !activeBounds) {
    const maxR = points.reduce((max, p) => Math.max(max, Math.hypot(p[0], p[1])), 0);
    activeBounds = [maxR, -maxR, maxR, -maxR];
  }

  points = transform.normalizePoints(points, activeBounds, flipY);
  points = transform.addDefaultPointData(points, pointData);

  const viewport = Array.from({ length: viewportHeight }, () =>
    Array.from({ length: viewportWidth }, () => ({ ...emptyPointData }))
  );

  points.forEach(point => {
    const x = Math.round(point[0] * (viewportWidth - 1));
    const y = Math.round(point[1] * (viewportHeight - 1));
    if (y >= 0 && y < viewportHeight && x >= 0 && x < viewportWidth) {
      viewport[y][x] = { ...point[2] };
    }
  });

  return viewport;
}

/**
 * Renders a viewport array to a string.
 *
 * @param {Array<Array<Object>>} viewport - 2‑D viewport.
 * @param {Object} [options={}] - Formatting options.
 * @param {Function} [options.cellSelector] - Function to extract a string from a cell.
 * @param {Function} [options.rowSelector] - Function to join rows.
 * @returns {string} String representation.
 */
export function viewportToString(viewport, options = {}) {
  const {
    cellSelector = (row) => row.map(point => point.char).join(""),
    rowSelector = (rows) => rows.join("\n"),
  } = options;

  return rowSelector(viewport.map((row, y) => cellSelector(row, y)), viewport);
}

/**
 * Helper that chains point generation, rotation, viewport mapping and rendering.
 *
 * @param {Object} options - Options passed to all stages.
 * @param {number} [options.pointsAngle=0] - Rotation of raw points.
 * @param {number} [options.viewportAngle=0] - Rotation of the viewport.
 * @param {Object} [options.emptyPointData={}] -  point data for empty cells.
 * @param {Function|Array} [options.pointSource] - Function or array of points.
 * @returns {string} Rendered ASCII string.
 */
export function viewportPipelineHelper(options = {}) {
  const {
    pointsAngle = 0,
    viewportAngle = 0,
    emptyPointData = { char: " " },
    pointSource,
  } = options;

  let rawPoints;
  if (typeof pointSource === "function") {
    rawPoints = pointSource(options);
  } else if (Array.isArray(pointSource)) {
    rawPoints = pointSource.map(p => (p.length > 2 ? [p[0], p[1], { ...p[2] }] : [...p]));
  } else {
    rawPoints = shapes.genPoints(options);
  }

  const rotatedPoints = transform.rotatePoints2D(rawPoints, pointsAngle);
  const viewport = pointsToViewport(rotatedPoints, options);
  const rotatedViewport = transform.rotateViewport(viewport, viewportAngle, emptyPointData);

  return viewportToString(rotatedViewport, options);
}
