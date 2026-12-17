import {describe,expect,it} from 'vitest';
import type {AnswerSpec,Difficulty,GeneratedItem,TopicId} from '../src/domain/model.js';
import {createAttemptRecord,gradeResponse} from '../src/app/grading.js';

const makeItem=(topic:TopicId,answer:AnswerSpec,choices:readonly {id:string;text:string}[]=[]):GeneratedItem=>({id:'item-1',templateId:'test',templateVersion:1,curriculumRefs:['test'],topic,difficulty:'기본' as Difficulty,assessedDifficulty:3,difficultyMetrics:{calculationLoad:1,reasoningSteps:1,conditionComplexity:1},structureId:'test',prompt:[{type:'text',value:'문항'}],choices,answer,rationale:[{text:'해설'}],parameters:{},seed:'seed',fingerprint:'fingerprint'});

describe('수학 답안 채점',()=>{
 it('정수 정답에 대해 정수·동치 분수·소수를 같은 값으로 판정하고 잘못된 입력을 거부한다',()=>{
  const item=makeItem('loss-calculation',{kind:'integer',value:6});
  expect(gradeResponse(item,'6','단답형').status).toBe('correct');
  expect(gradeResponse(item,'12/2','단답형').status).toBe('correct');
  expect(gradeResponse(item,'6.0000000001','단답형').status).toBe('correct');
  for(const value of ['5','6/0','Infinity','1e3','6/2/1'])expect(gradeResponse(item,value,'단답형').status).toBe('incorrect');
  expect(gradeResponse(item,'   ','단답형').status).toBe('unanswered');
 });

 it('약분된 분수와 소수의 수학적 동치 여부를 확인한다',()=>{
  const item=makeItem('relative-frequency-probability',{kind:'rational',numerator:3,denominator:8});
  expect(gradeResponse(item,'6/16','단답형').status).toBe('correct');
  expect(gradeResponse(item,'0.375','단답형').status).toBe('correct');
  expect(gradeResponse(item,'3/0','단답형').status).toBe('incorrect');
 });

 it('벡터의 성분 수와 각 성분을 별도로 확인하며 괄호·분수 입력을 허용한다',()=>{
  const item=makeItem('image-matrix',{kind:'vector',values:[1,0,2]});
  expect(gradeResponse(item,'(1, 0, 2)','단답형').status).toBe('correct');
  expect(gradeResponse(item,'[2/2; 0.0; 4/2]','단답형').status).toBe('correct');
  expect(gradeResponse(item,'1, 0','단답형').status).toBe('incorrect');
  expect(gradeResponse(item,'1, 0, 1','단답형').status).toBe('incorrect');
 });

 it('상대도수 답은 분수 또는 같은 값의 소수로 받고 벡터 입력은 답으로 오인하지 않는다',()=>{
  const item=makeItem('relative-frequency-probability',{kind:'vector',values:[2,5]});
  expect(gradeResponse(item,'2/5','단답형').status).toBe('correct');
  expect(gradeResponse(item,'0.4','단답형').status).toBe('correct');
  expect(gradeResponse(item,'(2,5)','단답형').status).toBe('incorrect');
 });

 it('분류형은 선택지 ID 또는 선택지 이름만 정답으로 인정한다',()=>{
  const item=makeItem('text-classification',{kind:'integer',value:1},[{id:'A',text:'긍정'},{id:'B',text:'부정'}]);
  expect(gradeResponse(item,'B','단답형').status).toBe('correct');
  expect(gradeResponse(item,' 부정 ','단답형').status).toBe('correct');
  expect(gradeResponse(item,'1','단답형').status).toBe('incorrect');
  expect(gradeResponse(item,'A','선택형').status).toBe('incorrect');
  expect(gradeResponse(item,'B','선택형').status).toBe('correct');
 });

 it('수치형 객관식은 선택지 순서와 무관하게 정답의 매개변수를 기준으로 채점한다',()=>{
  const item=makeItem('loss-calculation',{kind:'integer',value:6},[{id:'A',text:'5'},{id:'B',text:'6'},{id:'C',text:'7'}]);
  expect(gradeResponse(item,'B','선택형').status).toBe('correct');
  expect(gradeResponse(item,'A','선택형').status).toBe('incorrect');
 });

 it('풀이 제출 결과에 정답·오답·미응답 점수와 문항 스냅샷을 한 번에 기록한다',()=>{
  const first=makeItem('logic-truth-table',{kind:'integer',value:1}),second=makeItem('loss-calculation',{kind:'integer',value:4},[]),items=[first,{...second,fingerprint:'fingerprint-2'}];
  const record=createAttemptRecord(items,{[first.fingerprint]:'1','fingerprint-2':'9'},'단답형','seed','기본','attempt-1',123);
  expect(record).toMatchObject({id:'attempt-1',submittedAt:123,seed:'seed',score:{total:2,correct:1,incorrect:1,unanswered:0}});
  expect(record.items.map(result=>result.status)).toEqual(['correct','incorrect']);
  const incomplete=createAttemptRecord(items,{[first.fingerprint]:'1'},'단답형','seed','기본','attempt-2',124);
  expect(incomplete.score).toEqual({total:2,correct:1,incorrect:0,unanswered:1});
  expect(incomplete.items[1]?.correctAnswer).toBe('4');
 });
});
