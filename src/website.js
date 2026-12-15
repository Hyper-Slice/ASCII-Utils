/**
 * @file website.js
 * @description Utility functions for converting HTML elements and images
 * into ASCII representations and point data.
 *
 * The module exposes several helpers:
 *  • {@link canvasToPoints} – Convert a canvas to an array of point data.
 *  • {@link loadImg} – Load an image element.
 *  • {@link imageToCanvas} – Render an image into a canvas.
 *  • {@link elementToCanvas} – Render an arbitrary DOM element into a canvas.
 *  • {@link elementToPoints} – Convert an element or image into point data.
 *  • {@link imgListToPoints} – Convert a list of image URLs into point data.
 *  • {@link elementToAscii} – Replace an element’s content with its ASCII art.
 *  • {@link restoreElement} – Restore an element from a previous ASCII conversion.
 *
 * All functions are documented using JSDoc and follow camelCase naming.
 */

import * as convert from "./convert.js";

/**
 * Default character selector used when converting pixel data to ASCII.
 * The selector chooses a character from a predefined ramp based on the
 * brightness of the pixel. Transparent or very faint pixels are replaced
 * with a space.
 *
 * @param {number[]} rgba - Array of RGBA values (0‑255).
 * @returns {{ rgba: number[], char: string }} The original RGBA values and
 *          the selected ASCII character.
 */
const defaultCharSelector = (rgba) => {
  const [r, g, b, a = 1] = rgba;
  const alphaNormalized = a <= 1 ? a * 255 : a;
  const ramp = " ,:-=+*#%@";

  if (alphaNormalized < 50) {
    return { rgba, char: " " };
  }

  const brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const charIndex = Math.floor((brightness / 255) * (ramp.length - 1));

  return {
    rgba,
    char: ramp[charIndex],
  };
};

/**
 * Convert a canvas into an array of point objects.
 * Each point includes the X, Y coordinates (scaled to 1‑pixel width) and
 * an object containing the pixel’s RGBA values and the ASCII character
 * chosen by {@link defaultCharSelector}.
 *
 * @param {HTMLCanvasElement} canvas - Canvas to read.
 * @param {Object} [options] - Optional parameters.
 * @param {Function} [options.charSelector=defaultCharSelector] - Function
 *   that maps RGBA to a character.
 * @returns {Array<[number, number, { rgba: number[], char: string }]>}
 */
export function canvasToPoints(canvas, options = {}) {
  const { charSelector = defaultCharSelector } = options;
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;

  if (width === 0 || height === 0) return [];
  let rawImageData;
  try {
    rawImageData = ctx.getImageData(0, 0, width, height).data;
      } catch (e) {
    throw new Error("Failed to gather image data from canvas", {cause:e});
  }
  const points = [];

  for (let y = 0; y < height; y++) {
    const lineOffset = y * width * 4;
    for (let x = 0; x < width * 4; x += 4) {
      const rgba = [
        rawImageData[lineOffset + x],
        rawImageData[lineOffset + x + 1],
        rawImageData[lineOffset + x + 2],
        rawImageData[lineOffset + x + 3],
      ];
      points.push([x / 4, y, charSelector(rgba)]);
    }
  }

  return points;
}

/**
 * Load an image element and resolve when it finishes loading.
 * @param {HTMLImageElement} img - Image element to load.
 * @param {string} imgSource - Source URL.
 * @returns {Promise<HTMLImageElement>} Resolved with the loaded image.
 */
export async function loadImg(img, imgSource) {
  return new Promise((resolve, reject) => {
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imgSource;
  });
}

/**
 * Render an image into a canvas with optional scaling.
 * @param {HTMLImageElement} img - Image to render.
 * @param {Object} [options] - Rendering options.
 * @param {HTMLCanvasElement} [options.canvas=document.createElement("canvas")] - Canvas to draw into.
 * @param {number} [options.widthFactor=2] - Multiplier for the output width.
 * @param {number} [options.scaleFactor=0.3] - Overall scaling factor.
 * @returns {HTMLCanvasElement} The rendered canvas.
 */
export function imageToCanvas(img, options = {}) {
  const {
    canvas = document.createElement("canvas"),
    widthFactor = 2,
    scaleFactor = 0.3,
  } = options;

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  canvas.width = Math.max(1, Math.floor(naturalW * scaleFactor * widthFactor));
  canvas.height = Math.max(1, Math.floor(naturalH * scaleFactor));

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return canvas;
}

/**
 * Recursively clone a DOM element without textual content.
 * @param {Node} sourceNode - Node to clone.
 * @param {boolean} [dropText=true] - Whether to hide text via CSS.
 * @returns {Node} The cloned node.
 */
function cloneElement(sourceNode, dropText = true) {
  const clone = sourceNode.cloneNode(false);

  if (sourceNode.nodeType === Node.ELEMENT_NODE) {
    const computed = window.getComputedStyle(sourceNode);
    for (const prop of computed) {
      clone.style[prop] = computed.getPropertyValue(prop);
    }

    if (dropText) {
      clone.style.color = "transparent";
      clone.style.textShadow = "none";
      clone.style.webkitTextFillColor = "transparent";
    }

    const children = sourceNode.shadowRoot
      ? sourceNode.shadowRoot.childNodes
      : sourceNode.childNodes;

    for (const child of children) {
      clone.appendChild(cloneElement(child, dropText));
    }
  }

  return clone;
}

/**
 * Render a DOM element into a canvas.
 * @param {Element} element - Element to render.
 * @param {Object} [options] - Rendering options.
 * @param {HTMLCanvasElement} [options.canvas=document.createElement("canvas")] - Canvas to draw into.
 * @param {boolean} [options.dropText=true] - Hide text when cloning.
 * @param {number} [options.widthFactor=2] - Width scaling factor.
 * @param {number} [options.scaleFactor=0.3] - Overall scaling factor.
 * @returns {Promise<HTMLCanvasElement>} Rendered canvas.
 */
export async function elementToCanvas(element, options = {}) {
  const {
    canvas = document.createElement("canvas"),
    dropText = true,
    widthFactor = 2,
    scaleFactor = 0.3,
  } = options;

  const rect = element.getBoundingClientRect();
  const width = element.offsetWidth || Math.ceil(rect.width);
  const height = element.offsetHeight || Math.ceil(rect.height);

  const deepClone = cloneElement(element, dropText);
  const xhtml = new XMLSerializer().serializeToString(deepClone);

  const svgString = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <foreignObject width="100%" height="100%">
        ${xhtml}
      </foreignObject>
    </svg>
  `;

 
  const url  = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
  const img = new Image();

  try {
    await loadImg(img, url);
    return imageToCanvas(img, { canvas, widthFactor, scaleFactor });
  } 
  catch(e){
    throw new Error("Failed to load image", {cause:e});
    
  }
}

/**
 * Convert an element or image into point data.
 * @param {Element|HTMLImageElement|HTMLCanvasElement} element - Target element.
 * @param {Object} [options] - Options passed to the underlying rendering functions.
 * @returns {Promise<Array<[number, number, { rgba: number[], char: string }]>>}
 */
export async function elementToPoints(element, options = {}) {
  let canvas;

  if (element instanceof HTMLCanvasElement) {
    canvas = element;
  } else if (element instanceof HTMLImageElement) {
    if (!element.complete) {
      await loadImg(element, element.src);
    }
    canvas = imageToCanvas(element, options);
  } else {
    canvas = await elementToCanvas(element, options);
  }

  return canvasToPoints(canvas, options);
}

/**
 * Convert a list of image URLs into point data arrays.
 * @param {Object} [options] - Options for loading and rendering.
 * @param {string[]} [options.imgSources=[]] - URLs to load.
 * @param {HTMLImageElement} [options.img=new Image()] - Image element reused for loading.
 * @returns {Promise<Array<Array<[number, number, { rgba: number[], char: string }]>>>}
 */
export async function imgListToPoints(options = {}) {
  const { imgSources = [], img = new Image(), ...restOptions } = options;
  const pointArray = [];

  for (const source of imgSources) {
    await loadImg(img, source);
    const points = await elementToPoints(img, restOptions);
    pointArray.push(points);
  }

  return pointArray;
}

/**
 * Replace an element’s content with an ASCII art representation.
 * The original content and styles are backed up on the element and can be
 * restored with {@link restoreElement}.
 * @param {Element} element - Target element.
 * @param {Object} [options] - Rendering options.
 * @param {number} [options.viewportWidth=150] - Desired ASCII width.
 * @param {number} [options.viewportHeight=40] - Desired ASCII height.
 * @param {boolean} [options.dropText=true] - Hide text during rendering.
 * @param {number} [options.scaleFactor=0.6] - Scale factor for image conversion.
 * @param {number} [options.widthFactor=2] - Width scaling factor.
 * @param {string} [options.fontFamily='monospace'] - Font for the <pre> element.
 * @param {string|null} [options.textColor=null] - Override element text color.
 * @returns {Promise<Element>} The element with its content replaced by ASCII.
 */
export async function elementToAscii(element, options = {}) {
  element._asciiBackup = {
    html: element.innerHTML,
    cssText: element.style.cssText,
    className: element.getAttribute("class"),
  };

  const {
    viewportWidth = 150,
    viewportHeight = 40,
    dropText = true,
    scaleFactor = 0.6,
    widthFactor = 2,
    fontFamily = "monospace",
    textColor = null,
  } = options;

  const targetW = element.offsetWidth;
  const targetH = element.offsetHeight;
  const computed = window.getComputedStyle(element);
  const originalDisplay = computed.display === "inline" ? "inline-block" : computed.display;
  const resolvedColor = textColor || computed.color;

  const points = await elementToPoints(element, {
    dropText,
    scaleFactor,
    widthFactor,
  });

  const asciiString = convert.viewportPipelineHelper({
    pointSource: points,
    flipY: false,
    viewportWidth,
    viewportHeight,
  });

  element.removeAttribute("class");
  element.style.all = "unset";
  element.style.display = originalDisplay || "block";
  element.style.position = "relative";
  element.style.width = `${targetW}px`;
  element.style.height = `${targetH}px`;
  element.style.overflow = "hidden";
  element.style.boxSizing = "border-box";
  element.style.color = resolvedColor;

  const pre = document.createElement("pre");
  const baseFontSize = 20;
  pre.style.all = "unset";
  pre.style.display = "block";
  pre.style.fontFamily = fontFamily;
  pre.style.fontSize = `${baseFontSize}px`;
  pre.style.lineHeight = `${baseFontSize}px`;
  pre.style.letterSpacing = "0px";
  pre.style.whiteSpace = "pre";
  pre.style.color = resolvedColor;
  pre.style.position = "absolute";
  pre.style.top = "0";
  pre.style.left = "0";
  pre.style.pointerEvents = "none";
  pre.style.transformOrigin = "top left";
  pre.textContent = asciiString;

  element.innerHTML = "";
  element.appendChild(pre);

  const naturalW = pre.scrollWidth;
  const naturalH = pre.scrollHeight;
  const scaleX = naturalW > 0 ? targetW / naturalW : 1;
  const scaleY = naturalH > 0 ? targetH / naturalH : 1;
  pre.style.transform = `scale(${scaleX}, ${scaleY})`;

  return element;
}

/**
 * Restore an element that was previously converted to ASCII.
 * @param {Element} element - Element to restore.
 * @returns {Element} The element restored to its original state.
 */
export function restoreElement(element) {
  if (!element._asciiBackup) {
    return element;
  }

  const saved = element._asciiBackup;
  element.innerHTML = saved.html;
  element.style.cssText = saved.cssText;

  if (saved.className !== null) {
    element.setAttribute("class", saved.className);
  } else {
    element.removeAttribute("class");
  }

  delete element._asciiBackup;
  return element;
}
