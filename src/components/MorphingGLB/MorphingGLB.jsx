import { useRef, useEffect, useState, useCallback } from 'react'
import * as THREE from 'three'

// Bundled demo models – imported via Vite's ?url suffix so fetch() gets a
// correct hashed public URL regardless of where the app is deployed.
import jetUrl        from './assets/Jet.glb?url'
import motorcycleUrl from './assets/Motorcycle.glb?url'
import pagodaUrl     from './assets/Pagoda.glb?url'

const DEFAULT_MODEL_URLS = [jetUrl, motorcycleUrl, pagodaUrl]

// ─────────────────────────────────────────────
// Pure utility: parse a .glb binary blob into mesh data
// ─────────────────────────────────────────────
async function loadGLB(url) {
  const response = await fetch(url)
  const arrayBuffer = await response.arrayBuffer()
  const dataView = new DataView(arrayBuffer)

  const magic = dataView.getUint32(0, true)
  if (magic !== 0x46546C67) throw new Error('Not a valid GLB file')

  const jsonChunkLength = dataView.getUint32(12, true)
  const jsonChunkType  = dataView.getUint32(16, true)
  if (jsonChunkType !== 0x4E4F534A) throw new Error('Invalid GLB format')

  const jsonData = new Uint8Array(arrayBuffer, 20, jsonChunkLength)
  const gltf = JSON.parse(new TextDecoder().decode(jsonData))

  const binaryChunkLength = dataView.getUint32(20 + jsonChunkLength, true)
  const binaryData = new Uint8Array(arrayBuffer, 28 + jsonChunkLength, binaryChunkLength)

  const meshes = []
  if (gltf.meshes?.length > 0) {
    for (const mesh of gltf.meshes) {
      for (const primitive of mesh.primitives) {
        const posAccessor  = gltf.accessors[primitive.attributes.POSITION]
        const posBufferView = gltf.bufferViews[posAccessor.bufferView]
        const count      = posAccessor.count
        const byteOffset = (posBufferView.byteOffset || 0) + (posAccessor.byteOffset || 0)
        const posData = new Float32Array(binaryData.buffer, binaryData.byteOffset + byteOffset, count * 3)

        let indices = null
        if (primitive.indices !== undefined) {
          const indAccessor   = gltf.accessors[primitive.indices]
          const indBufferView = gltf.bufferViews[indAccessor.bufferView]
          const indByteOffset = (indBufferView.byteOffset || 0) + (indAccessor.byteOffset || 0)
          indices = indAccessor.componentType === 5123
            ? new Uint16Array(binaryData.buffer, binaryData.byteOffset + indByteOffset, indAccessor.count)
            : new Uint32Array(binaryData.buffer, binaryData.byteOffset + indByteOffset, indAccessor.count)
        }
        meshes.push({ positions: posData, indices })
      }
    }
  }
  return meshes
}

// Normalize & center geometry to a target size
function normalizeGeometry(positions, size) {
  let minX = Infinity, maxX = -Infinity
  let minY = Infinity, maxY = -Infinity
  let minZ = Infinity, maxZ = -Infinity

  for (let i = 0; i < positions.length; i += 3) {
    if (positions[i]     < minX) minX = positions[i]
    if (positions[i]     > maxX) maxX = positions[i]
    if (positions[i + 1] < minY) minY = positions[i + 1]
    if (positions[i + 1] > maxY) maxY = positions[i + 1]
    if (positions[i + 2] < minZ) minZ = positions[i + 2]
    if (positions[i + 2] > maxZ) maxZ = positions[i + 2]
  }

  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const centerZ = (minZ + maxZ) / 2
  let scale = maxX - minX
  if (maxY - minY > scale) scale = maxY - minY
  if (maxZ - minZ > scale) scale = maxZ - minZ

  const normalized = new Float32Array(positions.length)
  const invScale = size / scale
  for (let i = 0; i < positions.length; i += 3) {
    normalized[i]     = (positions[i]     - centerX) * invScale
    normalized[i + 1] = (positions[i + 1] - centerY) * invScale
    normalized[i + 2] = (positions[i + 2] - centerZ) * invScale
  }
  return normalized
}

// Pad all models to share the same vertex count (doubling technique)
function expandToMaxVertices(models) {
  const maxVertices = Math.max(...models.map(m => m.positions.length / 3))

  return models.map(model => {
    const currentCount = model.positions.length / 3
    if (currentCount === maxVertices) return { ...model, vertexCount: currentCount }

    const expandedPositions = new Float32Array(maxVertices * 3)
    const exactLength = currentCount * 3
    const totalLength = maxVertices * 3

    if (exactLength > 0) {
      expandedPositions.set(model.positions.subarray(0, exactLength), 0)
      let copiedCount = exactLength
      while (copiedCount < totalLength) {
        const copySize = Math.min(copiedCount, totalLength - copiedCount)
        expandedPositions.set(expandedPositions.subarray(0, copySize), copiedCount)
        copiedCount += copySize
      }
    }
    return { positions: expandedPositions, vertexCount: currentCount }
  })
}

// Load & flatten a GLB url into a single normalised Float32Array
async function loadAndProcessModel(url, size) {
  const meshes = await loadGLB(url)

  let totalLength = 0
  for (const m of meshes) totalLength += m.indices ? m.indices.length * 3 : m.positions.length

  const positions = new Float32Array(totalLength)
  let offset = 0
  for (const m of meshes) {
    if (m.indices) {
      for (let i = 0; i < m.indices.length; i++) {
        const idx = m.indices[i] * 3
        positions[offset++] = m.positions[idx]
        positions[offset++] = m.positions[idx + 1]
        positions[offset++] = m.positions[idx + 2]
      }
    } else {
      positions.set(m.positions, offset)
      offset += m.positions.length
    }
  }
  return { positions: normalizeGeometry(positions, size) }
}

// ─────────────────────────────────────────────────────────────────────────────
// MorphingGLB
//
// Props
// ─────
//  modelUrls   {string[]}  – Array of .glb paths to cycle through (min 1).
//                           e.g. ['assets/Temple.glb', 'assets/Torii.glb']
//
//  normalizeSize {number}  – Target bounding-box size for all models (default 2.5).
//
//  autoRotate  {boolean}   – Continuously rotate the mesh (default true).
//  rotateSpeed {number}    – Rotation speed in radians/frame (default 0.003).
//  morphInterval {number}  – Auto-morph every N frames (default 300 ≈ 5 s @ 60fps).
//  morphDuration {number}  – Duration of each morph in frames (default 120 ≈ 2 s).
//
//  materialProps {object}  – THREE.MeshStandardMaterial overrides.
//                            Defaults: { color: 0xC0C0C0, metalness: 0.7, roughness: 0.3 }
//
//  cameraZ     {number}    – Camera z position (default 3).
//  className   {string}    – Extra CSS class applied to the wrapper div.
//  style       {object}    – Inline styles for the wrapper div.
//
// Usage example
// ─────────────
//  // Uses bundled Jet / Motorcycle / Pagoda models by default:
//  <MorphingGLB style={{ width: '100%', height: '100%' }} />
//
//  // Or supply your own GLB URLs:
//  <MorphingGLB
//    modelUrls={['/assets/Robot.glb', '/assets/Planet.glb']}
//    normalizeSize={2.5}
//    autoRotate
//    rotateSpeed={0.004}
//    materialProps={{ color: 0x88ccff, metalness: 0.8, roughness: 0.2 }}
//    style={{ width: '100%', height: '100%' }}
//  />
// ─────────────────────────────────────────────────────────────────────────────
export default function MorphingGLB({
  modelUrls = DEFAULT_MODEL_URLS,
  normalizeSize = 2.5,
  autoRotate = true,
  rotateSpeed = 0.003,
  morphInterval = 300,
  morphDuration = 120,
  materialProps = {},
  cameraZ = 3,
  className = '',
  style = {},
}) {
  const canvasRef       = useRef(null)
  const rendererRef     = useRef(null)
  const cameraRef       = useRef(null)
  const meshRef         = useRef(null)
  const animationIdRef  = useRef(null)

  const [status, setStatus] = useState('loading')   // 'loading' | 'ready' | 'error'
  const [progress, setProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')

  // Trigger a specific model by index from outside the component
  const morphToRef = useRef(null)
  const morphTo = useCallback((index) => {
    if (morphToRef.current) morphToRef.current(index)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || modelUrls.length === 0) return

    let animId
    let scene, camera, renderer, mesh

    const init = async () => {
      try {
        // ── Scene ──────────────────────────────────────────────────────────
        scene = new THREE.Scene()

        camera = new THREE.PerspectiveCamera(75, canvas.clientWidth / canvas.clientHeight, 0.1, 1000)
        camera.position.z = cameraZ

        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
        renderer.setSize(canvas.clientWidth, canvas.clientHeight)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.setClearColor(0x000000, 0)
        rendererRef.current = renderer
        cameraRef.current   = camera

        // ── Lighting ───────────────────────────────────────────────────────
        scene.add(new THREE.AmbientLight(0xffffff, 0.6))
        const dl1 = new THREE.DirectionalLight(0xffffff, 0.8)
        dl1.position.set(5, 5, 5)
        scene.add(dl1)
        const dl2 = new THREE.DirectionalLight(0xcccccc, 0.4)
        dl2.position.set(-5, -5, -5)
        scene.add(dl2)

        // ── Load models ────────────────────────────────────────────────────
        let loaded = 0
        const rawModels = await Promise.all(
          modelUrls.map(url =>
            loadAndProcessModel(url, normalizeSize).then(result => {
              loaded++
              setProgress(Math.round((loaded / modelUrls.length) * 100))
              return result
            }).catch(() => null)
          )
        )

        const validModels = rawModels.filter(Boolean)
        if (validModels.length === 0) throw new Error('No models loaded successfully.')

        const expandedModels = expandToMaxVertices(validModels)

        // ── Mesh ───────────────────────────────────────────────────────────
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position',       new THREE.BufferAttribute(expandedModels[0].positions.slice(), 3))
        geometry.setAttribute('targetPosition', new THREE.BufferAttribute(expandedModels[0].positions.slice(), 3))
        geometry.setAttribute('originalPosition', new THREE.BufferAttribute(expandedModels[0].positions.slice(), 3))
        geometry.computeVertexNormals()

        const material = new THREE.MeshStandardMaterial({
          color: 0xC0C0C0,
          metalness: 0.7,
          roughness: 0.3,
          flatShading: false,
          side: THREE.DoubleSide,
          ...materialProps,
        })

        mesh = new THREE.Mesh(geometry, material)
        mesh.rotateX(0.2)
        scene.add(mesh)
        meshRef.current = mesh

        // ── Animation state ─────────────────────────────────────────────────
        let localCurrentShape = 0
        let morphProgress  = 0
        let isMorphing     = false
        let ripplePhase    = 0
        let frameCount     = 0

        // Allow parent to trigger morph to specific index
        morphToRef.current = (index) => {
          const target = expandedModels[index % expandedModels.length]
          if (!target) return
          const pos = geometry.attributes.position.array
          geometry.attributes.originalPosition.array.set(pos)
          geometry.attributes.targetPosition.array.set(target.positions)
          morphProgress = 0
          isMorphing = true
          localCurrentShape = index % expandedModels.length
        }

        // ── Mouse drag ─────────────────────────────────────────────────────
        let isDragging = false
        let prevMouseX = 0, prevMouseY = 0
        let velX = 0, velY = 0
        const damping = 0.95

        const onMouseDown = (e) => { isDragging = true; prevMouseX = e.clientX; prevMouseY = e.clientY; velX = velY = 0 }
        const onMouseMove = (e) => {
          if (!isDragging) return
          velY = (e.clientX - prevMouseX) * 0.005
          velX = (e.clientY - prevMouseY) * 0.005
          mesh.rotation.y += velY
          mesh.rotation.x += velX
          prevMouseX = e.clientX; prevMouseY = e.clientY
        }
        const onMouseUp = () => { isDragging = false }
        const onTouchStart = (e) => {
          if (e.touches.length !== 1) return
          isDragging = true; prevMouseX = e.touches[0].clientX; prevMouseY = e.touches[0].clientY; velX = velY = 0
        }
        const onTouchMove = (e) => {
          if (!isDragging || e.touches.length !== 1) return
          e.preventDefault()
          velY = (e.touches[0].clientX - prevMouseX) * 0.005
          velX = (e.touches[0].clientY - prevMouseY) * 0.005
          mesh.rotation.y += velY
          mesh.rotation.x += velX
          prevMouseX = e.touches[0].clientX; prevMouseY = e.touches[0].clientY
        }
        const onTouchEnd = () => { isDragging = false }

        canvas.addEventListener('mousedown',  onMouseDown)
        canvas.addEventListener('mousemove',  onMouseMove)
        canvas.addEventListener('mouseup',    onMouseUp)
        canvas.addEventListener('mouseleave', onMouseUp)
        canvas.addEventListener('touchstart', onTouchStart, { passive: false })
        canvas.addEventListener('touchmove',  onTouchMove,  { passive: false })
        canvas.addEventListener('touchend',   onTouchEnd)

        // ── Render loop ────────────────────────────────────────────────────
        const animate = () => {
          animId = requestAnimationFrame(animate)
          animationIdRef.current = animId

          const geo        = mesh.geometry
          const positions  = geo.attributes.position.array
          const targetPos  = geo.attributes.targetPosition.array
          const originalPos = geo.attributes.originalPosition.array

          // Constant + inertia rotation
          if (autoRotate) mesh.rotation.y += rotateSpeed
          if (!isDragging) {
            mesh.rotation.y += velY
            mesh.rotation.x += velX
            velX *= damping; velY *= damping
          }

          frameCount++

          // Auto-cycle morphing
          if (!isMorphing && expandedModels.length > 1 && frameCount % morphInterval === 0) {
            const nextShape = (localCurrentShape + 1) % expandedModels.length
            geo.attributes.originalPosition.array.set(positions)
            geo.attributes.targetPosition.array.set(expandedModels[nextShape].positions)
            morphProgress = 0
            isMorphing = true
            localCurrentShape = nextShape
          }

          // Morph + ripple
          let morphEased = 0
          if (isMorphing) {
            morphProgress += 1 / morphDuration
            const t = -2 * morphProgress + 2
            morphEased = morphProgress < 0.5
              ? 2 * morphProgress * morphProgress
              : 1 - (t * t) / 2
            if (morphProgress >= 1) { morphProgress = 1; isMorphing = false }
          }

          ripplePhase += 0.05
          const doRipple = isMorphing
          const ripplePhaseOffset = ripplePhase * 3
          const rippleAmplitude   = 0.05 * (1 - morphProgress)

          let dirty = isMorphing || doRipple

          if (dirty) {
            for (let i = 0; i < positions.length; i += 3) {
              let x, y, z
              if (isMorphing || morphEased > 0) {
                x = originalPos[i]     + (targetPos[i]     - originalPos[i])     * morphEased
                y = originalPos[i + 1] + (targetPos[i + 1] - originalPos[i + 1]) * morphEased
                z = originalPos[i + 2] + (targetPos[i + 2] - originalPos[i + 2]) * morphEased
              } else {
                x = targetPos[i]; y = targetPos[i + 1]; z = targetPos[i + 2]
              }

              if (doRipple) {
                const dist = Math.sqrt(x * x + y * y + z * z)
                const ripple = Math.sin(dist * 5 - ripplePhaseOffset) * rippleAmplitude
                x += x * ripple; y += y * ripple; z += z * ripple
              }

              positions[i] = x; positions[i + 1] = y; positions[i + 2] = z
            }

            geo.attributes.position.needsUpdate = true
            geo.computeVertexNormals()
          }

          renderer.render(scene, camera)
        }

        animate()
        setStatus('ready')

        // Cleanup inner listeners
        return () => {
          canvas.removeEventListener('mousedown',  onMouseDown)
          canvas.removeEventListener('mousemove',  onMouseMove)
          canvas.removeEventListener('mouseup',    onMouseUp)
          canvas.removeEventListener('mouseleave', onMouseUp)
          canvas.removeEventListener('touchstart', onTouchStart)
          canvas.removeEventListener('touchmove',  onTouchMove)
          canvas.removeEventListener('touchend',   onTouchEnd)
        }
      } catch (err) {
        console.error('[MorphingGLB]', err)
        setErrorMsg(err.message)
        setStatus('error')
      }
    }

    const cleanupPromise = init()

    // Resize handler
    const onResize = () => {
      if (!cameraRef.current || !rendererRef.current || !canvas) return
      const w = canvas.clientWidth, h = canvas.clientHeight
      cameraRef.current.aspect = w / h
      cameraRef.current.updateProjectionMatrix()
      rendererRef.current.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      if (animId) cancelAnimationFrame(animId)
      if (mesh?.geometry) mesh.geometry.dispose()
      if (mesh?.material) mesh.material.dispose()
      if (renderer) renderer.dispose()
      cleanupPromise?.then(fn => fn?.())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelUrls.join(','), normalizeSize, cameraZ, autoRotate, rotateSpeed, morphInterval, morphDuration])

  return (
    <div
      className={`morphing-glb-wrapper ${className}`}
      style={{ position: 'relative', width: '100%', height: '100%', ...style }}
    >
      {/* Loading overlay */}
      {status === 'loading' && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.6)', color: '#fff', gap: '12px', zIndex: 10,
          fontFamily: 'system-ui, sans-serif',
        }}>
          <div style={{
            width: '180px', height: '4px', background: 'rgba(255,255,255,0.15)',
            borderRadius: '2px', overflow: 'hidden',
          }}>
            <div style={{
              height: '100%', width: `${progress}%`,
              background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
              transition: 'width 0.2s ease',
            }} />
          </div>
          <span style={{ fontSize: '12px', opacity: 0.7 }}>Loading model… {progress}%</span>
        </div>
      )}

      {/* Error overlay */}
      {status === 'error' && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.7)', color: '#f87171', gap: '8px', zIndex: 10, padding: '16px',
          fontFamily: 'system-ui, sans-serif', textAlign: 'center',
        }}>
          <span style={{ fontSize: '24px' }}>⚠</span>
          <p style={{ margin: 0, fontWeight: 600 }}>Failed to load model</p>
          <p style={{ margin: 0, fontSize: '12px', opacity: 0.7 }}>{errorMsg}</p>
        </div>
      )}

      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
        aria-hidden="true"
      />
    </div>
  )
}

// Expose morphTo as a static utility so consumers that use a ref can trigger morphs:
//   const ref = useRef(); ref.current.morphTo(2)
MorphingGLB.displayName = 'MorphingGLB'

export const metadata = {
  name: 'Morphing GLB',
  description: 'Renders one or more .glb 3D models with smooth vertex morphing, ripple effects, and mouse-drag interaction. No extra loaders needed — uses a built-in binary GLB parser.',
  color: '#a78bfa',
  tags: ['3d', 'glb', 'morph', 'three.js'],
}
