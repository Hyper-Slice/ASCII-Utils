// transposes point, x and y swaps 
export function transposePoints2D(points) {
    return points.map(point => [point[1], point[0], ...point.slice(2)]);
}

//rotates points based on a angle given in degrees(NOTE! rotating the points means that the viewport will autoscale the points to fit the rotated version)
export function rotatePoints2D(points, angle) {
    const degrees = angle * (Math.PI / 180);

    return points.map(point => {
        const x = point[0];
        const y = point[1];
        return [
            (x * Math.cos(degrees)) + (y * Math.sin(degrees)),
            ((-1 * x) * Math.sin(degrees)) + (y * Math.cos(degrees)),
            ...point.slice(2)
        ];
    });
}

//normalizes points to a 0-1 scale
export function normalizePoints(points, customBounds = null, flipY = true) {
    const bounds = customBounds || getBounds(points);
    let [xMax, xMin, yMax, yMin] = bounds;

    const xOffset = -xMin;
    const yOffset = -yMin;

    points = offsetPoints(points, xOffset, yOffset);

    xMax = xMax + xOffset;
    yMax = yMax + yOffset;

    return points.map(point => {
        const x = xMax === 0 ? 0 : point[0] / xMax;
        let y = yMax === 0 ? 0 : point[1] / yMax;

        if (flipY) {
            y = 1 - y;
        }

        return [x, y, ...point.slice(2)];
    });
}

//moves a set of points by a offset
export function offsetPoints(points, xOffset, yOffset) {
    return points.map(point => [
        point[0] + xOffset,
        point[1] + yOffset,
        ...point.slice(2)
    ]);
}

//adds a default pointData value to points [x,y,pointData]
export function addDefaultPointData(points, pointData = {}) {
    const {
        char = '*',
    } = pointData;

    return points.map(point => {
        //if point data already exists don't do anything if not add default point data
        return point.length > 2 ? [point[0], point[1], { ...point[2] }] : [point[0], point[1], { char, ...pointData }];
    });
}


//viewport transforms 
export function rotateViewport(viewport, angle, defaultPointData = {}) {
    const {
        emptyPointData = {
            char: " ",
        },
    } = defaultPointData;

    let newViewport = viewport.map(row =>
        Array.from({ length: row.length }, () => ({ ...emptyPointData }))
    );

    const degrees = angle * (Math.PI / 180);

    let wPivot = (viewport[0].length - 1) / 2;
    let hPivot = (viewport.length - 1) / 2;

    for (let height = 0; height < viewport.length; height++) {
        const row = viewport[height];

        for (let width = 0; width < row.length; width++) {
            const point = row[width];

            let rotatedWidth = ((width - wPivot) * Math.cos(degrees)) + ((height - hPivot) * Math.sin(degrees));
            let rotatedHeight = ((-1 * (width - wPivot)) * Math.sin(degrees)) + ((height - hPivot) * Math.cos(degrees));

            rotatedWidth = Math.round(rotatedWidth + wPivot);
            rotatedHeight = Math.round(rotatedHeight + hPivot);
            if (rotatedWidth >= 0 && rotatedHeight >= 0) {
                if (rotatedWidth < row.length && rotatedHeight < viewport.length) {
                    newViewport[rotatedHeight][rotatedWidth] = point;
                }
            }
        }
    }
    return newViewport;
}


//helper functions

//finds the minimum x and y value as well as the maximum x and y value returns an array containing these values 
//[xMax,xMin,yMax,Ymin]
export function getBounds(points) {
    let yMin = Infinity;
    let xMin = Infinity;
    let yMax = -Infinity;
    let xMax = -Infinity;

    points.forEach(point => {
        let x = point[0];
        let y = point[1];

        if (x < xMin) { xMin = x; }
        if (y < yMin) { yMin = y; }
        if (x > xMax) { xMax = x; }
        if (y > yMax) { yMax = y; }
    });

    //       0    1    2    3
    return [xMax, xMin, yMax, yMin];
}

// combines points + offset on new points
export function CombinePoints(points, xOffset, yOffset, basePoints) {
    const clonedBasePoints = basePoints.map(point => [...point]);
    return [...offsetPoints(points, xOffset, yOffset), ...clonedBasePoints];
}