// A cut-out sprite turned into real relief in three.js: a dense plane displaced by a depth map, lit through a
// normal map, so the camera can orbit 20-30 degrees and the light can sweep across real shapes.
// Maps come from tools/depth_card.py (<name>.png, <name>_depth.png, <name>_normal.png).
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
function useTextures(paths: string[]) {
  const [tex, setTex] = useState<THREE.Texture[] | null>(null);
  const [handle] = useState(() => delayRender(`textures ${paths[0]}`));
  useEffect(() => {
    Promise.all(paths.map((p) => loader.loadAsync(staticFile(p)))).then((ts) => {
      ts[0].colorSpace = THREE.SRGBColorSpace;
      ts.forEach((t) => { t.anisotropy = 8; t.needsUpdate = true; });
      setTex(ts);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return {tex, handle};
}

// Camera props only apply at creation, so it is placed every frame.
const Rig: React.FC<{yaw: number; pitch: number; dist: number}> = ({yaw, pitch, dist}) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, 0, 0);
  }, [yaw, pitch, dist, camera]);
  return null;
};

export type DepthCardProps = {
  name: string;            // path without extension, e.g. 'curoa25/noitruoc'
  size: [number, number];  // sprite size in px (aspect)
  width: number;           // canvas size
  height: number;
  yaw: number;             // camera orbit, radians (0 = straight on)
  pitch?: number;
  dist?: number;           // camera distance (object is 2 units wide)
  relief?: number;         // depth of the relief, in units of object width
  light: number;           // key light angle, radians: sweeps the highlight across the shape
  spin?: number;           // object roll, radians
  px?: number;             // object width on screen in px; sets the camera distance (overrides dist)
};

const Card: React.FC<Omit<DepthCardProps, 'width' | 'height'>> = ({name, size, yaw, pitch = 0.05, dist = 5.6, relief = 0.18, light, spin = 0}) => {
  const {tex, handle} = useTextures([`${name}.png`, `${name}_depth.png`, `${name}_normal.png`]);
  const advance = useThree((st) => st.advance);
  // Remotion's ThreeCanvas only draws when the frame changes; the textures arrive later, so draw once by hand
  // after React has mounted the mesh, then let the screenshot happen.
  useLayoutEffect(() => {
    if (!tex) return;
    advance(performance.now());
    continueRender(handle);
  }, [tex]); // eslint-disable-line react-hooks/exhaustive-deps
  const h = (2 * size[1]) / size[0];
  const geo = useMemo(() => new THREE.PlaneGeometry(2, h, 320, Math.round(320 * h / 2)), [h]);
  if (!tex) return null;
  const [map, depth, normal] = tex;
  return (
    <>
      <Rig yaw={yaw} pitch={pitch} dist={dist} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[Math.cos(light) * 3, 2.2, Math.sin(light) * 1.5 + 2.5]} intensity={2.2} color="#fff4e6" />
      <directionalLight position={[-2.5, -1, -1]} intensity={0.9} color="#8fb4ff" />
      <mesh geometry={geo} rotation={[0, 0, spin]} position={[0, 0, -relief * 1.0]}>
        <meshStandardMaterial map={map} displacementMap={depth} displacementScale={relief * 2} normalMap={normal}
          normalScale={new THREE.Vector2(1.2, 1.2)} alphaTest={0.5} transparent={false} metalness={0.25} roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
};

export const DepthCard: React.FC<DepthCardProps> = ({width, height, px, ...p}) => (
  <ThreeCanvas width={width} height={height} camera={{fov: 30, near: 0.1, far: 50}} gl={{alpha: true, antialias: true}} style={{position: 'absolute', inset: 0}}>
    <Card {...p} dist={px ? (2 * height) / px / (2 * Math.tan((15 * Math.PI) / 180)) : p.dist} />
  </ThreeCanvas>
);
