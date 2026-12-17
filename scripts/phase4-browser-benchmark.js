async (page) => page.evaluate(async () => {
  const { generate } = await import('/src/aig/engine.ts');
  const { phase2eTemplates } = await import('/src/subjects/ai-math/index.ts');
  const topics = ['logic-truth-table','text-bow','text-similarity','text-classification','image-matrix','image-transform','image-classification','relative-frequency-probability','relative-frequency-interpretation','relative-frequency-comparison','prediction-trendline','loss-calculation','loss-minimum','gradient-descent'];
  const difficulties = ['입문','기초','기본','심화','도전'];
  const parse = item => key => JSON.parse(String(item.parameters[key]));
  function oracle(item) {
    const p=item.parameters, json=parse(item);
    switch(item.topic) {
      case 'logic-truth-table': { const bit=(g,a,b)=>g==='AND'?+(a===1&&b===1):g==='OR'?+(a===1||b===1):+(a!==b); if(p.mode==='row-mask'){let m=0;[[0,0],[0,1],[1,0],[1,1]].forEach(([a,b],i)=>{m|=bit(String(p.gate),a,b)<<i});return {kind:'integer',value:m}}const v=p.mode==='evaluate3'?[+p.a,+p.b,+p.c]:[+p.a,+p.b];return {kind:'integer',value:v.slice(1).reduce((a,b)=>bit(String(p.gate),a,b),v[0])}; }
      case 'text-bow': {const words=String(p.document).split(',');if(p.mode==='target-count')return {kind:'integer',value:words.filter(x=>x===String(p.target)).length};return {kind:'vector',values:String(p.vocabulary).split(',').map(x=>p.mode==='presence-vector'?+words.includes(x):words.filter(w=>w===x).length)};}
      case 'text-similarity': case 'text-classification': {const q=json('query'),a=json('referenceA'),b=json('referenceB'),metric=String(p.metric);let aw;if(metric==='euclidean'){const d=x=>x.reduce((s,v,i)=>s+(v-q[i])**2,0);aw=d(a)<d(b)}else if(metric==='jaccard'){const c=x=>({i:x.reduce((s,v,k)=>s+ +(v===1&&q[k]===1),0),u:x.reduce((s,v,k)=>s+ +(v===1||q[k]===1),0)}),x=c(a),y=c(b);aw=x.i*y.u>y.i*x.u}else{const c=x=>({d:x.reduce((s,v,i)=>s+v*q[i],0),n:x.reduce((s,v)=>s+v*v,0)}),x=c(a),y=c(b);aw=x.d*x.d*y.n>y.d*y.d*x.n}return {kind:'integer',value:aw?0:1};}
      case 'image-matrix': return {kind:'vector',values:json('image').pixels};
      case 'image-transform': {const im=json('image');if(p.operation==='transpose'){const a=[];for(let c=0;c<im.columns;c++)for(let r=0;r<im.rows;r++)a.push(im.pixels[r*im.columns+c]);return {kind:'vector',values:a}}return {kind:'vector',values:im.pixels.map(x=>Math.max(0,Math.min(3,x+Number(p.delta))))};}
      case 'image-classification': {const q=json('query'),ps=['prototypeA','prototypeB','prototypeC'].filter(k=>p[k]!==undefined).map(json),ds=ps.map(x=>x.reduce((s,v,i)=>s+ +(v!==q[i]),0));return {kind:'integer',value:ds.indexOf(Math.min(...ds))};}
      case 'relative-frequency-probability': case 'relative-frequency-interpretation': return {kind:'vector',values:[+p.countA,+p.totalA]};
      case 'relative-frequency-comparison': return {kind:'integer',value:+p.countA*+p.totalB>+p.countB*+p.totalA?0:1};
      case 'prediction-trendline': return {kind:'integer',value:p.mode==='infer-x'?(+p.knownY-+p.intercept)/+p.slope:+p.slope*+p.predictX+ +p.intercept};
      case 'loss-calculation': {const xs=json('xs'),ys=json('ys'),a=+p.slope;return {kind:'integer',value:xs.reduce((s,x,i)=>s+(ys[i]-a*x)**2,0)};}
      case 'loss-minimum': {if(p.form==='vertex')return {kind:'vector',values:[+p.target,+p.minimum]};const a=+p.quadratic,b=+p.linear,c=+p.constant,x=-b/(2*a);return {kind:'vector',values:[x,a*x*x+b*x+c]};}
      case 'gradient-descent': {const target=+p.target,r=+p.rateNumerator,d=+p.rateDenominator;if(p.mode==='infer-initial')return {kind:'integer',value:(+p.postStep*d-2*r*target)/(d-2*r)};const n=+p.initial-(r/d)*2*(+p.initial-target);return {kind:'vector',values:[n,(n-target)**2+ +p.constant]};}
    }
  }
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function correctCount(item,answer){if(answer.kind==='integer'&&['text-similarity','text-classification','image-classification','relative-frequency-comparison'].includes(item.topic))return item.choices.filter(c=>c.id===String.fromCharCode(65+answer.value)).length;const text=item.topic.startsWith('relative-frequency-')&&answer.kind==='vector'?`${answer.values[0]}/${answer.values[1]}`:answer.kind==='integer'?String(answer.value):`(${answer.values.join(', ')})`;return item.choices.filter(c=>c.text===text).length;}
  const quantile=(a,q)=>a[Math.min(a.length-1,Math.floor((a.length-1)*q))]??0;
  const describe=a=>{const s=[...a].sort((x,y)=>x-y);return {mean:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(6),p50:+quantile(s,.5).toFixed(6),p95:+quantile(s,.95).toFixed(6),p99:+quantile(s,.99).toFixed(6)}};
  const rows=[],batchSize=100;
  for(let replicate=1;replicate<=3;replicate++) for(const topic of topics) for(const difficulty of difficulties){
    for(let i=0;i<200;i++)generate({topic,difficulty,count:1,format:'선택',seed:`phase4-warmup-${replicate}-${topic}-${difficulty}-${i}`},phase2eTemplates);
    const memoryBefore=performance.memory?.usedJSHeapSize??null, times=[], fps=[], seen=new Set(), assessed={}, score=[],load=[],steps=[],conditions=[];
    let generated=0,requestFailures=0,oracleFailures=0,choiceFailures=0,duplicates=0;
    const frameStart=performance.now(),nextFrame=new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now()-frameStart))),started=performance.now();let generationElapsed=0;
    for(let offset=0;offset<10000;offset+=batchSize){
      const batch=[],batchStart=performance.now();
      for(let j=0;j<batchSize;j++){const i=offset+j;try{batch.push(generate({topic,difficulty,count:1,format:'선택',seed:`phase4-node-r${replicate}-${topic}-${difficulty}-${i}`},phase2eTemplates)[0]);generated++;}catch{requestFailures++;}}
      const batchElapsed=performance.now()-batchStart;generationElapsed+=batchElapsed;times.push(batchElapsed/batchSize);
      for(const item of batch){fps.push(item.fingerprint);if(seen.has(item.fingerprint))duplicates++;else seen.add(item.fingerprint);const a=oracle(item);if(!equal(a,item.answer))oracleFailures++;if(new Set(item.choices.map(x=>x.text)).size!==item.choices.length||correctCount(item,a)!==1)choiceFailures++;assessed[item.assessedDifficulty]=(assessed[item.assessedDifficulty]??0)+1;const m=item.difficultyMetrics;load.push(m.calculationLoad);steps.push(m.reasoningSteps);conditions.push(m.conditionComplexity);score.push(m.calculationLoad*2+m.reasoningSteps*2+m.conditionComplexity*3);}
    }
    const elapsed=performance.now()-started, frameDelay=await nextFrame, memoryAfter=performance.memory?.usedJSHeapSize??null;
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(fps.join('\n')+'\n'));
    rows.push({recordType:'cohort',measurement:'browser',replicate,topic,difficulty,requested:10000,generated,uniqueFingerprints:seen.size,duplicates,duplicateRate:+(duplicates/Math.max(1,generated)).toFixed(8),requestFailures,oracleFailures,choiceFailures,generationElapsedMs:+generationElapsed.toFixed(3),elapsedMs:+elapsed.toFixed(3),throughputPerSecond:+(generated/(generationElapsed/1000)).toFixed(2),pipelineThroughputPerSecond:+(generated/(elapsed/1000)).toFixed(2),latencyDefinition:`${batchSize}-request batch mean`,latencyMs:describe(times),fingerprintSequenceSha256:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join(''),assessedDifficultyCounts:assessed,difficultyScore:describe(score),calculationLoad:describe(load),reasoningSteps:describe(steps),conditionComplexity:describe(conditions),memoryBeforeBytes:memoryBefore,memoryAfterBytes:memoryAfter,frameDelayMs:+frameDelay.toFixed(3)});
  }
  window.__phase4BrowserRows=rows;
  localStorage.setItem('phase4BrowserRows',JSON.stringify(rows));
  return JSON.stringify({cohorts:rows.length,requests:rows.reduce((s,r)=>s+r.requested,0),requestFailures:rows.reduce((s,r)=>s+r.requestFailures,0),oracleFailures:rows.reduce((s,r)=>s+r.oracleFailures,0),choiceFailures:rows.reduce((s,r)=>s+r.choiceFailures,0),maxFrameDelayMs:Math.max(...rows.map(r=>r.frameDelayMs)),memorySupported:rows.some(r=>r.memoryBeforeBytes!==null)});
})
