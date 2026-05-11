# UI Component Library – Project Status

## Overview
A self-contained React component library showcasing interactive Three.js and React Three Fiber scenes.
Each component lives in `src/components/<Name>/<Name>.jsx` and is registered in `src/components/index.js`.

## Components (as of 2026-05-11)

| ID | Name | Tags | Engine |
|---|---|---|---|
| `geometric-orbit` | Geometric Orbit | geometry, orbit, particles | R3F |
| `neon-terrain` | Neon Terrain | terrain, retro, wireframe | R3F |
| `crystal-field` | Crystal Field | crystal, transparent, glass | R3F |
| `helix-dna` | Helix DNA | biology, helix, procedural | R3F |
| `morphing-glb` | Morphing GLB | 3d, glb, morph, three.js | Raw Three.js |

## Architecture

- **Framework**: Vite + React
- **3D**: mix of `@react-three/fiber` (R3F) + raw `three`
- **Index**: `src/components/index.js` – lazy-loaded registry consumed by the main App

## Status
✅ Active development – components added on demand.

## Lessons Learned
- The `MorphingGLB` component uses a custom binary GLB parser (no `GLTFLoader` needed).
- All models in a morph set must share the same vertex count → `expandToMaxVertices` pads with the doubling technique.
- Progress tracking for multi-model loads: wrap each `Promise` with a `modelsLoaded++` counter.
