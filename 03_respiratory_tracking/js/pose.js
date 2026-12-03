// MediaPipe runs in an isolated worker to avoid blocking the page.
export class PoseTracker {
  constructor(onResult,onError) {
    this.onResult=onResult; this.onError=onError;
    this.busy=false; this.closed=false; this.last=-Infinity;
    this.canvas=document.createElement('canvas'); this.canvas.width=320; this.canvas.height=240;
    this.ctx=this.canvas.getContext('2d');
    this.worker=new Worker(new URL('./pose-worker.js',import.meta.url));
    this.ready=new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject;});
    this.worker.onmessage=({data})=>{
      if(this.closed)return;
      if(data.type==='ready'){clearTimeout(this.timer);this.resolve();return;}
      if(data.type==='result'){clearTimeout(this.timer);this.busy=false;this.onResult(data.points,data.now);return;}
      if(data.type==='error')this.fail(new Error(data.message));
    };
    this.worker.onerror=e=>{e.preventDefault();this.fail(new Error(e.message||'Worker Pose gagal'));};
    this.timer=setTimeout(()=>this.fail(new Error('Model Pose belum siap dalam 45 detik. Periksa internet lalu coba lagi.')),45000);
    this.worker.postMessage({type:'init'});
  }
  fail(e){if(this.closed)return;this.close(e);this.onError(e);}
  close(e=new Error('Pose dihentikan')){if(this.closed)return;this.closed=true;clearTimeout(this.timer);this.worker.terminate();this.reject(e);}
  async submit(video,now,w,h){
    if(this.closed||this.busy||now-this.last<100)return;
    this.last=now;this.busy=true;
    try{
      this.ctx.drawImage(video,0,0,320,240);
      const bitmap=await createImageBitmap(this.canvas);
      if(this.closed){bitmap.close();return;}
      this.worker.postMessage({type:'frame',bitmap,now,w,h},[bitmap]);
      this.timer=setTimeout(()=>this.fail(new Error('Inferensi Pose terlalu lama. Coba mulai ulang.')),10000);
    }catch(e){this.fail(e);}
  }
}
