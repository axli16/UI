import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

function DNA({ helixCount = 2, radius = 1.2, height = 8, turns = 3, speed = 0.3 }) {
  const groupRef = useRef()
  const sphereCount = 60
  const sphereRefs = useRef([])
  const connectorRefs = useRef([])

  useFrame((state) => {
    const t = state.clock.elapsedTime * speed
    groupRef.current.rotation.y = t

    for (let h = 0; h < helixCount; h++) {
      const phaseOffset = (h * Math.PI * 2) / helixCount
      for (let i = 0; i < sphereCount; i++) {
        const idx = h * sphereCount + i
        const ref = sphereRefs.current[idx]
        if (!ref) continue

        const progress = i / sphereCount
        const angle = progress * Math.PI * 2 * turns + phaseOffset + t * 0.5
        const y = (progress - 0.5) * height

        ref.position.x = Math.cos(angle) * radius
        ref.position.z = Math.sin(angle) * radius
        ref.position.y = y

        const pulse = 0.8 + 0.2 * Math.sin(progress * 10 + t * 3)
        ref.scale.setScalar(pulse)
      }
    }

    for (let i = 0; i < sphereCount; i++) {
      const ref = connectorRefs.current[i]
      if (!ref) continue

      const progress = i / sphereCount
      const angle1 = progress * Math.PI * 2 * turns + t * 0.5
      const angle2 = angle1 + Math.PI
      const y = (progress - 0.5) * height

      const midX = (Math.cos(angle1) + Math.cos(angle2)) * radius * 0.5
      const midZ = (Math.sin(angle1) + Math.sin(angle2)) * radius * 0.5

      ref.position.set(midX, y, midZ)
      ref.lookAt(Math.cos(angle1) * radius, y, Math.sin(angle1) * radius)
      ref.scale.x = radius * 2
    }
  })

  const spheres = useMemo(() => {
    const arr = []
    for (let h = 0; h < helixCount; h++) {
      const color = h === 0 ? '#f59e0b' : '#f43f5e'
      for (let i = 0; i < sphereCount; i++) {
        const idx = h * sphereCount + i
        arr.push(
          <mesh
            key={`sphere-${idx}`}
            ref={(el) => (sphereRefs.current[idx] = el)}
          >
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.5}
              roughness={0.2}
              metalness={0.8}
            />
          </mesh>
        )
      }
    }
    return arr
  }, [helixCount, sphereCount])

  const connectors = useMemo(() => {
    const arr = []
    for (let i = 0; i < sphereCount; i += 3) {
      arr.push(
        <mesh
          key={`conn-${i}`}
          ref={(el) => (connectorRefs.current[i] = el)}
        >
          <boxGeometry args={[1, 0.02, 0.02]} />
          <meshStandardMaterial
            color="#ffffff"
            transparent
            opacity={0.15}
            emissive="#ffffff"
            emissiveIntensity={0.1}
          />
        </mesh>
      )
    }
    return arr
  }, [sphereCount])

  return (
    <group ref={groupRef}>
      {spheres}
      {connectors}
    </group>
  )
}

function FloatingAtoms() {
  const count = 80
  const ref = useRef()

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10
    }
    return pos
  }, [])

  useFrame((state) => {
    ref.current.rotation.y = state.clock.elapsedTime * 0.03
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.03} color="#f59e0b" transparent opacity={0.4} sizeAttenuation />
    </points>
  )
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.2} />
      <pointLight position={[5, 5, 5]} intensity={1} color="#f59e0b" />
      <pointLight position={[-5, -5, -5]} intensity={0.8} color="#f43f5e" />
      <spotLight position={[0, 10, 0]} intensity={0.5} angle={0.6} penumbra={1} />

      <DNA />
      <FloatingAtoms />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.3}
        maxPolarAngle={Math.PI / 1.3}
        minPolarAngle={Math.PI / 4}
      />
    </>
  )
}

export default function HelixDNA() {
  return (
    <Canvas
      camera={{ position: [0, 0, 7], fov: 50 }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: true }}
    >
      <Scene />
    </Canvas>
  )
}

export const metadata = {
  name: 'Helix DNA',
  description: 'A procedurally animated double helix DNA strand with pulsing nodes, connectors, and floating atoms.',
  color: '#f59e0b',
  tags: ['biology', 'helix', 'procedural'],
}
