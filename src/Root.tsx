import {Composition} from 'remotion';
import {BlenderShot, blenderShotMetadata} from './scenes/BlenderShot';
import {ENGINE_DURATION, EngineTikTok} from './scenes/EngineTikTok';
import {FRAME} from './engine/camera';
import {WAREHOUSE_DURATION, Warehouse3D} from './scenes/Warehouse3D';
import {CUROA25_DURATION, Curoa25} from './scenes/Curoa25';
import {VARIO25_DURATION, Vario25} from './scenes/Vario25';
import {EX135_DURATION, Ex135} from './scenes/Ex135';
import {CONTAY_DURATION, Contay} from './scenes/Contay';
import {HONDABEN_DURATION, HondaBen} from './scenes/HondaBen';
import {TT} from './common/Captions';
import {DEPTH_TEST_DURATION, DepthTest} from './scenes/DepthTest';
import {VIDEO} from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EngineTikTok"
        component={EngineTikTok}
        defaultProps={{guides: false}}
        durationInFrames={ENGINE_DURATION}
        fps={FRAME.fps}
        width={FRAME.width}
        height={FRAME.height}
      />
      <Composition
        id="Warehouse3D"
        component={Warehouse3D}
        durationInFrames={WAREHOUSE_DURATION}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
      />
      <Composition
        id="BlenderShot"
        component={BlenderShot}
        defaultProps={{shot: 'warehouse', title: 'Kho C – Reach Truck'}}
        calculateMetadata={blenderShotMetadata}
        durationInFrames={VIDEO.fps}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
      />
      <Composition
        id="Curoa25"
        component={Curoa25}
        defaultProps={{guides: false}}
        durationInFrames={CUROA25_DURATION}
        fps={TT.fps}
        width={TT.width}
        height={TT.height}
      />
      <Composition
        id="Vario25"
        component={Vario25}
        defaultProps={{guides: false}}
        durationInFrames={VARIO25_DURATION}
        fps={TT.fps}
        width={TT.width}
        height={TT.height}
      />
      <Composition
        id="Ex135"
        component={Ex135}
        defaultProps={{guides: false}}
        durationInFrames={EX135_DURATION}
        fps={TT.fps}
        width={TT.width}
        height={TT.height}
      />
      <Composition
        id="Contay"
        component={Contay}
        defaultProps={{guides: false}}
        durationInFrames={CONTAY_DURATION}
        fps={TT.fps}
        width={TT.width}
        height={TT.height}
      />
      <Composition
        id="HondaBen"
        component={HondaBen}
        defaultProps={{guides: false}}
        durationInFrames={HONDABEN_DURATION}
        fps={TT.fps}
        width={TT.width}
        height={TT.height}
      />
      <Composition
        id="DepthTest"
        component={DepthTest}
        defaultProps={{mode: 'depth' as 'flat' | 'depth', n: 'noitruoc'}}
        durationInFrames={DEPTH_TEST_DURATION}
        fps={TT.fps}
        width={TT.width}
        height={TT.height}
      />
    </>
  );
};
