import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Float, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

function OrbitingSphere({ radius, speed, size, color, distort }) {
  const ref = useRef()
  const offset = useMemo(() => Math.random() * Math.PI * 2, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime * speed + offset
    ref.current.position.x = Math.cos(t) * radius
    ref.current.position.z = Math.sin(t) * radius
    ref.current.position.y = Math.sin(t * 2) * (radius * 0.3)
    ref.current.rotation.x = t * 0.5
    ref.current.rotation.y = t * 0.3
  })

  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[size, 4]} />
      <MeshDistortMaterial
        color={color}
        roughness={0.1}
        metalness={0.8}
        distort={distort}
        speed={2}
      />
    </mesh>
  )
}

function CentralCore() {
  const ref = useRef()

  useFrame((state) => {
    ref.current.rotation.y = state.clock.elapsedTime * 0.2
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.2
  })

  return (
    <Float speed={1.5} rotationIntensity={0.5} floatIntensity={0.5}>
      <mesh ref={ref}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#8b5cf6"
          roughness={0.05}
          metalness={1}
          emissive="#8b5cf6"
          emissiveIntensity={0.3}
        />
      </mesh>
    </Float>
  )
}

function OrbitRing({ radius }) {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, 0.005, 16, 100]} />
      <meshBasicMaterial color="#8b5cf6" transparent opacity={0.15} />
    </mesh>
  )
}

function Particles() {
  const count = 200
  const ref = useRef()

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 4 + Math.random() * 3
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)
    }
    return pos
  }, [])

  useFrame((state) => {
    ref.current.rotation.y = state.clock.elapsedTime * 0.02
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={0.02} color="#8b5cf6" transparent opacity={0.6} sizeAttenuation />
    </points>
  )
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#8b5cf6" />
      <pointLight position={[-10, -5, -10]} intensity={0.5} color="#06b6d4" />
      <spotLight position={[0, 10, 0]} intensity={0.8} angle={0.6} penumbra={1} color="#f59e0b" />

      <CentralCore />

      <OrbitingSphere radius={2.2} speed={0.8} size={0.25} color="#06b6d4" distort={0.4} />
      <OrbitingSphere radius={2.8} speed={0.6} size={0.18} color="#f59e0b" distort={0.3} />
      <OrbitingSphere radius={3.4} speed={0.4} size={0.3} color="#f43f5e" distort={0.5} />
      <OrbitingSphere radius={1.6} speed={1.2} size={0.15} color="#10b981" distort={0.2} />

      <OrbitRing radius={2.2} />
      <OrbitRing radius={2.8} />
      <OrbitRing radius={3.4} />
      <OrbitRing radius={1.6} />

      <Particles />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.5}
        maxPolarAngle={Math.PI / 1.5}
        minPolarAngle={Math.PI / 3}
      />
    </>
  )
}

export default function GeometricOrbit() {
  return (
    <Canvas
      camera={{ position: [0, 2, 6], fov: 50 }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: true }}
    >
      <Scene />
    </Canvas>
  )
}

export const metadata = {
  name: 'Geometric Orbit',
  description: 'A mesmerizing dodecahedron core surrounded by distorted orbiting spheres with particle field backdrop.',
  color: '#8b5cf6',
  tags: ['geometry', 'orbit', 'particles'],
}
