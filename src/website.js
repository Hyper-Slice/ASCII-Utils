import * as convert from "./convert.js";


const defaultCharSelector = (rgba) => {
  const [r, g, b, a = 1] = rgba;
  const alphaNormalized = a <= 1 ? a * 255 : a;
  const ramp = ' ,:-=+*#%@';

  if (alphaNormalized < 50) {
    return { rgba, char: ' ' };
  }

  const brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const charIndex = Math.floor((brightness / 255) * (ramp.length - 1));

  return {
    rgba,
    char: ramp[charIndex],
  };
};



export function canvasToPoints(canvas, options = {}) {
  const { charSelector = defaultCharSelector } = options;
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;

  if (width === 0 || height === 0) return [];

  const rawImageData = ctx.getImageData(0, 0, width, height).data;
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


export async function loadImg(img, imgSource) {
  return new Promise((resolve, reject) => {
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imgSource;
  });
}


export function imageToCanvas(img, options = {}) {
  const {
    canvas = document.createElement('canvas'),
    widthFactor = 2,
    scaleFactor = 0.3,
  } = options;

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  canvas.width = Math.max(1, Math.floor(naturalW * scaleFactor * widthFactor));
  canvas.height = Math.max(1, Math.floor(naturalH * scaleFactor));

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return canvas;
}


function cloneElement(sourceNode, dropText = true) {
  const clone = sourceNode.cloneNode(false);

  if (sourceNode.nodeType === Node.ELEMENT_NODE) {
    const computed = window.getComputedStyle(sourceNode);
    for (const prop of computed) {
      clone.style[prop] = computed.getPropertyValue(prop);
    }

    if (dropText) {
      clone.style.color = 'transparent';
      clone.style.textShadow = 'none';
      clone.style.webkitTextFillColor = 'transparent';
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


export async function elementToCanvas(element, options = {}) {
  const {
    canvas = document.createElement('canvas'),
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

  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();

  try {
    await loadImg(img, url);
    return imageToCanvas(img, { canvas, widthFactor, scaleFactor });
  } finally {
    URL.revokeObjectURL(url);
  }
}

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

export async function elementToAscii(element, options = {}) {
  
  element._asciiBackup= {html:element.innerHTML, cssText:element.style.cssText,className: element.getAttribute('class')};
  const {
    viewportWidth = 150,
    viewportHeight = 40,
    dropText = true,
    scaleFactor = 0.6,
    widthFactor = 2,
    fontFamily = 'monospace',
    textColor = null,
  } = options;

  const targetW = element.offsetWidth;
  const targetH = element.offsetHeight;
  const computed = window.getComputedStyle(element);
  const originalDisplay = computed.display === 'inline' ? 'inline-block' : computed.display;
  const resolvedColor = textColor || computed.color;

  const points = await elementToPoints(element, {
    dropText,
    scaleFactor,
    widthFactor,
  });

  const asciiString = convert.viewportPipelineHelper({
    pointSource: points,
    pointsAngle: 180,
    viewportWidth,
    viewportHeight,
  });

  element.removeAttribute('class');
  element.style.all = 'unset';
  element.style.display = originalDisplay || 'block';
  element.style.position = 'relative';
  element.style.width = `${targetW}px`;
  element.style.height = `${targetH}px`;
  element.style.overflow = 'hidden';
  element.style.boxSizing = 'border-box';
  element.style.color = resolvedColor;

  const pre = document.createElement('pre');
  const baseFontSize = 20;
  pre.style.all = 'unset';
  pre.style.display = 'block';
  pre.style.fontFamily = fontFamily;
  pre.style.fontSize = `${baseFontSize}px`;
  pre.style.lineHeight = `${baseFontSize}px`;
  pre.style.letterSpacing = '0px';
  pre.style.whiteSpace = 'pre';
  pre.style.color = resolvedColor;
  pre.style.position = 'absolute';
  pre.style.top = '0';
  pre.style.left = '0';
  pre.style.pointerEvents = 'none';
  pre.style.transformOrigin = 'top left';
  pre.textContent = asciiString;

  element.innerHTML = '';
  element.appendChild(pre);

  const naturalW = pre.scrollWidth;
  const naturalH = pre.scrollHeight;
  const scaleX = naturalW > 0 ? targetW / naturalW : 1;
  const scaleY = naturalH > 0 ? targetH / naturalH : 1;
  pre.style.transform = `scale(${scaleX}, ${scaleY})`;

  return element;
}

export function restoreElement(element) {
  if (!element._asciiBackup) {
    return element;
  }

  const saved = element._asciiBackup;
  element.innerHTML = saved.html;
  element.style.cssText = saved.cssText;

  if (saved.className !== null) {
    element.setAttribute('class', saved.className);
  } else {
    element.removeAttribute('class');
  }

  delete element._asciiBackup;
  return element;
}