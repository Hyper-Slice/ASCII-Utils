//imports
import * as transform from "./transform.js";
import * as shapes from "./shapes.js";

//converters 


//takes in a list of points outputs a viewport scaled version.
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

    let viewport = Array.from({ length: viewportHeight }, () =>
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


//rasterizer's


//returns a string version of the viewport(work in progress)
export function viewportToString(viewport, options = {}) {
    const {
        cellSelector = (row) => row.map(point => point.char).join(''),
        rowSelector = (rows) => rows.join('\n'),
    } = options;

    return rowSelector(viewport.map((row, y) => cellSelector(row, y)), viewport);
}


export function viewportPipelineHelper(options = {}) {
    const {
        pointsAngle = 0,
        viewportAngle = 0,
        defaultPointData = {},
        pointSource,
    } = options;

    let rawPoints;
    if (typeof pointSource === "function") {
        rawPoints = pointSource(options);
    } else if (Array.isArray(pointSource)) {
        // Clone point tuples so in-place transforms don't mutate the caller's array
        rawPoints = pointSource.map((p) => (p.length > 2 ? [p[0], p[1], { ...p[2] }] : [...p]));
    } else {
        rawPoints = shapes.genPoints(options);
    }

    const rotatedPoints = transform.rotatePoints2D(rawPoints, pointsAngle);
    const viewport = pointsToViewport(rotatedPoints, options);
    const rotatedViewport = transform.rotateViewport(viewport, viewportAngle, defaultPointData);

    return viewportToString(rotatedViewport,options);
}