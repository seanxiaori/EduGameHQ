import assert from 'node:assert/strict';
import { initAdSlots } from '../src/scripts/ad-slots.js';

const intersections = [];
const resizes = [];
const mutations = [];
class Observer {
  observe() {}
  disconnect() {}
}
globalThis.IntersectionObserver = class extends Observer {
  constructor(callback) { super(); intersections.push(callback); }
};
globalThis.ResizeObserver = class extends Observer {
  constructor(callback) { super(); resizes.push(callback); }
};
globalThis.MutationObserver = class extends Observer {
  constructor(callback) { super(); mutations.push(callback); }
};
globalThis.window = { IntersectionObserver, ResizeObserver, adsbygoogle: [] };

let width = 0;
let status = null;
const classes = new Set();
const ad = {
  dataset: {},
  classList: { add: (name) => classes.add(name) },
  getBoundingClientRect: () => ({ width }),
  getAttribute: () => status,
};
let loads = 0;
const loader = { content: {}, replaceWith() { loads++; } };
const ownerDocument = { querySelector: () => loader, importNode: (content) => content };
const container = { dataset: {}, ownerDocument, querySelector: () => ad };
const root = { querySelectorAll: () => [container] };
initAdSlots(root);
assert.equal(window.adsbygoogle.length, 0, 'Offscreen unit must not request');
assert.equal(classes.has('adsbygoogle'), false, 'Waiting units must not be selected by another unit’s push');
intersections[0]([{ isIntersecting: true }]);
assert.equal(window.adsbygoogle.length, 0, 'Zero-width unit must wait for layout');
assert.equal(loads, 0);
width = 320;
resizes[0]();
assert.equal(window.adsbygoogle.length, 1);
assert.equal(classes.has('adsbygoogle'), true);
assert.equal(container.dataset.adState, 'requested');
initAdSlots(root);
resizes[0]();
intersections[0]([{ isIntersecting: true }]);
assert.equal(window.adsbygoogle.length, 1, 'Repeated init/scroll/resize must not refresh ads');
assert.equal(loads, 1);
mutations[0]();
assert.equal(container.dataset.adState, 'requested', 'Unknown response must not be treated as no fill');
status = 'filled';
mutations[0]();
assert.equal(container.dataset.adState, 'filled', 'Late fill must remain visible');
status = 'unfilled';
mutations[0]();
assert.equal(container.dataset.adState, 'empty', 'Only explicit no fill collapses the slot');
console.log('Ad lifecycle checks passed: visibility, width, deduplication, late fill, no fill.');
