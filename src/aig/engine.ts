import {classifyDifficulty, type Candidate, type DifficultyMetrics, type GeneratedItem, type GenerationRequest, type ValidationIssue} from '../domain/model.js';
import type {Template} from './template.js';
import {SeededRandom} from './rng.js';

export type GenerationErrorCode='SPACE_EXHAUSTED'|'RETRIES_EXHAUSTED'|'FORMAT_UNSUPPORTED'|'INVALID_TEMPLATE_SPACE';
export class GenerationError extends Error {
 constructor(public readonly code:GenerationErrorCode,message:string){super(message);this.name='GenerationError';}
}

const canonical=(x:unknown):string=>{
 if(x===null||typeof x!=='object')return JSON.stringify(x);
 if(Array.isArray(x))return `[${x.map(canonical).join(',')}]`;
 return `{${Object.entries(x as Record<string,unknown>).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
};
function countNumbers(value:unknown):number{
 if(typeof value==='number')return 1;
 if(Array.isArray(value))return value.reduce<number>((n,x)=>n+countNumbers(x),0);
 if(value&&typeof value==='object')return Object.values(value as Record<string,unknown>).reduce<number>((n,x)=>n+countNumbers(x),0);
 if(typeof value==='string'){try{return countNumbers(JSON.parse(value) as unknown);}catch{return 0;}}
 return 0;
}
export function measureDifficulty(candidate:Candidate):DifficultyMetrics{
 const p=candidate.parameters;let operations=countNumbers(p);
 if(candidate.structureId.startsWith('truth-table'))operations=p.mode==='row-mask'?4:p.mode==='evaluate3'?3:1;
 else if(candidate.structureId.includes('hamming')){const q=JSON.parse(String(p.query)) as unknown[];operations=q.length*['prototypeA','prototypeB','prototypeC'].filter(k=>p[k]!==undefined).length;}
 else if(candidate.structureId.includes('text-similarity')||candidate.structureId.includes('text-classification'))operations=(JSON.parse(String(p.query)) as unknown[]).length;
 else if(candidate.structureId.startsWith('squared-error-loss'))operations=(JSON.parse(String(p.xs)) as unknown[]).length*2;
 else if(candidate.structureId.includes('gradient-descent'))operations=3;
 else if(candidate.structureId.includes('loss-minimum'))operations=3;
 else if(candidate.structureId.includes('trendline'))operations=String(p.mode)==='infer-x'?3:2;
 else if(p.image!==undefined){const image=JSON.parse(String(p.image)) as {pixels?:unknown[]};operations=(image.pixels?.length??1)*(p.operation==='transpose'?1:2);}
 const conditionCount=candidate.structureId.includes('hamming')?['prototypeA','prototypeB','prototypeC'].filter(k=>p[k]!==undefined).length:candidate.structureId.includes('row-mask')?2:Math.max(1,Object.keys(p).length-3);
 return {calculationLoad:Math.min(12,Math.ceil(operations/2)),reasoningSteps:candidate.rationale.length,conditionComplexity:Math.min(8,conditionCount)};
}
export function semanticFingerprint(t:Template,c:Candidate):string{
 const parameters={...c.parameters};
 if(c.structureId==='truth-table-single-row'){const inputs=[Number(parameters.a),Number(parameters.b)].sort((a,b)=>a-b);parameters.a=inputs[0]!;parameters.b=inputs[1]!;}
 else if(c.structureId==='truth-table-three-input-evaluation'){const inputs=[Number(parameters.a),Number(parameters.b),Number(parameters.c)].sort((a,b)=>a-b);parameters.a=inputs[0]!;parameters.b=inputs[1]!;parameters.c=inputs[2]!;}
 if(c.structureId.startsWith('squared-error-loss')){const xs=JSON.parse(String(parameters.xs)) as number[],ys=JSON.parse(String(parameters.ys)) as number[],pairs=xs.map((x,i)=>[x,ys[i]!] as const).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);parameters.xs=JSON.stringify(pairs.map(x=>x[0]));parameters.ys=JSON.stringify(pairs.map(x=>x[1]));}
 return canonical([t.id,t.version,c.structureId,parameters]);
}

export function validateCandidate(t:Template,c:Candidate):ValidationIssue[]{
 try{
  const issues=[...t.validate(c)];
  if(canonical(t.solve(c.parameters))!==canonical(c.answer))issues.push({code:'ANSWER_MISMATCH',message:'독립 정답 계산 결과 불일치'});
  if(c.choices.length<2)issues.push({code:'CHOICES',message:'선택지 2개 이상 필요'});
  if(new Set(c.choices.map(x=>x.text)).size!==c.choices.length)issues.push({code:'DUPLICATE_CHOICES',message:'중복 선택지'});
  return issues;
 }catch{return [{code:'VALIDATOR_EXCEPTION',message:'템플릿 검증기 또는 solver가 예외를 발생시킴'}];}
}

export function generate(r:GenerationRequest,templates:readonly Template[],maxAttempts=128):GeneratedItem[]{
 if(!Number.isInteger(r.count)||r.count<1||r.count>500)throw new RangeError('문항 수는 1~500');
 if(r.format!=='선택')throw new GenerationError('FORMAT_UNSUPPORTED','현재 등록 템플릿은 선택형만 지원합니다.');
 if(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>1000)throw new RangeError('재시도 횟수는 1~1000');
 const t=templates.find(x=>x.topic===r.topic);
 if(!t)throw new RangeError('등록되지 않은 주제');
 const capacity=t.maxUniqueItems?.(r.difficulty);
 if(capacity!==undefined){if(!Number.isInteger(capacity)||capacity<0)throw new GenerationError('INVALID_TEMPLATE_SPACE','템플릿 생성 공간 값이 유효하지 않습니다.');if(r.count>capacity)throw new GenerationError('SPACE_EXHAUSTED',`요청 ${r.count}개가 난이도별 생성 공간 ${capacity}개를 초과합니다.`);}
 const out:GeneratedItem[]=[],seen=new Set<string>();
 for(let i=0;i<r.count;i++){
  let accepted:Candidate|undefined;
  for(let attempt=0;attempt<maxAttempts&&!accepted;attempt++){
   try{
    const candidate=t.generate(new SeededRandom(`${r.seed}|${t.id}|${t.version}|${i}|${attempt}`),r.difficulty);
    if(validateCandidate(t,candidate).length)continue;
    const fingerprint=semanticFingerprint(t,candidate);
    if(!seen.has(fingerprint)){seen.add(fingerprint);accepted=candidate;}
   }catch{continue;}
  }
  if(!accepted)throw new GenerationError('RETRIES_EXHAUSTED',`문항 ${i+1} 생성이 ${maxAttempts}회 내 완료되지 않았습니다.`);
  const fingerprint=semanticFingerprint(t,accepted),difficultyMetrics=measureDifficulty(accepted);
  out.push({...accepted,id:`${t.id}-${i}`,templateId:t.id,templateVersion:t.version,curriculumRefs:t.curriculumRefs,topic:t.topic,difficulty:r.difficulty,assessedDifficulty:classifyDifficulty(difficultyMetrics),difficultyMetrics,seed:r.seed,fingerprint});
 }
 return out;
}
