import {useMemo,useState} from 'react';
import {aiMathTemplateRegistry,generateMathItems,type Difficulty,type GeneratedItem,type TopicId} from '../aig/index.js';
import type {ResponseMode} from '../domain/study.js';
import {formatCorrectAnswer} from './grading.js';
import {allocateByWeight} from './exam.js';
import {FormattedText,QuestionContent,QuestionVisuals} from './QuestionContent.js';

type ExamGroup=Readonly<{name:string;topics:readonly TopicId[]}>;
type ExamConfig=Readonly<{title:string;grade:string;className:string;number:string;name:string;count:number;difficulty:Difficulty;seed:string;responseMode:ResponseMode;columns:1|2;groups:readonly string[];weights:Readonly<Record<string,number>>}>;
type ExamPaper=Readonly<{config:ExamConfig;items:readonly GeneratedItem[]}>;
type PaperView='questions'|'answers';
const difficultyOptions:readonly Difficulty[]=['입문','기초','기본','심화','도전'];
const topicNames:Readonly<Record<TopicId,string>>={'logic-truth-table':'논리와 진리표','text-bow':'텍스트 벡터화 (BoW)','text-similarity':'텍스트 유사도','text-classification':'텍스트 분류','image-matrix':'이미지 행렬 표현','image-transform':'이미지 변환','image-classification':'해밍 거리 분류','relative-frequency-probability':'상대도수 확률','relative-frequency-interpretation':'상대도수 해석','relative-frequency-comparison':'상대도수 비교','prediction-trendline':'추세선 예측','loss-calculation':'손실 계산','loss-minimum':'손실 최솟값','gradient-descent':'경사하강법'};
const groupFor=(topic:TopicId)=>topic.startsWith('logic-')?'논리와 인공지능':topic.startsWith('text-')?'텍스트 데이터':topic.startsWith('image-')?'이미지 데이터':topic.startsWith('relative-frequency-')?'확률과 상대도수':'예측과 최적화';
const templateFor=(topic:TopicId)=>aiMathTemplateRegistry.find(template=>template.topic===topic)!;
const groups:readonly ExamGroup[]=(()=>{const map=new Map<string,TopicId[]>();for(const template of aiMathTemplateRegistry){const key=groupFor(template.topic),topics=map.get(key)??[];topics.push(template.topic);map.set(key,topics);}return [...map].map(([name,topics])=>({name,topics}));})();
const initialWeights=Object.fromEntries(groups.map(group=>[group.name,1]));

function buildExam(config:ExamConfig):GeneratedItem[]{
 const activeGroups=groups.filter(group=>config.groups.includes(group.name));if(activeGroups.length===0)throw new RangeError('출제 단원을 하나 이상 선택해 주세요.');
 if(!Number.isSafeInteger(config.count)||config.count<1||config.count>100)throw new RangeError('문항 수는 1~100 사이의 정수로 입력해 주세요.');
 if(!config.seed.trim())throw new RangeError('Seed를 입력해 주세요.');
 const capacities=activeGroups.map(group=>group.topics.reduce((sum,topic)=>sum+(templateFor(topic).maxUniqueItems?.(config.difficulty)??500),0));
 const weights=activeGroups.map(group=>config.weights[group.name]??0),groupCounts=allocateByWeight(config.count,capacities,weights),result:GeneratedItem[]=[];
 activeGroups.forEach((group,groupIndex)=>{
  const amount=groupCounts[groupIndex]??0;if(amount===0)return;
  const topicCapacities=group.topics.map(topic=>templateFor(topic).maxUniqueItems?.(config.difficulty)??500),topicCounts=allocateByWeight(amount,topicCapacities,topicCapacities.map(capacity=>capacity>0?1:0));
  group.topics.forEach((topic,topicIndex)=>{const count=topicCounts[topicIndex]??0;if(count===0)return;result.push(...generateMathItems({topic,difficulty:config.difficulty,count,format:'선택',seed:`${config.seed.trim()}::${topic}`}));});
 });
 if(result.length!==config.count)throw new Error(`엔진이 요청한 ${config.count}개와 다른 ${result.length}개 문항을 반환했습니다.`);
 if(new Set(result.map(item=>item.fingerprint)).size!==result.length)throw new Error('문항 중복이 발견되어 시험지를 만들지 않았습니다. Seed 또는 출제 조건을 바꿔 주세요.');
 return result;
}

export default function ExamPage(){
 const [title,setTitle]=useState('인공지능 수학 시험'),[grade,setGrade]=useState(''),[className,setClassName]=useState(''),[number,setNumber]=useState(''),[name,setName]=useState(''),[countText,setCountText]=useState('10'),[difficulty,setDifficulty]=useState<Difficulty>('기본'),[seed,setSeed]=useState('mathforge-exam-001'),[responseMode,setResponseMode]=useState<ResponseMode>('선택형'),[columns,setColumns]=useState<1|2>(2),[selectedGroups,setSelectedGroups]=useState<string[]>(groups.map(group=>group.name)),[weights,setWeights]=useState<Record<string,number>>(initialWeights),[paper,setPaper]=useState<ExamPaper|null>(null),[view,setView]=useState<PaperView>('questions'),[error,setError]=useState('');
 const maxCount=useMemo(()=>selectedGroups.reduce((sum,name)=>{const group=groups.find(value=>value.name===name);return sum+(group?.topics.reduce((part,topic)=>part+(templateFor(topic).maxUniqueItems?.(difficulty)??500),0)??0);},0),[selectedGroups,difficulty]);
 function currentConfig():ExamConfig{return {title:title.trim()||'인공지능 수학 시험',grade:grade.trim(),className:className.trim(),number:number.trim(),name:name.trim(),count:Number(countText),difficulty,seed:seed.trim(),responseMode,columns,groups:[...selectedGroups],weights:{...weights}};}
 function generate(config=currentConfig()){setError('');try{const items=buildExam(config);setPaper({config,items});setView('questions');setError('');}catch(cause){setPaper(null);setError(cause instanceof Error?cause.message:'시험지를 생성하지 못했습니다. 설정을 확인해 주세요.');}}
 function toggleGroup(group:string,checked:boolean){setSelectedGroups(current=>checked?[...new Set([...current,group])]:current.filter(value=>value!==group));}
 const config=paper?.config;
 return <section className="page-wrap exam-page"><div className="page-heading no-print"><div><span className="eyebrow">시험지 도구</span><h1>시험지 생성 및 인쇄</h1><p>단원 비율과 문항 조건을 정해 인쇄용 시험지를 만듭니다.</p></div></div>
  <div className="exam-builder no-print"><section className="exam-settings-card"><div className="panel-heading"><span className="panel-icon" aria-hidden="true">▤</span><div><h2>시험지 설정</h2><p>선택한 단원에 비율대로 배정하며 생성 공간이 부족하면 오류로 안내합니다.</p></div></div>
   <label className="field-label" htmlFor="exam-title">시험지 제목</label><input id="exam-title" value={title} maxLength={80} onChange={event=>setTitle(event.target.value)}/>
   <div className="exam-student-fields"><label>학년<input value={grade} maxLength={12} onChange={event=>setGrade(event.target.value)} placeholder="예: 2학년"/></label><label>반<input value={className} maxLength={12} onChange={event=>setClassName(event.target.value)} placeholder="예: 3반"/></label><label>번호<input value={number} maxLength={12} onChange={event=>setNumber(event.target.value)} placeholder="번호"/></label><label>이름<input value={name} maxLength={20} onChange={event=>setName(event.target.value)} placeholder="이름"/></label></div>
   <fieldset className="exam-groups"><legend className="field-label">단원별 출제 비율</legend>{groups.map(group=><div className="exam-group-row" key={group.name}><label><input type="checkbox" checked={selectedGroups.includes(group.name)} onChange={event=>toggleGroup(group.name,event.target.checked)}/><strong>{group.name}</strong></label><span>{group.topics.length}개 유형</span><label className="exam-weight">비율<input type="number" min="0" max="100" value={weights[group.name]??0} disabled={!selectedGroups.includes(group.name)} onChange={event=>setWeights(current=>({...current,[group.name]:Math.max(0,Math.min(100,Number(event.target.value)||0))}))}/></label></div>)}<p className="field-hint">비율은 선택된 단원 사이의 상대 가중치입니다. 각 단원 안에서는 사용 가능한 유형에 고르게 배분합니다.</p></fieldset>
   <div className="field-row exam-settings-row"><label>문항 수<input type="number" min="1" max="100" value={countText} onChange={event=>setCountText(event.target.value)}/><span className="field-hint">현재 설정 최대 {Math.min(100,maxCount)}문항</span></label><label>요청 난이도<select value={difficulty} onChange={event=>setDifficulty(event.target.value as Difficulty)}>{difficultyOptions.map(value=><option key={value}>{value}</option>)}</select></label></div>
   <fieldset className="mode-fieldset"><legend className="field-label">문항 답안 방식</legend><div className="mode-options"><label><input type="radio" checked={responseMode==='선택형'} onChange={()=>setResponseMode('선택형')}/>객관식</label><label><input type="radio" checked={responseMode==='단답형'} onChange={()=>setResponseMode('단답형')}/>지원 단답형</label></div></fieldset>
   <div className="field-row exam-settings-row"><label>Seed<input value={seed} maxLength={80} onChange={event=>setSeed(event.target.value)}/></label><label>시험지 단 수<select value={columns} onChange={event=>setColumns(Number(event.target.value) as 1|2)}><option value={1}>1단</option><option value={2}>2단</option></select></label></div>
   <div className="generation-actions"><button className="button button-primary" type="button" onClick={()=>generate()}>시험지 생성</button>{paper&&<button className="button button-quiet" type="button" onClick={()=>generate(paper.config)}>같은 Seed로 재현</button>}</div>{error&&<p className="form-error" role="alert">{error}</p>}
  </section>
  {paper&&config&&<section className="exam-preview-controls"><span className="eyebrow">인쇄 미리보기</span><div className="mode-options" role="group" aria-label="미리보기 종류"><button type="button" className={`button ${view==='questions'?'button-primary':'button-quiet'}`} onClick={()=>setView('questions')}>시험지</button><button type="button" className={`button ${view==='answers'?'button-primary':'button-quiet'}`} onClick={()=>setView('answers')}>정답·해설지</button></div><div className="exam-preview-actions"><span>{paper.items.length}문항 · Seed {config.seed}</span><button className="button button-primary" type="button" onClick={()=>window.print()}>인쇄 / PDF 저장</button></div><p>정답·해설지는 별도 미리보기에서 출력하세요. 현재 선택한 용지만 인쇄됩니다.</p></section>}</div>
  {paper&&config?<article className={`exam-paper ${view==='answers'?'answer-paper':''}`} data-testid="exam-paper" data-paper-view={view} data-columns={config.columns}>
   <header className="exam-paper-header"><div className="exam-paper-title"><h2>{config.title}</h2><p>인공지능 수학 · {config.difficulty} · {paper.items.length}문항</p></div><div className="exam-identity"><span><b>학년</b><i>{config.grade}</i></span><span><b>반</b><i>{config.className}</i></span><span><b>번호</b><i>{config.number}</i></span><span><b>이름</b><i>{config.name}</i></span></div></header>
   <p className="exam-instructions">※ 각 문항의 조건과 자료를 읽고 답하시오. 문항의 생성 Seed: {config.seed}</p>
   {view==='questions'?<div className="exam-question-list" style={{'--exam-columns':config.columns} as React.CSSProperties}>{paper.items.map((item,index)=><section className="exam-question" key={item.fingerprint} data-testid="exam-question"><div className="exam-question-heading"><strong>{index+1}.</strong><span>{topicNames[item.topic]}</span></div><div className="exam-prompt">{item.prompt.map((block,blockIndex)=><QuestionContent key={blockIndex} block={block}/>)}</div><QuestionVisuals item={item}/>{config.responseMode==='선택형'?<ol className="exam-choices" type="A">{item.choices.map(choice=><li key={choice.id}><FormattedText value={choice.text}/></li>)}</ol>:<div className="exam-answer-blank" aria-label="답안 작성란"/>}</section>)}</div>:<div className="exam-answer-list" style={{'--exam-columns':config.columns} as React.CSSProperties}>{paper.items.map((item,index)=><section className="exam-answer-item" key={item.fingerprint}><h3>{index+1}. {topicNames[item.topic]} — {formatCorrectAnswer(item)}</h3><ol>{item.rationale.map((step,stepIndex)=><li key={stepIndex}><FormattedText value={step.text}/></li>)}</ol></section>)}</div>}
   <footer className="exam-paper-footer"><span>MathForge · 규칙 기반 문항 생성</span><span>Seed: {config.seed}</span></footer>
  </article>:<div className="empty-results no-print"><span className="empty-icon" aria-hidden="true">▤</span><strong>시험지 설정 후 생성하세요.</strong><span>인쇄물에는 문항 또는 정답·해설지를 선택해 포함합니다.</span></div>}
 </section>;
}
