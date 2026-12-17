import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {cpus,totalmem} from 'node:os';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import type {AnswerSpec, Difficulty, GeneratedItem, TopicId} from '../src/domain/model.js';
import {generate} from '../src/aig/engine.js';
import {phase2eTemplates} from '../src/subjects/ai-math/index.js';

const topics:readonly TopicId[]=['logic-truth-table','text-bow','text-similarity','text-classification','image-matrix','image-transform','image-classification','relative-frequency-probability','relative-frequency-interpretation','relative-frequency-comparison','prediction-trendline','loss-calculation','loss-minimum','gradient-descent'];
const difficulties:readonly Difficulty[]=['입문','기초','기본','심화','도전'];
const trials=10_000,replicates=3,warmup=200,batchSize=100;
const root=process.cwd(),experimentDir=join(root,'docs','experiments');
mkdirSync(experimentDir,{recursive:true});

function parameter(item:GeneratedItem,key:string):string|number|boolean{return item.parameters[key]!;}
function parsed<T>(item:GeneratedItem,key:string):T{return JSON.parse(String(parameter(item,key))) as T;}
function oracle(item:GeneratedItem):AnswerSpec{
 const p=item.parameters;
 switch(item.topic){
  case 'logic-truth-table':{
   const bit=(gate:string,a:number,b:number)=>gate==='AND'?Number(a===1&&b===1):gate==='OR'?Number(a===1||b===1):Number(a!==b);
   if(p.mode==='row-mask'){let mask=0;[[0,0],[0,1],[1,0],[1,1]].forEach(([a,b],i)=>{mask|=bit(String(p.gate),a!,b!)<<i;});return {kind:'integer',value:mask};}
   const values=p.mode==='evaluate3'?[Number(p.a),Number(p.b),Number(p.c)]:[Number(p.a),Number(p.b)];
   return {kind:'integer',value:values.slice(1).reduce((acc,next)=>bit(String(p.gate),acc,next),values[0]!)};
  }
  case 'text-bow':{
   const words=String(p.document).split(',');
   if(p.mode==='target-count')return {kind:'integer',value:words.filter(word=>word===String(p.target)).length};
   const vocabulary=String(p.vocabulary).split(',');
   return {kind:'vector',values:vocabulary.map(word=>p.mode==='presence-vector'?Number(words.includes(word)):words.filter(value=>value===word).length)};
  }
  case 'text-similarity':case 'text-classification':{
   const q=parsed<number[]>(item,'query'),a=parsed<number[]>(item,'referenceA'),b=parsed<number[]>(item,'referenceB'),metric=String(p.metric);
   let aWins:boolean;
   if(metric==='euclidean'){
    const distance2=(x:number[])=>x.reduce((sum,v,i)=>sum+(v-q[i]!)**2,0);
    aWins=distance2(a)<distance2(b);
   }else if(metric==='jaccard'){
    const counts=(x:number[])=>({intersection:x.reduce((s,v,i)=>s+Number(v===1&&q[i]===1),0),union:x.reduce((s,v,i)=>s+Number(v===1||q[i]===1),0)});
    const x=counts(a),y=counts(b);aWins=x.intersection*y.union>y.intersection*x.union;
   }else{
    const counts=(x:number[])=>({dot:x.reduce((s,v,i)=>s+v*q[i]!,0),norm:x.reduce((s,v)=>s+v*v,0)});
    const x=counts(a),y=counts(b);aWins=x.dot*x.dot*y.norm>y.dot*y.dot*x.norm;
   }
   return {kind:'integer',value:aWins?0:1};
  }
  case 'image-matrix':return {kind:'vector',values:parsed<{pixels:number[]}>(item,'image').pixels};
  case 'image-transform':{
   const image=parsed<{rows:number;columns:number;pixels:number[]}>(item,'image');
   if(p.operation==='transpose'){
    const values:number[]=[];for(let col=0;col<image.columns;col++)for(let row=0;row<image.rows;row++)values.push(image.pixels[row*image.columns+col]!);
    return {kind:'vector',values};
   }
   const delta=Number(p.delta);return {kind:'vector',values:image.pixels.map(value=>Math.max(0,Math.min(3,value+delta)))};
  }
  case 'image-classification':{
   const query=parsed<number[]>(item,'query'),prototypes=['prototypeA','prototypeB','prototypeC'].filter(key=>p[key]!==undefined).map(key=>parsed<number[]>(item,key));
   const distances=prototypes.map(values=>values.reduce((sum,value,index)=>sum+Number(value!==query[index]),0));
   return {kind:'integer',value:distances.indexOf(Math.min(...distances))};
  }
  case 'relative-frequency-probability':case 'relative-frequency-interpretation':return {kind:'vector',values:[Number(p.countA),Number(p.totalA)]};
  case 'relative-frequency-comparison':return {kind:'integer',value:Number(p.countA)*Number(p.totalB)>Number(p.countB)*Number(p.totalA)?0:1};
  case 'prediction-trendline':return {kind:'integer',value:p.mode==='infer-x'?(Number(p.knownY)-Number(p.intercept))/Number(p.slope):Number(p.slope)*Number(p.predictX)+Number(p.intercept)};
  case 'loss-calculation':{
   const xs=parsed<number[]>(item,'xs'),ys=parsed<number[]>(item,'ys'),slope=Number(p.slope);
   return {kind:'integer',value:xs.reduce((sum,x,index)=>sum+(ys[index]!-slope*x)**2,0)};
  }
  case 'loss-minimum':{
   if(p.form==='vertex')return {kind:'vector',values:[Number(p.target),Number(p.minimum)]};
   const a=Number(p.quadratic),b=Number(p.linear),c=Number(p.constant),x=-b/(2*a);
   return {kind:'vector',values:[x,a*x*x+b*x+c]};
  }
  case 'gradient-descent':{
   const target=Number(p.target),rate=Number(p.rateNumerator),denominator=Number(p.rateDenominator);
   if(p.mode==='infer-initial')return {kind:'integer',value:(Number(p.postStep)*denominator-2*rate*target)/(denominator-2*rate)};
   const initial=Number(p.initial),next=initial-(rate/denominator)*2*(initial-target);
   return {kind:'vector',values:[next,(next-target)**2+Number(p.constant)]};
  }
 }
}
function answerEqual(a:AnswerSpec,b:AnswerSpec):boolean{return a.kind===b.kind&&(a.kind==='integer'&&b.kind==='integer'?a.value===b.value:a.kind==='vector'&&b.kind==='vector'?a.values.length===b.values.length&&a.values.every((value,index)=>value===b.values[index]):a.kind==='rational'&&b.kind==='rational'?a.numerator===b.numerator&&a.denominator===b.denominator:false);}
function correctChoiceCount(item:GeneratedItem,answer:AnswerSpec):number{
 if(answer.kind==='integer'&&['text-similarity','text-classification','image-classification','relative-frequency-comparison'].includes(item.topic))return item.choices.filter(choice=>choice.id===String.fromCharCode(65+answer.value)).length;
 const text=item.topic.startsWith('relative-frequency-')&&answer.kind==='vector'?`${answer.values[0]}/${answer.values[1]}`:answer.kind==='integer'?String(answer.value):answer.kind==='vector'?`(${answer.values.join(', ')})`:`${answer.numerator}/${answer.denominator}`;
 return item.choices.filter(choice=>choice.text===text).length;
}
function quantile(sorted:readonly number[],q:number):number{return sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*q))]??0;}
function stats(values:readonly number[]){const sorted=[...values].sort((a,b)=>a-b);return {mean:Number((values.reduce((sum,v)=>sum+v,0)/Math.max(1,values.length)).toFixed(6)),p50:Number(quantile(sorted,.5).toFixed(6)),p95:Number(quantile(sorted,.95).toFixed(6)),p99:Number(quantile(sorted,.99).toFixed(6))};}
function serialize(item:GeneratedItem){return {topic:item.topic,difficulty:item.difficulty,assessedDifficulty:item.assessedDifficulty,difficultyMetrics:item.difficultyMetrics,structureId:item.structureId,prompt:item.prompt,choices:item.choices,answer:item.answer,rationale:item.rationale,visuals:item.visuals??[],parameters:item.parameters,fingerprint:item.fingerprint,curriculumRefs:item.curriculumRefs};}
function answerDisplay(item:GeneratedItem):string{
 const answer=item.answer;
 if(answer.kind==='integer'&&['text-similarity','text-classification','image-classification','relative-frequency-comparison'].includes(item.topic))return item.choices.find(choice=>choice.id===String.fromCharCode(65+answer.value))?.text??String(answer.value);
 if(answer.kind==='integer')return String(answer.value);
 if(answer.kind==='vector'&&item.topic.startsWith('relative-frequency-'))return `${answer.values[0]}/${answer.values[1]}`;
 if(answer.kind==='vector')return `(${answer.values.join(', ')})`;
 return `${answer.numerator}/${answer.denominator}`;
}
function visualDescriptions(item:GeneratedItem):string[]{return (item.visuals??[]).map(visual=>{
 if(visual.type==='pixel-grid'){const rows=Array.from({length:visual.rows},(_,row)=>visual.pixels.slice(row*visual.columns,(row+1)*visual.columns).join(' '));return `${visual.palette} 픽셀 ${visual.rows}×${visual.columns}: ${rows.join(' / ')} (범위 ${visual.minimum}~${visual.maximum})`;}
 if(visual.type==='frequency-table')return `빈도표 ${visual.headers.join(' | ')}; ${visual.rows.map(row=>row.join(' | ')).join(' / ')}`;
 if(visual.type==='scatter-plot')return `산점도 (${visual.points.map(point=>point.join(',')).join(') (')}); 추세선 y=${visual.trendLine.slope}x+${visual.trendLine.intercept}${visual.predictionX===undefined?'':`; x=${visual.predictionX} 예측 표시`}`;
 return `함수 그래프 y=${visual.coefficients.quadratic}x²+(${visual.coefficients.linear})x+(${visual.coefficients.constant}), 구간 ${visual.domain.join('~')}${visual.markedX===undefined?'':`, x=${visual.markedX} 표시`}`;
});}
const nodeOutput:string[]=[JSON.stringify({recordType:'metadata',phase:'4',measurement:'node',date:new Date().toISOString(),node:process.version,platform:process.platform,arch:process.arch,cpu:cpus()[0]?.model??'unknown',logicalCpus:cpus().length,totalMemoryBytes:totalmem(),trialsPerCohort:trials,replicates,warmup,batchSize,latencyDefinition:'each latency sample is generation wall time of 100 consecutive independent requests divided by 100; 100 samples per cohort, chosen to avoid browser timer quantization',seedPattern:'phase4-node-r{replicate}-{topic}-{difficulty}-{itemIndex}',oracle:'scripts/phase4-evaluation.ts:oracle (manual per-template formulas; does not call Template.solve or Template.validate)',fingerprintRule:'GeneratedItem.fingerprint emitted by existing engine; historical comparisons use only phase-2f version 4 fingerprint cohorts where available.'})];
if(!process.argv.includes('--teacher-only')){
for(let replicate=1;replicate<=replicates;replicate++)for(const topic of topics)for(const difficulty of difficulties){
 for(let i=0;i<warmup;i++)generate({topic,difficulty,count:1,format:'선택',seed:`phase4-warmup-${replicate}-${topic}-${difficulty}-${i}`},phase2eTemplates);
 if(typeof global.gc==='function')global.gc();
 const heapBefore=process.memoryUsage().heapUsed,rssBefore=process.memoryUsage().rss,times:number[]=[],fingerprintHash=createHash('sha256'),fingerprints=new Set<string>(),assessed:Record<string,number>={},difficultyScores:number[]=[],loads:number[]=[],steps:number[]=[],conditions:number[]=[];
 let generated=0,requestFailures=0,oracleFailures=0,choiceFailures=0,duplicateCount=0;const errors:string[]=[];
 let generationElapsed=0;const start=performance.now();
 for(let offset=0;offset<trials;offset+=batchSize){
  const batch:GeneratedItem[]=[],batchStart=performance.now();
  for(let j=0;j<batchSize;j++){
   const i=offset+j;
   try{batch.push(generate({topic,difficulty,count:1,format:'선택',seed:`phase4-node-r${replicate}-${topic}-${difficulty}-${i}`},phase2eTemplates)[0]!);generated++;}
   catch(error){requestFailures++;if(errors.length<3)errors.push(String(error));}
  }
  const batchElapsed=performance.now()-batchStart;generationElapsed+=batchElapsed;times.push(batchElapsed/batchSize);
  for(const item of batch){fingerprintHash.update(`${item.fingerprint}\n`);
   if(fingerprints.has(item.fingerprint))duplicateCount++;else fingerprints.add(item.fingerprint);
   try{if(!answerEqual(oracle(item),item.answer))oracleFailures++;}catch(error){oracleFailures++;if(errors.length<3)errors.push(`oracle: ${String(error)}`);}
   if(new Set(item.choices.map(value=>value.text)).size!==item.choices.length||correctChoiceCount(item,oracle(item))!==1)choiceFailures++;
   assessed[item.assessedDifficulty]=(assessed[item.assessedDifficulty]??0)+1;
   const m=item.difficultyMetrics;loads.push(m.calculationLoad);steps.push(m.reasoningSteps);conditions.push(m.conditionComplexity);difficultyScores.push(m.calculationLoad*2+m.reasoningSteps*2+m.conditionComplexity*3);
  }
 }
 const elapsed=performance.now()-start;if(typeof global.gc==='function')global.gc();const memoryAfter=process.memoryUsage();
 nodeOutput.push(JSON.stringify({recordType:'cohort',measurement:'node',replicate,topic,difficulty,requested:trials,generated,uniqueFingerprints:fingerprints.size,duplicates:duplicateCount,duplicateRate:generated?Number((duplicateCount/generated).toFixed(8)):0,requestFailures,oracleFailures,choiceFailures,generationElapsedMs:Number(generationElapsed.toFixed(3)),elapsedMs:Number(elapsed.toFixed(3)),throughputPerSecond:Number((generated/(generationElapsed/1000)).toFixed(2)),pipelineThroughputPerSecond:Number((generated/(elapsed/1000)).toFixed(2)),latencyDefinition:`${batchSize}-request batch mean`,latencyMs:stats(times),fingerprintSequenceSha256:fingerprintHash.digest('hex'),assessedDifficultyCounts:assessed,difficultyScore:stats(difficultyScores),calculationLoad:stats(loads),reasoningSteps:stats(steps),conditionComplexity:stats(conditions),heapBeforeBytes:heapBefore,heapAfterBytes:memoryAfter.heapUsed,heapDeltaBytes:memoryAfter.heapUsed-heapBefore,rssBeforeBytes:rssBefore,rssAfterBytes:memoryAfter.rss,errors}));
}
writeFileSync(join(experimentDir,'phase-4-node.jsonl'),`${nodeOutput.join('\n')}\n`,'utf8');
}

const reviewRows:ReturnType<typeof serialize>[]=[];const reviewMarkdown:string[]=[
 '# MathForge 교사 검토용 문항 표본 및 평가 양식','',
 '작성일: 2026-12-14  ','목적: 문항의 수학적 정확성, 표현 명료성, 성취기준 적합성, 난이도 및 오답 선택지를 교사가 직접 검토하기 위한 자료.','',
 '> 아래 평정은 교사가 작성할 빈 양식이다. 이 프로젝트는 교사 검토나 학생 사용 결과를 수행하지 않았으며, 빈 점수는 결과가 아니다. 요청 난이도와 내부 추정 난이도는 교육적으로 검증된 척도가 아니다.','',
 '## 검토자 정보','',
 '- 검토자(선택): ____________________','- 검토 날짜: ____________________','- 대상 학년/수업 맥락: ____________________','',
 '## 평정 기준','',
 '| 항목 | 1점 | 3점 | 5점 |',
 '|---|---|---|---|',
 '| 수학적 정확성 | 답/풀이에 오류 또는 모호성 | 경미한 수정 후 사용 가능 | 답·풀이가 명확히 정확 |',
 '| 표현 명료성 | 조건을 해석하기 어려움 | 일부 표현을 다듬을 필요 | 학생이 독립적으로 해석 가능 |',
 '| 교육과정 적합성 | 기준 범위와 맞지 않음 | 범위 일부만 맞음/검토 필요 | 명시된 성취기준 요소와 부합 |',
 '| 체감 난이도 적합성 | 요청 단계와 크게 다름 | 다소 쉽거나 어려움 | 해당 수업 단계에 적절 |',
 '| 오답 선택지 품질 | 중복/무의미/정답 유도 | 일부 오답만 진단 가치 | 흔한 오개념을 구분할 가능성 |',
 '| 시각 자료 일관성 | 문항 조건과 불일치 | 작은 해석 개선 필요 | 조건·자료·정답이 일관됨 |','',
 '각 문항의 모든 항목을 1~5점으로 기입하고 근거를 메모해 주세요. 2점과 4점은 중간 평정입니다.','',
 '## 표본 문항','',
 '표본은 고정 Seed로 템플릿마다 입문·기본·도전 각 1개씩 생성한 42문항이다. 아래 답과 해설은 검토용 정답 키이며, 학생용 자료로 배포하기 전에 제거해야 한다. 자료 원본과 파라미터는 [phase-4-teacher-samples.jsonl](experiments/phase-4-teacher-samples.jsonl)에 보존한다.',''
];
for(const topic of topics){
 for(const difficulty of ['입문','기본','도전'] as const){
  const item=generate({topic,difficulty,count:1,format:'선택',seed:`phase4-teacher-${topic}-${difficulty}`},phase2eTemplates)[0]!;
  const independentlyCalculated=oracle(item);
  if(!answerEqual(independentlyCalculated,item.answer)||new Set(item.choices.map(choice=>choice.text)).size!==item.choices.length||correctChoiceCount(item,independentlyCalculated)!==1)throw new Error(`교사 검토 표본 오라클 검사 실패: ${topic}/${difficulty}`);
  const row=serialize(item);reviewRows.push(row);
  reviewMarkdown.push(`### ${topic} · ${difficulty} (표본 ${reviewRows.length})`,'',`- 성취기준: ${item.curriculumRefs.join(', ')}`,'- 문항:',...item.prompt.map(block=>block.type==='text'?`  - ${block.value}`:block.type==='math'?`  - 수식: \`${block.latex}\``:`  - 표: ${block.rows.map(row=>row.join(' | ')).join(' / ')}`),`- 선택지: ${item.choices.map(choice=>`${choice.id}. ${choice.text}`).join(' · ')}`,`- 시각 자료: ${visualDescriptions(item).join(' · ')||'없음'}`,`- 정답 키: ${answerDisplay(item)}`,`- 생성기 단계별 해설: ${item.rationale.map((step,index)=>`${index+1}) ${step.text}`).join(' / ')}`,`- 내부 난이도 추정: ${item.assessedDifficulty}/5; 지표 계산량 ${item.difficultyMetrics.calculationLoad}, 추론 단계 ${item.difficultyMetrics.reasoningSteps}, 조건 복잡도 ${item.difficultyMetrics.conditionComplexity}`,'','| 정확성 | 명료성 | 교육과정 적합성 | 체감 난이도 | 오답 선택지 | 시각 자료 | 검토 메모 |','|---:|---:|---:|---:|---:|---:|---|','| ___/5 | ___/5 | ___/5 | ___/5 | ___/5 | ___/5 |  |','');
 }
}
writeFileSync(join(experimentDir,'phase-4-teacher-samples.jsonl'),`${reviewRows.map(value=>JSON.stringify(value)).join('\n')}\n`,'utf8');
writeFileSync(join(root,'docs','teacher-review.md'),`${reviewMarkdown.join('\n')}\n`,'utf8');
console.log(JSON.stringify({nodeCohorts:process.argv.includes('--teacher-only')?0:replicates*topics.length*difficulties.length,requests:process.argv.includes('--teacher-only')?0:replicates*topics.length*difficulties.length*trials,rawFile:join(experimentDir,'phase-4-node.jsonl'),teacherSamples:reviewRows.length,teacherRaw:join(experimentDir,'phase-4-teacher-samples.jsonl'),teacherForm:join(root,'docs','teacher-review.md')}));
