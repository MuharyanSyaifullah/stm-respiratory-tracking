export const FS = 10, WINDOW = 30, LOW = 0.1, HIGH = 0.7;
const mean = a => a.reduce((s,v)=>s+v,0)/a.length;
export function resample(samples, fs=FS){
  if(samples.length<2)return [];
  const end=samples.at(-1).t, start=Math.max(samples[0].t,end-WINDOW), dt=1/fs;
  const n=Math.floor((end-start)*fs+1e-7)+1, out=[];let j=0;
  for(let i=0;i<n;i++){const t=end-(n-1-i)*dt;while(j+1<samples.length-1&&samples[j+1].t<t)j++;
    const a=samples[j],b=samples[j+1], f=(t-a.t)/(b.t-a.t||1);out.push(a.y+(b.y-a.y)*f);}
  return out;
}
export function detrend(a){const n=a.length;if(n<2)return a.slice();const x=(n-1)/2,m=mean(a);let num=0,den=0;for(let i=0;i<n;i++){num+=(i-x)*(a[i]-m);den+=(i-x)**2;}const b=num/den;return a.map((v,i)=>v-m-b*(i-x));}
// Butterworth biquad, applied forward and backward to reduce phase shift.
function biquad(a,fc,type){const w=2*Math.PI*fc/FS,c=Math.cos(w),alpha=Math.sin(w)/Math.SQRT2;let b0,b1,b2;if(type==='low'){b0=(1-c)/2;b1=1-c;b2=b0;}else{b0=(1+c)/2;b1=-(1+c);b2=b0;}const a0=1+alpha,a1=-2*c/a0,a2=(1-alpha)/a0;b0/=a0;b1/=a0;b2/=a0;let z1=0,z2=0;return a.map(x=>{const y=b0*x+z1;z1=b1*x-a1*y+z2;z2=b2*x-a2*y;return y;});}
function zeroPhase(a,fc,type){if(a.length<3)return a.slice();const pad=Math.min(30,a.length-1),p=[];for(let i=pad;i>=1;i--)p.push(2*a[0]-a[i]);p.push(...a);for(let i=1;i<=pad;i++)p.push(2*a.at(-1)-a[a.length-1-i]);return biquad(biquad(p,fc,type).reverse(),fc,type).reverse().slice(pad,pad+a.length);}
export function preprocess(a,mode){if(mode==='raw'||!a.length)return a.slice();const d=detrend(a);if(mode==='detrend')return d;if(mode==='smooth')return d.map((_,i)=>mean(d.slice(Math.max(0,i-2),i+3)));return zeroPhase(zeroPhase(d,LOW,'high'),HIGH,'low');}
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}for(let len=2;len<=n;len*=2){for(let i=0;i<n;i+=len){for(let j=0;j<len/2;j++){const t=-2*Math.PI*j/len,c=Math.cos(t),s=Math.sin(t),u=i+j,v=u+len/2,r=re[v]*c-im[v]*s,k=re[v]*s+im[v]*c;re[v]=re[u]-r;im[v]=im[u]-k;re[u]+=r;im[u]+=k;}}}}
export function estimate(a,minAmplitude=0.00015){if(a.length<WINDOW*FS-2)return null;const m=mean(a),rms=Math.sqrt(mean(a.map(v=>(v-m)**2)));if(!Number.isFinite(rms)||rms<minAmplitude)return null;
  const n=1024,re=new Float64Array(n),im=new Float64Array(n);a.forEach((v,i)=>re[i]=(v-m)*(0.5-0.5*Math.cos(2*Math.PI*i/(a.length-1))));fft(re,im);const power=Array.from(re.slice(0,n/2), (v,i)=>v*v+im[i]*im[i]);const lo=Math.ceil(LOW*n/FS),hi=Math.floor(HIGH*n/FS);let k=lo,total=0;for(let i=lo;i<=hi;i++){total+=power[i];if(power[i]>power[k])k=i;}let local=0;const half=Math.ceil(n/(a.length));for(let i=Math.max(lo,k-half);i<=Math.min(hi,k+half);i++)local+=power[i];const confidence=local/(total||1);if(confidence<0.35)return null;
  const l=Math.log(power[k-1]+1e-30),c=Math.log(power[k]+1e-30),r=Math.log(power[k+1]+1e-30),den=l-2*c+r;const offset=den?Math.max(-0.5,Math.min(0.5,0.5*(l-r)/den)):0;return {bpm:Math.max(6,Math.min(42,(k+offset)*FS/n*60)),confidence,rms};}
