# ThreeJS Vault 🎨✨

Welcome to the **ThreeJS Vault** (UI Component Library) — a curated collection of interactive 3D React components ready to be dropped into your projects. 

This repository serves as a catalog of visual experiments, UI components, and 3D scenes built using **React**, **Three.js**, and **React Three Fiber**.

![ThreeJS Vault Preview](.github/preview.png) *(Preview of the gallery app - actual components are fully interactive)*

## 🚀 Getting Started

If you want to run the gallery locally to preview the components:

1. **Clone the repository** (if you haven't already):
   ```bash
   git clone <your-repo-url>
   cd UI
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. **Open your browser**:
   Navigate to `http://localhost:5173` to view the interactive gallery. Use your mouse to interact with the 3D scenes, and use the arrow keys or the sidebar to switch between components.

## 📁 How to find the code

The repository is structured so you can easily lift individual components for your own use. 

All the magic happens inside the `src/components/` directory. Each component is completely self-contained in its own folder.

```text
src/
├── App.jsx                 # The main gallery UI (the "Vinyl Disk" player)
├── components/             # ⬅️ ALL 3D COMPONENTS LIVE HERE
│   ├── index.js            # Central registry that lazy-loads all components
│   ├── CrystalField/       # R3F: Translucent octahedrons
│   ├── GeometricOrbit/     # R3F: Dodecahedron with orbiting spheres
│   ├── HelixDNA/           # R3F: Procedural DNA strand
│   ├── NeonTerrain/        # R3F: Retro wireframe landscape
│   └── MorphingGLB/        # Raw Three.js: GLB morphing (No GLTFLoader needed)
```

### ✂️ How to use a component in your project

If you see a component you like:
1. Navigate to `src/components/<ComponentName>/`.
2. Copy the entire folder into your own project's `components` directory.
3. Import and render it like any standard React component.

> **Note:** Make sure your target project has the required dependencies installed (usually `three`, `@react-three/fiber`, and `@react-three/drei` depending on the component).

## 🗃️ Current Component Roster

| Name | Type | Description |
|---|---|---|
| **Geometric Orbit** | `R3F` | A mesmerizing dodecahedron core surrounded by distorted orbiting spheres with a particle field backdrop. |
| **Neon Terrain** | `R3F` | A retro-futuristic wireframe landscape with animated waves, a glowing sun sphere, and twinkling stars. |
| **Crystal Field** | `R3F` | Translucent octahedron crystals floating in space with chromatic light refraction and ambient particles. |
| **Helix DNA** | `R3F` | A procedurally animated double helix DNA strand with pulsing nodes, connectors, and floating atoms. |
| **Morphing GLB** | `Three.js`| Renders one or more `.glb` 3D models with smooth vertex morphing, ripple effects, and mouse-drag interaction. *Features a custom-built lightweight binary GLB parser!* |

## 🛠️ Tech Stack

- **React 18**
- **Vite** (Lightning fast dev server & bundler)
- **Three.js** (Underlying 3D engine)
- **React Three Fiber** (React wrapper for Three.js)
- **@react-three/drei** (Useful helpers for R3F)

---
*Feel free to explore, copy, and modify these components to create your own stunning 3D user interfaces!*
