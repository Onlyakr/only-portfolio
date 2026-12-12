// Where the bust mesh comes from. Swap this one constant to load a model.
export type BustSource = { kind: "procedural" } | { kind: "glb"; url: string };

export const BUST_SOURCE: BustSource = { kind: "procedural" };
