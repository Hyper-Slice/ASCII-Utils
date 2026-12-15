# ASCII-Utils

A lightweight JavaScript library for generating, transforming, and animating ASCII art from math functions, shapes, images, and DOM elements.

> **Environment:** `shapes`, `transform` and `convert` work in both Node.js and browsers. `website.js` needs a browser DOM. In `animation.js`, `captureAnimationFrames`, `animationToJson` and `loadJsonAnimation` also work in Node; `Animation.start` and `saveJsonAnimationFile` need a browser.

## Contents

- [Quick Start](#quick-start)
- [Examples](#examples)
- [How It Works](#how-it-works)
- [Common Usage](#common-usage)
- [Making Your Own Shapes and Functions](#making-your-own-shapes-and-functions)
- [Options Reference](#options-reference)

## Quick Start

```javascript
import { viewportPipelineHelper, shapes } from 'ascii-utils';

// Render a built-in shape to an ASCII string
const asciiStar = viewportPipelineHelper({
  pointSource: shapes.genShape({ shape: shapes.star }),
  viewportWidth: 40,
  viewportHeight: 20,
});

console.log(asciiStar);
```

## Examples

![Animated demo](https://media.giphy.com/media/L4rRrkRCcO4ftj1CLU/giphy.gif)

```
                                          *
                                          *
                                          *
                                          *
                                          *
                                          *
                                          *
                                          *
                                          *
                                          *
                                          *
                                          *
                                          *
                                          **
                                          **
                                            *******
  ************************************            ********************************
                                    ****
                                        *
                                        **
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
                                        *
```

## How It Works

Everything flows through a simple 4-step pipeline, wrapped by `viewportPipelineHelper`:

1. **Generate points**: Raw `[x, y, { char }]` coordinates come from a math function or built-in shape (`shapes.js`), or from the pixels of an image or DOM element (`website.js`).
2. **Transform points**: Coordinates are rotated, offset, and normalized to a `0–1` scale (`transform.js`).
3. **Map to viewport**: Normalized points are placed onto a 2D character grid (`convert.js`), which can also be rotated as a whole (`transform.js`).
4. **Render / animate**: The grid is flattened into a newline-separated string (`convert.js`), or captured across several frames and played back over time (`animation.js`).

### Modules

| Module | Purpose |
|---|---|
| `shapes.js` | Generates 2D points from math functions (`sin`, `cos`, `circle`, ...) and built-in shapes (`star`, `cube`, `house`, ...) |
| `website.js` | Converts images, canvases, and live DOM elements into 2D point arrays, and restores DOM elements afterward |
| `transform.js` | Rotates, offsets, and normalizes 2D point arrays, and rotates 2D viewport grids |
| `convert.js` | Maps 2D points onto a character grid and renders them to strings via `viewportPipelineHelper` |
| `animation.js` | Generates frame sequences, plays / loops / rewinds them with `requestAnimationFrame`, and handles JSON import / export |
| `index.js` | Entry point that re-exports every module as a single public API |

## Common Usage

### 1. Math functions

```javascript
import { viewportPipelineHelper, shapes } from 'ascii-utils';

const wave = viewportPipelineHelper({
  sampleFunction: shapes.sin,
  freq: 0.5,
  amp: 8,
  viewportWidth: 60,
  viewportHeight: 15,
});
```

### 2. Animations

```javascript
import { captureAnimationFrames, Animation, shapes } from 'ascii-utils';

const frames = captureAnimationFrames({
  pointSource: shapes.genShape({ shape: shapes.cube }),
  animationParameter: 'pointsAngle',
  startValue: 0,
  stopValue: 360,
  animationRate: 15,
  viewportWidth: 40,
  viewportHeight: 20,
});

const anim = new Animation(frames, 12, false, true);
anim.start((frame) => {
  document.getElementById('screen').textContent = frame;
});
```

### 3. DOM elements and images

```javascript
import { elementToAscii, restoreElement } from 'ascii-utils';

const card = document.querySelector('.my-card');

// Convert element to ASCII
await elementToAscii(card, { viewportWidth: 100, viewportHeight: 30 });

// Restore original HTML/CSS
restoreElement(card);
```

## Making Your Own Shapes and Functions

The built-in shapes and math functions are just examples. Copy one and change it.

### Custom shapes

A shape is a list of segments made with `addSegment`. Here is the built-in `triangle` from `shapes.js`:

```javascript
export const triangle = [
  addSegment({ origin: [-6, -4], endPoint: [6, -4] }),
  addSegment({ origin: [6, -4], endPoint: [0, 6] }),
  addSegment({ origin: [0, 6], endPoint: [-6, -4] }),
];
```

To make your own, list the segments and pass them to `genShape`:

```javascript
import { viewportPipelineHelper, shapes } from 'ascii-utils';

const { addSegment, genShape } = shapes;

const myShape = [
  addSegment({ origin: [0, 10], endPoint: [0, 0] }),
  addSegment({ origin: [0, 0], endPoint: [6, 0] }),
];

const art = viewportPipelineHelper({
  pointSource: genShape({ shape: myShape }),
  viewportWidth: 30,
  viewportHeight: 15,
});
```

Shapes don't need to be centred or any particular size, because the viewport scales them to fit. If the sloped edges of a shape go beyond `y = ±15`, pass `yAxisBounds` to `genShape` or they will be cropped. Each segment is sampled along its own x range, so `xAxisBounds` has no effect on shapes.

### Custom math functions

A math function takes `x` and the options object, and returns `[x, y]`. Here is the built-in `sin`:

```javascript
export function sin(x, options = {}) {
  const { freq = 0.4, amp = 10, offset = 0 } = options;
  const y = Math.sin(x * freq) * amp + offset;
  return [x, y];
}
```

Write your own the same way and pass it as `sampleFunction`. Any extra options you add are passed through to it:

```javascript
import { viewportPipelineHelper } from 'ascii-utils';

function wobble(x, options = {}) {
  const { amp = 5 } = options;
  return [x, Math.sin(x) * amp + x * 0.3];
}

const art = viewportPipelineHelper({
  sampleFunction: wobble,
  amp: 8,
  viewportWidth: 60,
  viewportHeight: 15,
});
```

To return several points per `x` (like the built-in `circle`), return an array of points: `[[x, y], [x, -y]]`.

### Custom characters

To pick the character for individual points, pass your own array as `pointSource`, with each point as `[x, y, { char }]`:

```javascript
const art = viewportPipelineHelper({
  pointSource: [[0, 0, { char: "@" }], [1, 1, { char: "#" }]],
  viewportWidth: 20,
  viewportHeight: 10,
});
```

Points without a data object use the `pointData` option (default `{ char: "*" }`).

## Options Reference

Most functions take a single options object. Defaults are shown in the tables. `viewportPipelineHelper` passes its whole options object to every stage, so options from any module below can be combined in one call.

### `convert.js`

#### `viewportPipelineHelper(options)`

| Option | Default | Description |
|---|---|---|
| `pointSource` | none | A function `(options) => points`, or an array of points. If omitted, `sampleFunction` is sampled instead |
| `pointsAngle` | `0` | Rotation (degrees) applied to the raw points |
| `viewportAngle` | `0` | Rotation (degrees) applied to the finished grid |
| `emptyPointData` | `{ char: " " }` | Data used for empty cells |

Also accepts everything from `pointsToViewport`, `viewportToString` and `genPoints`.

#### `pointsToViewport(points, options)`

| Option | Default | Description |
|---|---|---|
| `viewportWidth` | `100` | Grid width in characters |
| `viewportHeight` | `100` | Grid height in characters |
| `pointData` | `{ char: "*" }` | Default data for points that have none |
| `emptyPointData` | `{ char: " " }` | Data used for empty cells |
| `keepViewportScale` | `false` | Scale around the origin using the furthest point, so shapes keep their size while rotating |
| `bounds` | `null` | Custom bounds `[xMax, xMin, yMax, yMin]` |
| `flipY` | `true` | Flip the Y axis (set `false` for image data) |

#### `viewportToString(viewport, options)`

| Option | Default | Description |
|---|---|---|
| `cellSelector` | `(row) => row.map(p => p.char).join("")` | Turns one row of cells into a string |
| `rowSelector` | `(rows) => rows.join("\n")` | Joins the row strings into the final output |

### `shapes.js`

#### `genPoints(options)`

| Option | Default | Description |
|---|---|---|
| `sampleFunction` | `line` | Function `(x, options) => [x, y]` or `[[x, y], ...]` |
| `rangeRestriction` | `rangeClip` | Function `(value, bounds)` that limits Y output |
| `xAxisBounds` | `[-15, 15]` | `[min, max]` X range to sample |
| `yAxisBounds` | `[-15, 15]` | `[min, max]` Y range to keep |
| `samplingResolution` | `1` | Step size along the X axis |

All options are also passed to `sampleFunction`, so its own settings (see the math functions table below) go in the same object.

#### `genShape(options)`

| Option | Default | Description |
|---|---|---|
| `shape` | `triangle` | List of segments (see built-in shapes) |
| `samplingResolution` | `1` | Step size along each segment |
| `yAxisBounds` | `[-15, 15]` | Y range to keep for sloped segments |

#### `addSegment({ origin, endPoint })`

| Option | Default | Description |
|---|---|---|
| `origin` | `[0, 0]` | Start of the segment |
| `endPoint` | `[1, 1]` | End of the segment |

#### Range restrictions

| Function | Behaviour |
|---|---|
| `rangeClip(value, [min, max])` | Returns `Infinity` (point dropped) if out of range |
| `rangeClamp(value, [min, max])` | Clamps the value into range |

#### Built-in shapes

`triangle`, `rectangle`, `diamond`, `house`, `cube`, `hexagon`, `arrow`, `cross`, `star`

#### Math functions

| Function | Options (defaults) |
|---|---|
| `sin` | `freq` (0.4), `amp` (10), `offset` (0) |
| `cos` | `freq` (0.1), `amp` (10), `offset` (0) |
| `tan` | `freq` (0.1), `amp` (10), `offset` (0) |
| `line` | `m` (1), `c` (0) |
| `parabola` | `a` (1), `b` (0), `c` (0) |
| `cubic` | `a` (1), `b` (1), `c` (1), `d` (0) |
| `hyperbola` | `a` (1), `b` (1), `c` (0) |
| `exponential` | `a` (1), `b` (1), `c` (0) |
| `euler` | `a` (1), `c` (0) |
| `circle` | `r` (1) |

### `transform.js`

These take positional arguments rather than an options object.

| Function | Arguments | Description |
|---|---|---|
| `rotatePoints2D` | `(points, angle)` | Rotate points around the origin (degrees) |
| `transposePoints2D` | `(points)` | Swap X and Y |
| `offsetPoints` | `(points, xOffset, yOffset)` | Move points |
| `normalizePoints` | `(points, customBounds = null, flipY = true)` | Scale points to 0–1 |
| `addDefaultPointData` | `(points, pointData = {})` | Give points without data a default |
| `combinePoints` | `(points, xOffset, yOffset, basePoints)` | Offset one set and merge it with another |
| `rotateViewport` | `(viewport, angle, emptyPointData = { char: " " })` | Rotate a finished grid |
| `getBounds` | `(points)` | Returns `[xMax, xMin, yMax, yMin]` |

### `animation.js`

#### `captureAnimationFrames(options)`

| Option | Default | Description |
|---|---|---|
| `animationParameter` | none | Name of the option that changes each frame (e.g. `"pointsAngle"`) |
| `startValue` | none | First value of that option |
| `stopValue` | none | Last value of that option |
| `animationRate` | none | Increment between frames |
| `animationCallback` | `viewportPipelineHelper` | Function that renders one frame from the options |

#### `new Animation(frames, fps, rewind, reset)`

| Argument | Description |
|---|---|
| `frames` | Array of frame strings |
| `fps` | Frames per second |
| `rewind` | Play forwards then backwards (ping-pong) |
| `reset` | Loop back to the first frame |

If both or neither of `rewind` and `reset` are set, it falls back to `reset`.

| Method | Description |
|---|---|
| `start(sourceSetter)` | Begin playing; `sourceSetter(frame)` is called for each frame |
| `stop()` | Stop playing |

#### JSON helpers

| Function | Description |
|---|---|
| `animationToJson(animation)` | Object to formatted JSON string |
| `loadJsonAnimation(json)` | JSON string to object |
| `saveJsonAnimationFile(animation, filename = "animation.json")` | Download as a file (browser only) |

### `website.js` (browser only)

| Function | Options (defaults) | Description |
|---|---|---|
| `canvasToPoints(canvas, options)` | `charSelector` (brightness ramp `" ,:-=+*#%@"`) | Canvas pixels to points |
| `loadImg(img, src)` | none | Load an image, resolves when ready |
| `imageToCanvas(img, options)` | `canvas` (new), `widthFactor` (2), `scaleFactor` (0.3) | Draw an image into a canvas |
| `elementToCanvas(element, options)` | `canvas` (new), `dropText` (true), `widthFactor` (2), `scaleFactor` (0.3) | Render a DOM element into a canvas |
| `elementToPoints(element, options)` | Any of the above | Element, image or canvas to points |
| `imgListToPoints(options)` | `imgSources` (`[]`), `img` (new `Image`), plus rendering options | Several image URLs to point arrays |
| `elementToAscii(element, options)` | see below | Replace an element's content with ASCII |
| `restoreElement(element)` | none | Undo `elementToAscii` |

#### `elementToAscii` options

| Option | Default | Description |
|---|---|---|
| `viewportWidth` | `150` | ASCII width in characters |
| `viewportHeight` | `40` | ASCII height in characters |
| `dropText` | `true` | Hide the element's text before capturing |
| `scaleFactor` | `0.6` | Overall scale of the capture |
| `widthFactor` | `2` | Width multiplier (compensates for tall characters) |
| `fontFamily` | `"monospace"` | Font for the ASCII output |
| `textColor` | `null` | Colour override (defaults to the element's colour) |

#### Custom `charSelector`

Receives `[r, g, b, a]` and returns `{ rgba, char }`. Any extra fields you add are kept in the point data.s