// Run from the task directory: node tests/signal_test.mjs
// Data URL allows importing the browser ES module without package.json.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const code=await readFile(new URL('../js/signal.js',import.meta.url),'utf8');
const {resample,preprocess,estimate}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
for(const bpm of [8,12,18,24,36,40]){
 const samples=Array.from({length:901},(_,i)=>{const t=i/30;return {t,y:.006*Math.sin(2*Math.PI*bpm*t/60)+.0007*t+.001*Math.sin(2*Math.PI*2*t)};});
 const result=estimate(preprocess(resample(samples),'band'));
 assert(result&&Math.abs(result.bpm-bpm)<1); console.log(`${bpm} synthetic -> ${result.bpm.toFixed(2)} breaths/min`);
}
assert.equal(estimate(preprocess(Array(301).fill(.1),'band')),null);
assert.equal(estimate(Array(100).fill(.1)),null);
console.log('PASS: synthetic signal tests only; not webcam validation.');
