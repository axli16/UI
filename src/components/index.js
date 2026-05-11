import { lazy } from 'react'

const componentModules = [
  {
    id: 'geometric-orbit',
    name: 'Geometric Orbit',
    description: 'A mesmerizing dodecahedron core surrounded by distorted orbiting spheres with particle field backdrop.',
    color: '#8b5cf6',
    tags: ['geometry', 'orbit', 'particles'],
    component: lazy(() => import('./GeometricOrbit/GeometricOrbit')),
  },
  {
    id: 'neon-terrain',
    name: 'Neon Terrain',
    description: 'A retro-futuristic wireframe landscape with animated waves, a glowing sun sphere, and twinkling stars.',
    color: '#06b6d4',
    tags: ['terrain', 'retro', 'wireframe'],
    component: lazy(() => import('./NeonTerrain/NeonTerrain')),
  },
  {
    id: 'crystal-field',
    name: 'Crystal Field',
    description: 'Translucent octahedron crystals floating in space with chromatic light refraction and ambient particles.',
    color: '#f43f5e',
    tags: ['crystal', 'transparent', 'glass'],
    component: lazy(() => import('./CrystalField/CrystalField')),
  },
  {
    id: 'helix-dna',
    name: 'Helix DNA',
    description: 'A procedurally animated double helix DNA strand with pulsing nodes, connectors, and floating atoms.',
    color: '#f59e0b',
    tags: ['biology', 'helix', 'procedural'],
    component: lazy(() => import('./HelixDNA/HelixDNA')),
  },
  {
    id: 'morphing-glb',
    name: 'Morphing GLB',
    description: 'Renders one or more .glb 3D models with smooth vertex morphing, ripple effects, and mouse-drag interaction. No extra loaders needed — uses a built-in binary GLB parser.',
    color: '#a78bfa',
    tags: ['3d', 'glb', 'morph', 'three.js'],
    component: lazy(() => import('./MorphingGLB/MorphingGLB')),
  },
]

export default componentModules
