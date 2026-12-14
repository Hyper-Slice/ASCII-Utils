/**
 * @file animation.js
 * @description Utility functions and classes for animating ASCII art.
 */

import * as convert from "./convert.js";

/**
 * Generates an array of animation frames.
 *
 * @param {Object} options
 * @param {number} [options.animationRate] - Increment between successive frames.
 * @param {number} [options.startValue] - Starting value for the animated parameter.
 * @param {number} [options.stopValue] - Final value for the animated parameter.
 * @param {string} [options.animationParameter] - Name of the option that changes each frame.
 * @param {Function} [options.animationCallback] - Function that returns a frame when called with the options.
 * @returns {Array} Frames array.
 */
export function captureAnimationFrames(options = {}) {
  const {
    animationRate,
    startValue,
    stopValue,
    animationParameter,
    animationCallback = convert.viewportPipelineHelper,
  } = options;

  const frames = [];
  for (let parameterValue = startValue; parameterValue <= stopValue; parameterValue += animationRate) {
    frames.push(
      animationCallback({ ...options, [animationParameter]: parameterValue })
    );
  }
  return frames;
}

/**
 * Animation helper class.
 *
 * @class
 */
export class Animation {
  /**
   * @param {Array} frames - Frame strings.
   * @param {number} fps - Frames per second.
   * @param {boolean} rewind - Whether to play frames backwards.
   * @param {boolean} reset - Reset to the first frame after finish.
   */
  constructor(frames, fps, rewind, reset) {
    this.frames = frames;
    this.interval = 1000 / fps;
    this.currentFrame = 0;
    this.rewind = rewind;
    this.rewinding = false;
    this.reset = reset;
    this.previousTimeStamp = null;
    this.requestId = null;
  }

  /**
   * Starts the animation.
   * @param {Function} sourceSetter - Callback to apply the frame.
   */
  start(sourceSetter) {
    this.stop(); // cancel any existing animation
    // Reset logic based on rewind & reset flags
    if ((this.rewind && this.reset) || (!this.reset && !this.rewind)) {
      this.reset = true;
      this.rewind = false;
    }

    const animate = (timeStamp) => {
      if (this.previousTimeStamp === null) {
        this.previousTimeStamp = timeStamp;
      }
      const elapsed = timeStamp - this.previousTimeStamp;

      if (elapsed >= this.interval) {
        this.previousTimeStamp = timeStamp - (elapsed % this.interval);
        const frame = this.frames[this.currentFrame];
        sourceSetter(frame);

        if (this.frames.length > 1) {
          if (this.reset) {
            this.currentFrame = (this.currentFrame + 1) % this.frames.length;
          }

          if (this.rewind) {
            if (this.currentFrame >= this.frames.length - 1) this.rewinding = true;
            else if (this.currentFrame <= 0) this.rewinding = false;

            this.rewinding ? this.currentFrame-- : this.currentFrame++;
          }
        }
      }
      this.requestId = requestAnimationFrame(animate);
    };

    this.requestId = requestAnimationFrame(animate);
  }

  /**
   * Stops the animation.
   */
  stop() {
    if (this.requestId) {
      cancelAnimationFrame(this.requestId);
      this.requestId = null;
      this.previousTimeStamp = null;
    }
  }
}

/**
 * Parses a JSON string into an animation object.
 *
 * @param {string} JsonAnimation - JSON string.
 * @returns {Object|undefined}
 */
export function loadJsonAnimation(JsonAnimation) {
  try {
    return JSON.parse(JsonAnimation);
  } catch (error) {
    console.error("Load failed:[json to animation]:" + error);
  }
}

/**
 * Serialises an animation object to JSON.
 *
 * @param {Object} animation - Animation object.
 * @returns {string|undefined}
 */
export function animationToJson(animation) {
  try {
    return JSON.stringify(animation, null, 2);
  } catch (error) {
    console.error("conversion failed:[animation to json]:" + error);
  }
}

/**
 * Downloads a JSON representation of an animation.
 *
 * @param {Object} JsonAnimation - Animation object.
 * @param {string} [filename="animation.json"] - Filename for download.
 */
export function saveJsonAnimationFile(JsonAnimation, filename = "animation.json") {
  const jsonString = animationToJson(JsonAnimation);
  const blob = new Blob([jsonString], { type: "application/json" });
  const link = document.createElement("a");

  link.href = URL.createObjectURL(blob);
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}
