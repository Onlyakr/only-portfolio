// Shared by the loader markup and the engine, so this file must not import three.
export const DOT_COUNT = 66_000;

// The loader ring, in CSS pixels. The engine starts every dot on a world-space
// ring of the same radius, so the dots leave exactly where the SVG ring sits.
export const RING = { dots: 96, radius: 92 } as const;
