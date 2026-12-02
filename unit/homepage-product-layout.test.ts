import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const componentPath = new URL(
  "../features/home/components/latest-products-section.tsx",
  import.meta.url,
);

test("homepage product layout keeps mobile sizing while widening desktop", async () => {
  const source = await readFile(componentPath, "utf8");

  // Phones and tablets keep the original rail and card widths.
  assert.match(source, /w-\[164px\] sm:w-\[190px\] md:w-\[205px\]/);
  // The desktop section still spans the page between the gutters.
  assert.match(source, /lg:w-\[calc\(100vw-5rem\)\]/);
  // Desktop cards keep one fixed size and the hover lift.
  assert.match(source, /w-\[200px\] xl:w-\[212px\] 2xl:w-\[224px\]/);
  assert.match(source, /lg:hover:-translate-y-1/);
});

test("desktop products drift in two rows without empty grid cells", async () => {
  const source = await readFile(componentPath, "utf8");

  // Two independent rows instead of a two-row grid (which left holes at the end).
  assert.match(source, /data-testid="homepage-product-rows"/);
  assert.doesNotMatch(source, /lg:grid-rows-/);
  // The drift respects reduced motion and pauses on hover and focus.
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /"pointerenter"/);
  assert.match(source, /"focusin"/);
  // Loop copies are hidden from assistive tech and the tab order.
  assert.match(source, /aria-hidden="true" inert/);
});

test("desktop rows glide smoothly and can be dragged either way", async () => {
  const source = await readFile(componentPath, "utf8");

  // Sub-pixel GPU transform instead of whole-pixel scrolling.
  assert.match(source, /translate3d\(/);
  // Drag / swipe with a threshold, keeping vertical page scrolling.
  assert.match(source, /"pointerdown"/);
  assert.match(source, /\[touch-action:pan-y\]/);
  assert.match(source, /DRAG_THRESHOLD/);
  // A click that ends a drag is swallowed so it never opens a product.
  assert.match(source, /addEventListener\("click", onClickCapture, true\)/);
  // Trackpad horizontal swipes are handled; the listener must not be passive.
  assert.match(source, /"wheel", onWheel, \{ passive: false \}/);
});
