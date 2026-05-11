import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Float, MeshTransmissionMaterial } from '@react-three/drei'
import * as THREE from 'three'

function Crystal({ position, rotation, scale, color, speed }) {
  const ref = useRef()
  const initialRotation = useMemo(() => rotation || [0, 0, 0], [rotation])

  useFrame((state) => {
    const t = state.clock.elapsedTime * (speed || 0.3)
    ref.current.rotation.x = initialRotation[0] + t
    ref.current.rotation.y = initialRotation[1] + t * 0.7
  })

  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.8}>
      <mesh ref={ref} position={position} scale={scale || 1}>
        <octahedronGeometry args={[1, 0]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.05}
          metalness={0.1}
          transmission={0.9}
          thickness={1.5}
          ior={2.3}
          chromaticAberration={0.06}
          transparent
          opacity={0.9}
          envMapIntensity={1}
        />
      </mesh>
    </Float>
  )
}

function EnergyBeam({ start, end, color }) {
  const ref = useRef()
  const curve = useMemo(() => {
    const mid = new THREE.Vector3(
      (start[0] + end[0]) / 2,
      (start[1] + end[1]) / 2 + 1,
      (start[2] + end[2]) / 2
    )
    return new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...start),
      mid,
      new THREE.Vector3(...end)
    )
  }, [start, end])

  const geometry = useMemo(() => {
    const points = curve.getPoints(50)
    return new THREE.BufferGeometry().setFromPoints(points)
  }, [curve])

  useFrame((state) => {
    if (ref.current) {
      ref.current.material.dashOffset = -state.clock.elapsedTime * 2
    }
  })

  return (
    <line ref={ref} geometry={geometry}>
      <lineDashedMaterial
        color={color}
        dashSize={0.2}
        gapSize={0.1}
        transparent
        opacity={0.6}
        linewidth={1}
      />
    </line>
  )
}

function GlowParticles({ color }) {
  const count = 100
  const ref = useRef()

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 2 + Math.random() * 3
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)
    }
    return pos
  }, [])

  useFrame((state) => {
    ref.current.rotation.y = state.clock.elapsedTime * 0.05
    ref.current.rotation.x = state.clock.elapsedTime * 0.03
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.03} color={color} transparent opacity={0.5} sizeAttenuation />
    </points>
  )
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[5, 5, 5]} intensity={1.5} color="#f43f5e" />
      <pointLight position={[-5, 3, -5]} intensity={1} color="#8b5cf6" />
      <pointLight position={[0, -3, 5]} intensity={0.8} color="#06b6d4" />
      <spotLight
        position={[0, 8, 0]}
        intensity={0.5}
        angle={0.5}
        penumbra={1}
        color="#ffffff"
      />

      <Crystal position={[0, 0, 0]} scale={1.2} color="#f43f5e" speed={0.25} />
      <Crystal position={[2.5, 1, -1]} scale={0.5} color="#8b5cf6" speed={0.4} rotation={[1, 0, 0]} />
      <Crystal position={[-2, -0.5, 1.5]} scale={0.6} color="#06b6d4" speed={0.35} rotation={[0, 1, 0.5]} />
      <Crystal position={[1.5, -1.5, 2]} scale={0.35} color="#f59e0b" speed={0.5} rotation={[0.5, 0.5, 0]} />
      <Crystal position={[-1.5, 2, -1.5]} scale={0.4} color="#10b981" speed={0.45} rotation={[0, 0, 1]} />

      <GlowParticles color="#f43f5e" />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.4}
        maxPolarAngle={Math.PI / 1.5}
        minPolarAngle={Math.PI / 3}
      />
    </>
  )
}

export default function CrystalField() {
  return (
    <Canvas
      camera={{ position: [0, 1.5, 6], fov: 50 }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: true }}
    >
      <Scene />
    </Canvas>
  )
}

export const metadata = {
  name: 'Crystal Field',
  description: 'Translucent octahedron crystals floating in space with chromatic light refraction and ambient particles.',
  color: '#f43f5e',
  tags: ['crystal', 'transparent', 'glass'],
}
