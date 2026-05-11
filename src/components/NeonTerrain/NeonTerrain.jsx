import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

function Terrain() {
  const meshRef = useRef()
  const geo = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(20, 20, 128, 128)
    return geometry
  }, [])

  useFrame((state) => {
    const time = state.clock.elapsedTime
    const pos = meshRef.current.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const waveX = 0.5 * Math.sin(x * 0.5 + time * 0.5)
      const waveY = 0.3 * Math.sin(y * 0.7 + time * 0.3)
      const ripple = 0.3 * Math.sin(Math.sqrt(x * x + y * y) * 0.8 - time * 0.8)
      pos.setZ(i, waveX + waveY + ripple)
    }
    pos.needsUpdate = true
    meshRef.current.geometry.computeVertexNormals()
  })

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2.5, 0, 0]} position={[0, -1, 0]} geometry={geo}>
      <meshStandardMaterial
        color="#06b6d4"
        wireframe
        transparent
        opacity={0.6}
        emissive="#06b6d4"
        emissiveIntensity={0.1}
      />
    </mesh>
  )
}

function SunSphere() {
  const ref = useRef()
  const glowRef = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    ref.current.position.y = 2 + Math.sin(t * 0.5) * 0.3
    if (glowRef.current) {
      glowRef.current.scale.setScalar(1 + Math.sin(t * 2) * 0.05)
    }
  })

  return (
    <group ref={ref} position={[0, 2, -4]}>
      <mesh>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>
      <mesh ref={glowRef} scale={1.3}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.15} />
      </mesh>
      <pointLight color="#f59e0b" intensity={2} distance={15} />
    </group>
  )
}

function GridLines() {
  const count = 30
  const spacing = 0.7

  const lines = useMemo(() => {
    const arr = []
    for (let i = -count / 2; i <= count / 2; i++) {
      arr.push(
        <group key={`grid-${i}`}>
          <mesh position={[i * spacing, -1.01, 0]} rotation={[-Math.PI / 2.5, 0, 0]}>
            <planeGeometry args={[0.01, 20]} />
            <meshBasicMaterial color="#06b6d4" transparent opacity={0.08} />
          </mesh>
          <mesh position={[0, -1.01, i * spacing]} rotation={[-Math.PI / 2.5, 0, Math.PI / 2]}>
            <planeGeometry args={[0.01, 20]} />
            <meshBasicMaterial color="#06b6d4" transparent opacity={0.08} />
          </mesh>
        </group>
      )
    }
    return arr
  }, [])

  return <>{lines}</>
}

function Stars() {
  const count = 300
  const ref = useRef()

  const [positions, sizes] = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const sz = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 40
      pos[i * 3 + 1] = Math.random() * 15 + 2
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40 - 5
      sz[i] = Math.random() * 0.04
    }
    return [pos, sz]
  }, [])

  useFrame((state) => {
    ref.current.rotation.y = state.clock.elapsedTime * 0.005
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.04}
        color="#ffffff"
        transparent
        opacity={0.7}
        sizeAttenuation
      />
    </points>
  )
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.15} />
      <directionalLight position={[5, 8, 5]} intensity={0.3} color="#06b6d4" />
      <fog attach="fog" args={['#0a0a0f', 5, 25]} />

      <Terrain />
      <SunSphere />
      <Stars />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.3}
        maxPolarAngle={Math.PI / 2.2}
        minPolarAngle={Math.PI / 4}
      />
    </>
  )
}

export default function NeonTerrain() {
  return (
    <Canvas
      camera={{ position: [0, 3, 8], fov: 55 }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: true }}
    >
      <Scene />
    </Canvas>
  )
}

export const metadata = {
  name: 'Neon Terrain',
  description: 'A retro-futuristic wireframe landscape with animated waves, a glowing sun sphere, and twinkling stars.',
  color: '#06b6d4',
  tags: ['terrain', 'retro', 'wireframe'],
}
