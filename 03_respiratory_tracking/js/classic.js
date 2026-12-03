let cvPromise;
// Wrap the module rather than resolving a promise with an Emscripten thenable.
export function loadClassic() {
  if (!cvPromise) cvPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://docs.opencv.org/4.10.0/opencv.js';
    script.async = true;
    let done = false, subscribed = null;
    let timer, timeout;
    function finish(error, module) {
      if (done) return;
      done = true;
      clearInterval(timer); clearTimeout(timeout);
      if (error) reject(error); else resolve({cv: module});
    }
    function check(module) {
      if (done || !module) return;
      if (typeof module.Mat === 'function' && typeof module.calcOpticalFlowPyrLK === 'function') {
        finish(null, module);
        return;
      }
      if (typeof module.then === 'function' && subscribed !== module) {
        subscribed = module;
        // Direct callback: never await or resolve with a self-returning thenable.
        try { module.then(value => { check(value); }, error => finish(error)); }
        catch (error) { finish(error); }
      }
    }
    timer = setInterval(() => check(window.cv), 150);
    timeout = setTimeout(() => finish(new Error('OpenCV.js belum siap. Periksa koneksi lalu muat ulang halaman.')), 60000);
    script.onload = () => check(window.cv);
    script.onerror = () => finish(new Error('Gagal mengunduh OpenCV.js.'));
    if (window.cv) check(window.cv); else document.head.append(script);
  }).catch(error => { cvPromise = null; throw error; });
  return cvPromise;
}
const median=a=>{const b=a.slice().sort((x,y)=>x-y);return (b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2;};
export class ClassicTracker{
 constructor(cv,w,h){this.cv=cv;this.w=w;this.h=h;this.reset();}
 reset(){this.prev?.delete();this.prev=null;this.anchors=[];this.groups=[];this.radius=25;}
 gray(image,blur){const c=this.cv,rgba=c.matFromImageData(image),g=new c.Mat();try{c.cvtColor(rgba,g,c.COLOR_RGBA2GRAY);if(blur)c.GaussianBlur(g,g,new c.Size(3,3),0);return g;}catch(e){g.delete();throw e;}finally{rgba.delete();}}
 features(g,p){const c=this.cv,mask=c.Mat.zeros(this.h,this.w,c.CV_8UC1),corners=new c.Mat();try{c.rectangle(mask,new c.Point(Math.max(0,Math.round(p.x-this.radius)),Math.max(0,Math.round(p.y-this.radius))),new c.Point(Math.min(this.w-1,Math.round(p.x+this.radius)),Math.min(this.h-1,Math.round(p.y+this.radius))),new c.Scalar(255),-1);c.goodFeaturesToTrack(g,corners,18,0.01,4,mask,3,false,0.04);const a=Array.from(corners.data32F);return Array.from({length:a.length/2},(_,i)=>({x:a[2*i],y:a[2*i+1]}));}finally{mask.delete();corners.delete();}}
 init(image,points,blur){this.reset();this.anchors=points.map(p=>({...p})).sort((a,b)=>a.x-b.x);this.radius=Math.max(15,Math.min(45,(this.anchors[1].x-this.anchors[0].x)*0.13));this.prev=this.gray(image,blur);this.groups=this.anchors.map(p=>this.features(this.prev,p));if(this.groups.some(g=>g.length<4)){this.reset();return false;}return true;}
 track(image,blur){if(!this.prev)return null;const c=this.cv,g=this.gray(image,blur),all=this.groups.flat(),p=c.matFromArray(all.length,1,c.CV_32FC2,all.flatMap(v=>[v.x,v.y])),q=new c.Mat(),status=new c.Mat(),err=new c.Mat(),back=new c.Mat(),bs=new c.Mat(),be=new c.Mat();let keepGray=false;try{const size=new c.Size(15,15),criteria=new c.TermCriteria(c.TermCriteria_COUNT+c.TermCriteria_EPS,18,0.01);c.calcOpticalFlowPyrLK(this.prev,g,p,q,status,err,size,2,criteria);c.calcOpticalFlowPyrLK(g,this.prev,q,back,bs,be,size,2,criteria);let offset=0;const next=[],groups=[];for(let k=0;k<2;k++){const moves=[];for(let j=0;j<this.groups[k].length;j++){const i=offset+j,x=q.data32F[2*i],y=q.data32F[2*i+1],old=all[i];if(status.data[i]&&bs.data[i]&&err.data32F[i]<35&&Math.hypot(back.data32F[2*i]-old.x,back.data32F[2*i+1]-old.y)<1.8&&x>=0&&x<this.w&&y>=0&&y<this.h)moves.push({x,y,dx:x-old.x,dy:y-old.y});}offset+=this.groups[k].length;if(moves.length<3)return null;const dx=median(moves.map(v=>v.dx)),dy=median(moves.map(v=>v.dy));if(Math.hypot(dx,dy)>22)return null;const good=moves.filter(v=>Math.hypot(v.dx-dx,v.dy-dy)<3);if(good.length<3)return null;const a={x:this.anchors[k].x+dx,y:this.anchors[k].y+dy};if(a.x<0||a.x>=this.w||a.y<0||a.y>=this.h)return null;next.push(a);let pts=good.filter(v=>Math.hypot(v.x-a.x,v.y-a.y)<this.radius*1.6).map(({x,y})=>({x,y}));if(pts.length<8){const fresh=this.features(g,a);if(fresh.length>=4)pts=fresh;}if(pts.length<3)return null;groups.push(pts);}this.prev.delete();this.prev=g;keepGray=true;this.anchors=next;this.groups=groups;return next;}finally{for(const m of [p,q,status,err,back,bs,be])m.delete();if(!keepGray)g.delete();}}
}
