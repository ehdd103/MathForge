import {describe,expect,it} from 'vitest';
import type {AnswerSpec,Difficulty,TopicId} from '../src/domain/model.js';
import {generate as generateWithTemplates,generateMathItems,validateCandidate} from '../src/aig/index.js';
import {SeededRandom} from '../src/aig/rng.js';
import {phase2eTemplates} from '../src/subjects/ai-math/index.js';

const topics:readonly TopicId[]=['logic-truth-table','text-bow','text-similarity','text-classification','image-matrix','image-transform','image-classification','relative-frequency-probability','relative-frequency-interpretation','relative-frequency-comparison','prediction-trendline','loss-calculation','loss-minimum','gradient-descent'];
const difficulties:readonly Difficulty[]=['입문','기초','기본','심화','도전'];
const refs:Readonly<Record<TopicId,readonly string[]>>={
 'logic-truth-table':['12인수01-02'],'text-bow':['12인수02-01','12인수02-02'],'text-similarity':['12인수02-03'],'text-classification':['12인수02-03'],
 'image-matrix':['12인수03-01'],'image-transform':['12인수03-02'],'image-classification':['12인수03-03'],
 'relative-frequency-probability':['12인수04-01'],'relative-frequency-interpretation':['12인수04-01'],'relative-frequency-comparison':['12인수04-01'],
 'prediction-trendline':['12인수04-02'],'loss-calculation':['12인수04-03'],'loss-minimum':['12인수04-03','12인수04-04'],'gradient-descent':['12인수04-04']
};
const parse=(p:Readonly<Record<string,string|number|boolean>>,k:string):number[]=>JSON.parse(String(p[k])) as number[];
const referenceAnswer=(topic:TopicId,p:Readonly<Record<string,string|number|boolean>>):AnswerSpec=>{
 const integer=(value:number):AnswerSpec=>({kind:'integer',value}),vector=(values:number[]):AnswerSpec=>({kind:'vector',values});
 const gate=(name:string,a:number,b:number):number=>name==='AND'?Number(a===1&&b===1):name==='OR'?Number(a===1||b===1):Number(a!==b);
 if(topic==='logic-truth-table'){
  if(p.mode==='row-mask'){const rows:[[number,number],[number,number],[number,number],[number,number]]=[[0,0],[0,1],[1,0],[1,1]],mask=rows.reduce((n,[a,b],i)=>n+gate(String(p.gate),a,b)*2**i,0);return integer(mask);}
  if(p.mode==='evaluate3')return integer(gate(String(p.gate),gate(String(p.gate),Number(p.a),Number(p.b)),Number(p.c)));
  return integer(gate(String(p.gate),Number(p.a),Number(p.b)));
 }
 if(topic==='text-bow'){const words=String(p.document).split(','),vocabulary=String(p.vocabulary).split(',');if(p.mode==='target-count')return integer(words.filter(w=>w===String(p.target)).length);return vector(vocabulary.map(w=>p.mode==='presence-vector'?Number(words.includes(w)):words.filter(x=>x===w).length));}
 if(topic==='text-similarity'||topic==='text-classification'){const q=parse(p,'query'),a=parse(p,'referenceA'),b=parse(p,'referenceB'),metric=String(p.metric);const score=(x:number[])=>{if(metric==='euclidean')return -Math.sqrt(x.reduce((n,v,i)=>n+(v-q[i]!)**2,0));if(metric==='jaccard'){const intersection=q.reduce((n,v,i)=>n+Number(v===1&&x[i]===1),0),union=q.reduce((n,v,i)=>n+Number(v===1||x[i]===1),0);return intersection/union;}const dot=q.reduce((n,v,i)=>n+v*x[i]!,0),qnorm=Math.sqrt(q.reduce((n,v)=>n+v*v,0)),xnorm=Math.sqrt(x.reduce((n,v)=>n+v*v,0));return dot/(qnorm*xnorm);};return integer(score(a)>score(b)?0:1);}
 if(topic==='image-matrix')return vector((JSON.parse(String(p.image)) as {pixels:number[]}).pixels);
 if(topic==='image-transform'){const image=JSON.parse(String(p.image)) as {rows:number;columns:number;pixels:number[]};if(p.operation==='transpose'){const out:number[]=[];for(let c=0;c<image.columns;c++)for(let r=0;r<image.rows;r++)out.push(image.pixels[r*image.columns+c]!);return vector(out);}return vector(image.pixels.map(x=>Math.max(0,Math.min(3,x+Number(p.delta)))));}
 if(topic==='image-classification'){const query=parse(p,'query'),prototypes=['prototypeA','prototypeB','prototypeC'].filter(k=>p[k]!==undefined).map(k=>parse(p,k)),distances=prototypes.map(v=>v.reduce((n,x,i)=>n+Number(x!==query[i]),0));return integer(distances.indexOf(Math.min(...distances)));}
 if(topic.startsWith('relative-frequency-')){const a=Number(p.countA),b=Number(p.countB),ta=Number(p.totalA),tb=Number(p.totalB);return p.mode==='comparison'?integer(a*tb>b*ta?0:1):vector([a,ta]);}
 if(topic==='prediction-trendline')return integer(p.mode==='infer-x'?(Number(p.knownY)-Number(p.intercept))/Number(p.slope):Number(p.slope)*Number(p.predictX)+Number(p.intercept));
 if(topic==='loss-calculation'){const xs=parse(p,'xs'),ys=parse(p,'ys');return integer(xs.reduce((n,x,i)=>n+(ys[i]!-Number(p.slope)*x)**2,0));}
 if(topic==='loss-minimum'){const a=Number(p.quadratic);if(p.form==='vertex')return vector([Number(p.target),Number(p.minimum)]);const b=Number(p.linear),c=Number(p.constant),x=-b/(2*a);return vector([x,a*x*x+b*x+c]);}
 if(topic==='gradient-descent'){const target=Number(p.target),num=Number(p.rateNumerator),den=Number(p.rateDenominator);if(p.mode==='infer-initial')return integer((Number(p.postStep)*den-2*num*target)/(den-2*num));const initial=Number(p.initial),next=initial-num/den*2*(initial-target);return vector([next,(next-target)**2+Number(p.constant)]);}
 throw new Error(`독립 계산식 누락: ${topic}`);
};
const correctChoices=(topic:TopicId,parameters:Readonly<Record<string,string|number|boolean>>,answer:AnswerSpec,choices:readonly {id:string;text:string}[])=>{
 if(answer.kind==='vector'){const text=topic.startsWith('relative-frequency-')&&parameters.mode!=='comparison'?`${answer.values[0]}/${answer.values[1]}`:`(${answer.values.join(', ')})`;return choices.filter(c=>c.text===text);}
 if(answer.kind==='rational')return [];
 const categorical=topic==='text-similarity'||topic==='text-classification'||topic==='image-classification'||topic==='relative-frequency-comparison';
 return choices.filter(c=>categorical?c.id===String.fromCharCode(65+answer.value):Number(c.text)===answer.value);
};
const checkRationale=(topic:TopicId,p:Readonly<Record<string,string|number|boolean>>,answer:AnswerSpec,rationale:readonly {text:string}[])=>{
 const text=rationale.map(s=>s.text).join(' ');
 if(topic==='logic-truth-table'&&answer.kind==='integer')expect(text).toContain(String(answer.value));
 if(topic==='text-bow'){const expected=answer.kind==='vector'?`(${answer.values.join(', ')})`:String(answer.kind==='integer'?answer.value:answer.kind==='rational'?`${answer.numerator}/${answer.denominator}`:'');expect(text).toContain(expected);}
 if(topic==='text-similarity'&&answer.kind==='integer'){const expected=`문서 ${String.fromCharCode(65+answer.value)}`;expect(text).toContain(expected);}
 if(topic==='text-classification')expect(text).toContain(answer.kind==='integer'&&answer.value===0?'긍정':'부정');
 if(topic==='image-transform'&&answer.kind==='vector')expect(text).toContain(`(${answer.values.join(', ')})`);
 if(topic==='image-classification'&&answer.kind==='integer')expect(text).toContain(`이미지 ${String.fromCharCode(65+answer.value)}`);
 if(topic==='relative-frequency-probability'||topic==='relative-frequency-interpretation')expect(text).toContain(`${p.countA}/${p.totalA}`);
 if(topic==='relative-frequency-comparison')expect(text).toContain(answer.kind==='integer'&&answer.value===0?'A가 더 크다':'B가 더 크다');
 if(topic==='prediction-trendline'&&answer.kind==='integer')expect(text).toContain(String(answer.value));
 if(topic==='loss-calculation'&&answer.kind==='integer')expect(text).toContain(String(answer.value));
 if(topic==='loss-minimum'&&answer.kind==='vector'){expect(text).toContain(String(answer.values[0]));expect(text).toContain(String(answer.values[1]));}
 if(topic==='gradient-descent'){if(answer.kind==='integer')expect(text).toContain(String(answer.value));else if(answer.kind==='vector'){expect(text).toContain(String(answer.values[0]));expect(text).toContain(String(answer.values[1]));}}
};

describe('Phase 2G AIG 통합 계약',()=>{
 it('공식 성취기준 매핑을 포함한 14개 모델이 5단계 모두 독립 오라클과 일치',()=>{
  expect(phase2eTemplates).toHaveLength(14);expect(new Set(phase2eTemplates.map(t=>t.topic)).size).toBe(14);
  for(const topic of topics){const template=phase2eTemplates.find(t=>t.topic===topic)!;expect(template.curriculumRefs).toEqual(refs[topic]);for(const difficulty of difficulties){for(let i=0;i<40;i++){const candidate=template.generate(new SeededRandom(`oracle-${topic}-${difficulty}-${i}`),difficulty),expected=referenceAnswer(topic,candidate.parameters);expect(candidate.answer).toEqual(expected);expect(correctChoices(topic,candidate.parameters,expected,candidate.choices)).toHaveLength(1);expect(validateCandidate(template,candidate)).toEqual([]);expect(candidate.prompt.length).toBeGreaterThan(0);if(topic==='text-bow'){const table=candidate.prompt.find(block=>block.type==='table');expect(table?.type).toBe('table');if(table?.type==='table')expect(table.rows.slice(1).map(row=>row[1])).toEqual(String(candidate.parameters.document).split(','));}if(topic==='logic-truth-table'&&candidate.parameters.mode==='row-mask'){const table=candidate.prompt.find(block=>block.type==='table');expect(table?.type).toBe('table');if(table?.type==='table'){expect(table.rows.slice(1).map(row=>row.slice(0,2))).toEqual([['0','0'],['0','1'],['1','0'],['1','1']]);expect(table.rows.slice(1).every(row=>row[2]==='□')).toBe(true);}}expect(candidate.rationale.length).toBeGreaterThan(0);checkRationale(topic,candidate.parameters,expected,candidate.rationale);expect(new Set(candidate.choices.map(c=>c.text)).size).toBe(candidate.choices.length);}}}
 },15_000);
 it('여러 템플릿·난이도 요청을 섞은 배치 작업은 고정 시드로 완전히 재현',()=>{
  const requests=topics.flatMap((topic,i)=>difficulties.map((difficulty,j)=>({topic,difficulty,count:1,format:'선택' as const,seed:`mixed-${i}-${j}`}))),first=requests.flatMap(r=>generateMathItems(r)),second=requests.flatMap(r=>generateMathItems(r));expect(first).toEqual(second);expect(first).toHaveLength(70);for(let i=0;i<first.length;i++){const item=first[i]!,template=phase2eTemplates.find(t=>t.topic===item.topic)!;expect(validateCandidate(template,item)).toEqual([]);expect(item.seed).toBe(requests[i]!.seed);}
 });
 it('혼합 생성 결과의 시각 자료가 입력 자료와 일치',()=>{
  for(const template of phase2eTemplates){const item=generateMathItems({topic:template.topic,difficulty:'도전',count:1,format:'선택',seed:`visual-${template.topic}`})[0]!,p=item.parameters;if(template.topic==='image-matrix'||template.topic==='image-transform'){const image=JSON.parse(String(p.image)) as {pixels:number[]};expect(item.visuals?.[0]?.type).toBe('pixel-grid');expect(item.visuals?.[0]?.type==='pixel-grid'&&item.visuals[0].pixels).toEqual(image.pixels);}if(template.topic==='relative-frequency-probability'||template.topic==='relative-frequency-interpretation'||template.topic==='relative-frequency-comparison'){const visual=item.visuals?.[0];expect(visual?.type).toBe('frequency-table');if(visual?.type==='frequency-table'){expect(visual.rows[0]?.[1]).toBe(String(p.countA));expect(visual.rows[0]?.[2]).toBe(String(p.totalA));}}if(template.topic==='prediction-trendline'){const visual=item.visuals?.[0];expect(visual?.type).toBe('scatter-plot');if(visual?.type==='scatter-plot'){expect(visual.trendLine.slope).toBe(p.slope);expect(visual.trendLine.intercept).toBe(p.intercept);}}if(template.topic==='loss-minimum'||template.topic==='gradient-descent'){expect(item.visuals?.some(v=>v.type==='function-graph')).toBe(true);}}
 });
 it('형식·공간·잘못된 입력·생성기 예외·검증기 예외를 분류하고 재시도를 제한',()=>{
  const valid={topic:'logic-truth-table' as const,difficulty:'기본' as const,count:1,format:'선택' as const,seed:'boundary'};
  expect(()=>generateMathItems({...valid,format:'단답'})).toThrowError(expect.objectContaining({code:'FORMAT_UNSUPPORTED'}));
  expect(()=>generateMathItems({...valid,count:0})).toThrow(RangeError);
  expect(()=>generateWithTemplates(valid,phase2eTemplates,0)).toThrow(RangeError);
  expect(()=>generateMathItems({...valid,count:13,difficulty:'도전'})).toThrowError(expect.objectContaining({code:'SPACE_EXHAUSTED'}));
  const base=phase2eTemplates[0]!,throwsDuringGeneration={...base,generate:()=>{throw new Error('fault injection');}};
  expect(()=>generateWithTemplates({...valid,count:2},[throwsDuringGeneration],2)).toThrowError(expect.objectContaining({code:'RETRIES_EXHAUSTED'}));
  const badValidator={...base,validate:()=>{throw new Error('fault injection');}};const candidate=base.generate(new SeededRandom('validator-fault'),'기본');expect(validateCandidate(badValidator,candidate).some(x=>x.code==='VALIDATOR_EXCEPTION')).toBe(true);expect(()=>generateWithTemplates({...valid,count:2},[badValidator],2)).toThrowError(expect.objectContaining({code:'RETRIES_EXHAUSTED'}));
 });
});
