# ASCII-Utils
A lightweight JavaScript library for generating, transforming, and animating ASCII art from math functions, shapes, images, and DOM elements.

(Note: `shapes`, `transform`, `convert`, and `animation` work in both Node.js and browsers. `website.js` requires a browser DOM.)

## What Each Module Does
* **`index.js`**: Entry point that re exports all modules as a single public API.
* **`shapes.js`**: Generates 2D coordinate points from math functions (`sin`, `cos`, `circle`, etc.) and built-in shapes (`star`, `cube`, `house`, etc.).
* **`website.js`**: Converts images, canvases, and live DOM elements into 2D point arrays (and restores DOM elements afterward).
* **`transform.js`**: Manipulates 2D point arrays (rotate, offset, normalize) and rotates 2D viewport grids.
* **`convert.js`**: Maps 2D points onto a character grid and renders them into strings via `viewportPipelineHelper`.
* **`animation.js`**: Generates frame sequences, plays/loops/rewinds them using `requestAnimationFrame`, and handles JSON import/export.

## How the Architecture Works
Everything in **ASCII-Utils** flows through a simple 4-step pipeline (`viewportPipelineHelper`):
1. **Generate Points**: Raw `[x, y, { char }]` coordinates are created from a math function, a predefined shape (`shapes.js`), or pixels from an image/DOM element (`website.js`).
2. **Transform Points**: Coordinates are rotated, offset, and normalized to a `0–1` scale (`transform.js`).
3. **Map to Viewport**: Normalized points are placed onto a 2D character grid (`convert.js`), which can also be rotated as a whole (`transform.js`).
4. **Render / Animate**: The 2D grid is flattened into a newline-separated string (`convert.js`), or captured across multiple frames and played back over time (`animation.js`).

## Examples

<iframe src="https://giphy.com/embed/L4rRrkRCcO4ftj1CLU" width="480" height="384" style="" frameBorder="0" class="giphy-embed" allowFullScreen></iframe><p><a href="https://giphy.com/gifs/L4rRrkRCcO4ftj1CLU">via GIPHY</a></p>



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

## Common Usage

### 1. Math Functions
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

### 3. DOM Elements & Images
```javascript
import { elementToAscii, restoreElement } from 'ascii-utils';

const card = document.querySelector('.my-card');

// Convert element to ASCII
await elementToAscii(card, { viewportWidth: 100, viewportHeight: 30 });

// Restore original HTML/CSS
restoreElement(card);

```