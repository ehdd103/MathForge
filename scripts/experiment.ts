import {performance} from 'node:perf_hooks';
import type {Candidate, Difficulty, TopicId} from '../src/domain/model.js';
import {generate, validateCandidate} from '../src/aig/engine.js';
import {phase2eTemplates} from '../src/subjects/ai-math/index.js';

const trials=10_000;
const difficulties:readonly Difficulty[]=['입문','기초','기본','심화','도전'];
const topics:readonly TopicId[]=['logic-truth-table','text-bow','text-similarity','text-classification','image-matrix','image-transform','image-classification','relative-frequency-probability','relative-frequency-interpretation','relative-frequency-comparison','prediction-trendline','loss-calculation','loss-minimum','gradient-descent'];
for(const topic of topics){
 const template=phase2eTemplates.find(t=>t.topic===topic)!;
 for(const difficulty of difficulties){
  let generated=0,requestFailures=0,validationFailures=0,duplicates=0;
  const fingerprints=new Set<string>(),times:number[]=[],assessed=new Map<number,number>();
  const started=performance.now();
  for(let i=0;i<trials;i++){
   const tick=performance.now();
   try{
    const item=generate({topic,difficulty,count:1,format:'선택',seed:`phase2f-${topic}-${difficulty}-${i}`},phase2eTemplates)[0]!;
    generated++;
    if(fingerprints.has(item.fingerprint))duplicates++;else fingerprints.add(item.fingerprint);
    if(validateCandidate(template,item as Candidate).length)validationFailures++;
    assessed.set(item.assessedDifficulty,(assessed.get(item.assessedDifficulty)??0)+1);
   }catch{requestFailures++;}
   times.push(performance.now()-tick);
  }
  times.sort((a,b)=>a-b);
  const elapsed=performance.now()-started;
  const p50=times[Math.floor(times.length*.50)]??0,p95=times[Math.floor(times.length*.95)]??0;
  console.log(JSON.stringify({topic,difficulty,requested:trials,generated,unique:fingerprints.size,duplicates,duplicateRate:generated?duplicates/generated:0,requestFailures,validationFailures,elapsedMs:Number(elapsed.toFixed(2)),throughputPerSecond:Number((generated/(elapsed/1000)).toFixed(1)),p50Ms:Number(p50.toFixed(4)),p95Ms:Number(p95.toFixed(4)),assessedDifficulty:Object.fromEntries([...assessed.entries()].sort(([a],[b])=>a-b))}));
 }
}
