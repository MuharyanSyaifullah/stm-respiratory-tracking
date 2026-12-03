// Classic worker: allows MediaPipe's WASM loader to use importScripts.
// No camera frame leaves the browser.
const ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
let model;
self.onmessage = async ({data}) => {
  if (data.type === 'init') {
    try {
      const {FilesetResolver, PoseLandmarker} = await import(ROOT + '/vision_bundle.mjs');
      const files = await FilesetResolver.forVisionTasks(ROOT + '/wasm');
      model = await PoseLandmarker.createFromOptions(files, {
        baseOptions: {modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate:'CPU'},
        runningMode:'VIDEO', numPoses:1, outputSegmentationMasks:false,
        minPoseDetectionConfidence:0.5, minPosePresenceConfidence:0.5, minTrackingConfidence:0.5
      });
      self.postMessage({type:'ready'});
    } catch(e) { self.postMessage({type:'error', message:String(e?.message || e)}); }
    return;
  }
  if (data.type !== 'frame') return;
  const {bitmap, now, w, h} = data;
  try {
    const lm = model.detectForVideo(bitmap, now).landmarks[0];
    const pts = lm && [lm[11],lm[12]];
    const valid = pts && pts.every(p=>p && (p.visibility??0)>=0.65 && p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1);
    self.postMessage({type:'result', now, points:valid?pts.map(p=>({x:p.x*w,y:p.y*h})):null});
  } catch(e) { self.postMessage({type:'error',message:String(e?.message||e)}); }
  finally { bitmap?.close(); }
};
