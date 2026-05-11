# MorphingGLB

A reusable Three.js component that loads one or more `.glb` 3D models and morphs between them
with a smooth ripple effect. Supports mouse/touch drag rotation and has **no dependency on
`three/examples/jsm`** – it ships its own lightweight binary GLB parser.

## Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `modelUrls` | `string[]` | `[]` | Array of paths to `.glb` files |
| `normalizeSize` | `number` | `2.5` | Bounding-box target size for all loaded meshes |
| `autoRotate` | `boolean` | `true` | Continuously rotate the mesh |
| `rotateSpeed` | `number` | `0.003` | Rotation speed (rad/frame) |
| `morphInterval` | `number` | `300` | Auto-morph every N frames (~5 s at 60 fps) |
| `morphDuration` | `number` | `120` | Duration of each morph in frames (~2 s) |
| `materialProps` | `object` | `{}` | Overrides for `THREE.MeshStandardMaterial` |
| `cameraZ` | `number` | `3` | Camera z position |
| `className` | `string` | `''` | Additional CSS class on the wrapper div |
| `style` | `object` | `{}` | Inline styles for the wrapper div |

## Basic usage

```jsx
import MorphingGLB from './components/MorphingGLB/MorphingGLB'

<MorphingGLB
  modelUrls={['assets/Robot.glb', 'assets/Dumbbell.glb']}
  style={{ width: '600px', height: '600px' }}
/>
```

## Programmatic morph

```jsx
import { useRef } from 'react'
import MorphingGLB from './components/MorphingGLB/MorphingGLB'

function Demo() {
  const glbRef = useRef()

  return (
    <>
      <MorphingGLB ref={glbRef} modelUrls={['a.glb','b.glb','c.glb']} />
      <button onClick={() => glbRef.current?.morphTo(2)}>Show model C</button>
    </>
  )
}
```

## GLB requirements

- Must be a valid binary `.glb` file (GLTF 2.0).
- The parser reads `POSITION` vertex attributes only (no textures / materials from the file).
- Models are automatically centered and scaled to `normalizeSize`.
- All models in a single instance are expanded to the same vertex count to enable morphing.
