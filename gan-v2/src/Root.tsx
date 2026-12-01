import {Composition} from 'remotion';
import {GANV2_DURATION, GanV2} from './scenes/GanV2';

// GanV2      = bản có chèn người chạy ở đầu
// GanV2Plain = bản bình thường (mở đầu cảnh chân giải phẫu)
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="GanV2" component={GanV2} durationInFrames={GANV2_DURATION} fps={60} width={1080} height={1920} />
    <Composition id="GanV2Plain" component={GanV2} durationInFrames={GANV2_DURATION} fps={60} width={1080} height={1920} defaultProps={{runner: false}} />
  </>
);
