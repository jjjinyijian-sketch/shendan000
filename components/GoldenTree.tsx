
import React, { useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE_LIB from 'three';
import { TreeState } from '../types';

const THREE = THREE_LIB;

const TREE_PARTICLE_COUNT = 2500;
const BASE_PARTICLE_COUNT = 1500;
const RIBBON_PARTICLE_COUNT = 3600; 
const RIBBON_LOOPS = 6;
const TREE_HEIGHT = 5.5; 

const EXPLODE_BOUNDS = {
  x: 24, 
  y: 18, 
  z: 12  
};

// Heart Shape formula helper - centered at Y=0
const getHeartPos = (t: number) => {
  // t is normalized 0 to 1
  const angle = t * Math.PI * 2;
  const x = 16 * Math.pow(Math.sin(angle), 3);
  const y = 13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle);
  // Mass center adjustment: The heart formula center is around Y=-5 (before scaling)
  // We offset it by +5 to center it better.
  const scale = 0.22;
  const centerYOffset = 5; 
  return { x: x * scale, y: (y + centerYOffset) * scale };
};

interface GoldenTreeProps {
  state: TreeState;
  rotationOffset: number;
  photos: string[];
}

const HangingPhoto: React.FC<{ url: string; index: number; total: number; treeState: TreeState; rotationOffset: number }> = ({ url, index, total, treeState, rotationOffset }) => {
  const meshRef = useRef<THREE_LIB.Group>(null);
  const texture = useLoader(THREE.TextureLoader, url);
  
  const params = useMemo(() => {
    // 1. Tree position parameters
    const t = (index + 0.5) / total; 
    const treeAngle = t * Math.PI * 2 * RIBBON_LOOPS + (index * Math.PI * 2) / 3; 
    const treeHeight = t * TREE_HEIGHT - TREE_HEIGHT / 2;
    const treeRadius = (1 - t) * 3.2 + 0.3; 
    const speed = 0.3 + Math.random() * 0.2;

    // 2. Ring position parameters (Explode state)
    const ringPhaseOffset = (index / total) * Math.PI * 2;
    const ringRadius = 8.5;

    // 3. Heart position parameters: Gathered in the center of the heart
    // Instead of outline, we place them in a central grid or cluster
    const cols = Math.ceil(Math.sqrt(total));
    const row = Math.floor(index / cols);
    const col = index % cols;
    const gridSpacing = 1.1;
    
    // Centering the grid
    const hCenterOffsetX = (cols - 1) * gridSpacing * 0.5;
    const hCenterOffsetY = (Math.ceil(total / cols) - 1) * gridSpacing * 0.5;

    const heartX = (col * gridSpacing) - hCenterOffsetX;
    const heartY = (row * gridSpacing) - hCenterOffsetY;
    const heartZ = (Math.random() - 0.5) * 0.5; // Slight depth variation

    return { treeAngle, treeHeight, treeRadius, speed, ringPhaseOffset, ringRadius, heartX, heartY, heartZ };
  }, [index, total]);

  useFrame((stateContext) => {
    if (!meshRef.current) return;
    const time = stateContext.clock.getElapsedTime();
    
    if (treeState === TreeState.TREE) {
      const currentAngle = params.treeAngle + time * 0.05 * params.speed + rotationOffset * 0.5;
      const targetX = Math.cos(currentAngle) * params.treeRadius;
      const targetY = params.treeHeight + Math.sin(time * 0.8 + index) * 0.05; 
      const targetZ = Math.sin(currentAngle) * params.treeRadius;

      meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, targetX, 0.1);
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, targetY, 0.1);
      meshRef.current.position.z = THREE.MathUtils.lerp(meshRef.current.position.z, targetZ, 0.1);
      meshRef.current.lookAt(stateContext.camera.position);
      meshRef.current.scale.setScalar(THREE.MathUtils.lerp(meshRef.current.scale.x, 0.7, 0.05));
    } else if (treeState === TreeState.HEART) {
      // Photos gather in the center of the heart
      meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, params.heartX, 0.08);
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, params.heartY, 0.08);
      meshRef.current.position.z = THREE.MathUtils.lerp(meshRef.current.position.z, params.heartZ, 0.08);
      
      // Face camera but with a slight festive tilt
      meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, Math.sin(time + index) * 0.1, 0.05);
      meshRef.current.lookAt(stateContext.camera.position);
      
      meshRef.current.scale.setScalar(THREE.MathUtils.lerp(meshRef.current.scale.x, 0.85, 0.05));
    } else {
      // Explode Ring logic
      const ringRotationSpeed = 0.3;
      const currentRingAngle = params.ringPhaseOffset + time * ringRotationSpeed;
      const targetX = Math.cos(currentRingAngle) * params.ringRadius;
      const targetY = Math.sin(time * 1.5 + index) * 0.4; 
      const targetZ = Math.sin(currentRingAngle) * params.ringRadius;

      meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, targetX, 0.05);
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, targetY, 0.05);
      meshRef.current.position.z = THREE.MathUtils.lerp(meshRef.current.position.z, targetZ, 0.05);
      meshRef.current.lookAt(stateContext.camera.position);
      meshRef.current.scale.setScalar(THREE.MathUtils.lerp(meshRef.current.scale.x, 1.1, 0.08));
    }
  });

  return (
    <group ref={meshRef} scale={[0, 0, 0]}>
      <mesh>
        <planeGeometry args={[1.05, 1.05]} />
        <meshBasicMaterial color="#ffdd44" transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} transparent opacity={0.95} />
      </mesh>
      <pointLight color="#ffcc33" distance={1.8} intensity={0.8} />
    </group>
  );
};

const GoldenTree: React.FC<GoldenTreeProps> = ({ state, rotationOffset, photos }) => {
  const treePointsRef = useRef<THREE_LIB.Points>(null);
  const treeGlowRef = useRef<THREE_LIB.Points>(null);
  const basePointsRef = useRef<THREE_LIB.Points>(null);
  const ribbonRef = useRef<THREE_LIB.Points>(null);
  const ribbonGlowRef = useRef<THREE_LIB.Points>(null);

  const [treeData, treeGlowData, baseData, ribbonData, ribbonGlowData] = useMemo(() => {
    // Helper to generate heart outline targets
    const createHeartTargets = (count: number) => {
      const targets = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const { x, y } = getHeartPos(Math.random());
        // Add random jitter for "volume"
        targets[i * 3] = x + (Math.random() - 0.5) * 0.8;
        targets[i * 3 + 1] = y + (Math.random() - 0.5) * 0.8;
        targets[i * 3 + 2] = (Math.random() - 0.5) * 2.0; 
      }
      return targets;
    };

    // Gold Tree Generation
    const treeGlowCount = Math.floor(TREE_PARTICLE_COUNT / 5);
    const treeCoreCount = TREE_PARTICLE_COUNT - treeGlowCount;

    const treePos = new Float32Array(treeCoreCount * 3);
    const treeTar = new Float32Array(treeCoreCount * 3);
    const treeExplode = new Float32Array(treeCoreCount * 3);
    const treeHeart = createHeartTargets(treeCoreCount);

    const tgPos = new Float32Array(treeGlowCount * 3);
    const tgTar = new Float32Array(treeGlowCount * 3);
    const tgExplode = new Float32Array(treeGlowCount * 3);
    const tgHeart = createHeartTargets(treeGlowCount);

    let coreIdx = 0;
    let glowIdx = 0;

    for (let i = 0; i < TREE_PARTICLE_COUNT; i++) {
      const t = Math.random(); 
      const height = t * TREE_HEIGHT - TREE_HEIGHT / 2;
      const angle = t * Math.PI * 2 * RIBBON_LOOPS + (Math.random() - 0.5) * 1.2; 
      const radius = (1 - t) * 3.4; 
      
      const tx = Math.cos(angle) * radius + (Math.random() - 0.5) * 1.5;
      const ty = height + (Math.random() - 0.5) * 0.4;
      const tz = Math.sin(angle) * radius + (Math.random() - 0.5) * 1.5;

      const ex = (Math.random() - 0.5) * EXPLODE_BOUNDS.x;
      const ey = (Math.random() - 0.5) * EXPLODE_BOUNDS.y;
      const ez = (Math.random() - 0.5) * EXPLODE_BOUNDS.z;

      const px = (Math.random() - 0.5) * 40;
      const py = (Math.random() - 0.5) * 40;
      const pz = (Math.random() - 0.5) * 40;

      if (i % 5 === 0 && glowIdx < treeGlowCount) {
        tgPos[glowIdx * 3] = px; tgPos[glowIdx * 3 + 1] = py; tgPos[glowIdx * 3 + 2] = pz;
        tgTar[glowIdx * 3] = tx; tgTar[glowIdx * 3 + 1] = ty; tgTar[glowIdx * 3 + 2] = tz;
        tgExplode[glowIdx * 3] = ex; tgExplode[glowIdx * 3 + 1] = ey; tgExplode[glowIdx * 3 + 2] = ez;
        glowIdx++;
      } else if (coreIdx < treeCoreCount) {
        treePos[coreIdx * 3] = px; treePos[coreIdx * 3 + 1] = py; treePos[coreIdx * 3 + 2] = pz;
        treeTar[coreIdx * 3] = tx; treeTar[coreIdx * 3 + 1] = ty; treeTar[coreIdx * 3 + 2] = tz;
        treeExplode[coreIdx * 3] = ex; treeExplode[coreIdx * 3 + 1] = ey; treeExplode[coreIdx * 3 + 2] = ez;
        coreIdx++;
      }
    }

    // Base generation
    const basePos = new Float32Array(BASE_PARTICLE_COUNT * 3);
    for (let i = 0; i < BASE_PARTICLE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * 7.5; 
      basePos[i * 3] = Math.cos(angle) * radius;
      basePos[i * 3 + 1] = -TREE_HEIGHT / 2 - 0.8 + (Math.random() - 0.5) * 0.6;
      basePos[i * 3 + 2] = Math.sin(angle) * radius;
    }

    // Ribbon generation with explosion and heart targets
    const ribbonGlowCount = Math.floor(RIBBON_PARTICLE_COUNT / 3);
    const ribbonCoreCount = RIBBON_PARTICLE_COUNT - ribbonGlowCount;
    
    const rcPos = new Float32Array(ribbonCoreCount * 3);
    const rcTar = new Float32Array(ribbonCoreCount * 3);
    const rcExplode = new Float32Array(ribbonCoreCount * 3);
    const rcHeart = createHeartTargets(ribbonCoreCount);

    const rgPos = new Float32Array(ribbonGlowCount * 3);
    const rgTar = new Float32Array(ribbonGlowCount * 3);
    const rgExplode = new Float32Array(ribbonGlowCount * 3);
    const rgHeart = createHeartTargets(ribbonGlowCount);
    
    let rCoreIdx = 0;
    let rGlowIdx = 0;

    for (let i = 0; i < RIBBON_PARTICLE_COUNT; i++) {
      const t = i / RIBBON_PARTICLE_COUNT;
      const height = t * TREE_HEIGHT - TREE_HEIGHT / 2;
      const angle = t * Math.PI * 2 * RIBBON_LOOPS;
      const wrapRadius = (1 - t) * 4.0; 
      
      const tx = Math.cos(angle) * wrapRadius + (Math.random() - 0.5) * 1.0;
      const ty = height + (Math.random() - 0.5) * 0.5;
      const tz = Math.sin(angle) * wrapRadius + (Math.random() - 0.5) * 1.0;

      const ex = (Math.random() - 0.5) * EXPLODE_BOUNDS.x;
      const ey = (Math.random() - 0.5) * EXPLODE_BOUNDS.y;
      const ez = (Math.random() - 0.5) * EXPLODE_BOUNDS.z;

      const px = (Math.random() - 0.5) * 40;
      const py = (Math.random() - 0.5) * 40;
      const pz = (Math.random() - 0.5) * 40;

      if (i % 3 === 0 && rGlowIdx < ribbonGlowCount) {
        rgPos[rGlowIdx * 3] = px; rgPos[rGlowIdx * 3 + 1] = py; rgPos[rGlowIdx * 3 + 2] = pz;
        rgTar[rGlowIdx * 3] = tx; rgTar[rGlowIdx * 3 + 1] = ty; rgTar[rGlowIdx * 3 + 2] = tz;
        rgExplode[rGlowIdx * 3] = ex; rgExplode[rGlowIdx * 3 + 1] = ey; rgExplode[rGlowIdx * 3 + 2] = ez;
        rGlowIdx++;
      } else if (rCoreIdx < ribbonCoreCount) {
        rcPos[rCoreIdx * 3] = px; rcPos[rCoreIdx * 3 + 1] = py; rcPos[rCoreIdx * 3 + 2] = pz;
        rcTar[rCoreIdx * 3] = tx; rcTar[rCoreIdx * 3 + 1] = ty; rcTar[rCoreIdx * 3 + 2] = tz;
        rcExplode[rCoreIdx * 3] = ex; rcExplode[rCoreIdx * 3 + 1] = ey; rcExplode[rCoreIdx * 3 + 2] = ez;
        rCoreIdx++;
      }
    }

    return [
      { pos: treePos, tar: treeTar, explode: treeExplode, heart: treeHeart, count: treeCoreCount },
      { pos: tgPos, tar: tgTar, explode: tgExplode, heart: tgHeart, count: treeGlowCount },
      { pos: basePos },
      { pos: rcPos, tar: rcTar, explode: rcExplode, heart: rcHeart, count: ribbonCoreCount },
      { pos: rgPos, tar: rgTar, explode: rgExplode, heart: rgHeart, count: ribbonGlowCount }
    ];
  }, []);

  useFrame((stateContext) => {
    const rotSpeed = 0.001 + rotationOffset * 0.06;
    const lerpFactor = state === TreeState.TREE ? 0.05 : 0.04;

    // Helper to update point positions
    const updatePoints = (pointsRef: React.RefObject<THREE_LIB.Points | null>, data: any) => {
      if (!pointsRef.current) return;
      const currentPos = pointsRef.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < data.count; i++) {
        const i3 = i * 3;
        let targetX, targetY, targetZ;
        
        if (state === TreeState.TREE) {
          targetX = data.tar[i3];
          targetY = data.tar[i3 + 1];
          targetZ = data.tar[i3 + 2];
        } else if (state === TreeState.HEART) {
          targetX = data.heart[i3];
          targetY = data.heart[i3 + 1];
          targetZ = data.heart[i3 + 2];
        } else {
          targetX = data.explode[i3];
          targetY = data.explode[i3 + 1];
          targetZ = data.explode[i3 + 2];
        }
        
        currentPos[i3] += (targetX - currentPos[i3]) * lerpFactor;
        currentPos[i3 + 1] += (targetY - currentPos[i3 + 1]) * lerpFactor;
        currentPos[i3 + 2] += (targetZ - currentPos[i3 + 2]) * lerpFactor;
      }
      pointsRef.current.geometry.attributes.position.needsUpdate = true;
      // Heart rotates slower to maintain visibility of the pattern
      pointsRef.current.rotation.y += (state === TreeState.HEART ? rotSpeed * 0.3 : rotSpeed);
    };

    updatePoints(treePointsRef, treeData);
    updatePoints(treeGlowRef, treeGlowData);
    updatePoints(ribbonRef, ribbonData);
    updatePoints(ribbonGlowRef, ribbonGlowData);

    if (basePointsRef.current) {
      basePointsRef.current.visible = state === TreeState.TREE;
      basePointsRef.current.rotation.y -= 0.0005;
    }
  });

  return (
    <group scale={[0.95, 0.95, 0.95]}>
      {/* Golden Core Particles */}
      <points ref={treePointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={treeData.count} array={treeData.pos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.06} color="#ffe000" transparent opacity={0.85} blending={THREE_LIB.AdditiveBlending} sizeAttenuation={true} depthWrite={false} />
      </points>

      {/* Golden Glow Particles */}
      <points ref={treeGlowRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={treeGlowData.count} array={treeGlowData.pos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.28} color="#ffb700" transparent opacity={0.4} sizeAttenuation={true} depthWrite={false} blending={THREE_LIB.AdditiveBlending} />
      </points>

      {/* Blue Ribbon Core Particles */}
      <points ref={ribbonRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={ribbonData.count} array={ribbonData.pos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.06} color="#e0ffff" transparent opacity={0.85} sizeAttenuation={true} depthWrite={false} blending={THREE_LIB.AdditiveBlending} />
      </points>

      {/* Blue Ribbon Glow Particles */}
      <points ref={ribbonGlowRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={ribbonGlowData.count} array={ribbonGlowData.pos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.25} color="#00ffff" transparent opacity={0.35} sizeAttenuation={true} depthWrite={false} blending={THREE_LIB.AdditiveBlending} />
      </points>

      {/* Base Sparkles (Only visible in TREE state) */}
      <points ref={basePointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={BASE_PARTICLE_COUNT} array={baseData.pos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.05} color="#ffaa00" transparent opacity={0.4} blending={THREE_LIB.AdditiveBlending} sizeAttenuation={true} depthWrite={false} />
      </points>

      {/* Hanging Photos */}
      <group>
        {photos.map((url, i) => (
          <HangingPhoto 
            key={`photo-${url}-${i}`} 
            url={url} 
            index={i} 
            total={photos.length} 
            treeState={state} 
            rotationOffset={rotationOffset} 
          />
        ))}
      </group>
    </group>
  );
};

export default GoldenTree;
