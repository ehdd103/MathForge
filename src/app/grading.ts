import type {GeneratedItem} from '../domain/model.js';
import type {AttemptRecord,GradeStatus,ResponseMode} from '../domain/study.js';

export type GradedAnswer=Readonly<{status:GradeStatus;correctAnswer:string}>;
const categoricalTopics=new Set<GeneratedItem['topic']>(['text-similarity','text-classification','image-classification','relative-frequency-comparison']);
const relativeFrequencyTopics=new Set<GeneratedItem['topic']>(['relative-frequency-probability','relative-frequency-interpretation']);
const numericPattern=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
const closeEnough=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));
function parseDecimal(value:string):number|null{const text=value.trim();if(text.length===0||text.length>48||!numericPattern.test(text))return null;const number=Number(text);return Number.isFinite(number)?number:null;}
function parseScalar(value:string):number|null{
 const text=value.trim();if(text.length===0||text.length>96)return null;
 const fraction=text.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*\/\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))$/);
 if(fraction){const numerator=parseDecimal(fraction[1]!),denominator=parseDecimal(fraction[2]!);return numerator===null||denominator===null||denominator===0?null:numerator/denominator;}
 return parseDecimal(text);
}
function parseVector(value:string,length:number):number[]|null{
 let text=value.trim();if(text.length===0||text.length>512)return null;
 if((text.startsWith('(')&&text.endsWith(')'))||(text.startsWith('[')&&text.endsWith(']')))text=text.slice(1,-1).trim();
 else if(/[()[\]]/.test(text))return null;
 const parts=text.split(/\s*[,;]\s*/);if(parts.length!==length)return null;
 const values=parts.map(parseScalar);return values.some(value=>value===null)?null:values as number[];
}
const isCategorical=(item:GeneratedItem)=>categoricalTopics.has(item.topic)&&item.answer.kind==='integer';
function correctChoice(item:GeneratedItem){
 const answer=item.answer;
 if(answer.kind==='integer'&&isCategorical(item))return item.choices.find(choice=>choice.id===String.fromCharCode(65+answer.value));
 const target=answer.kind==='integer'?String(answer.value):answer.kind==='rational'?`${answer.numerator}/${answer.denominator}`:relativeFrequencyTopics.has(item.topic)&&answer.values.length===2?`${answer.values[0]}/${answer.values[1]}`:`(${answer.values.join(', ')})`;
 return item.choices.find(choice=>choice.text===target);
}
function categoricalMatch(item:GeneratedItem,response:string):boolean{
 const expected=correctChoice(item);if(!expected)return false;
 const normalized=response.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('ko-KR');
 return [expected.id,expected.text].some(value=>normalized===value.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('ko-KR'));
}
export function formatCorrectAnswer(item:GeneratedItem):string{
 if(isCategorical(item))return correctChoice(item)?.text??'정답 선택지 없음';
 if(item.answer.kind==='integer')return String(item.answer.value);
 if(item.answer.kind==='rational')return `${item.answer.numerator}/${item.answer.denominator}`;
 if(relativeFrequencyTopics.has(item.topic)&&item.answer.values.length===2){const [numerator,denominator]=item.answer.values;return `${numerator}/${denominator} (${denominator===0?'정의되지 않음':Number((numerator!/denominator!).toFixed(6)).toString()})`;}
 return `(${item.answer.values.join(', ')})`;
}
export function gradeResponse(item:GeneratedItem,response:string,responseMode:'선택형'|'단답형'):GradedAnswer{
 const correctAnswer=formatCorrectAnswer(item),input=response.trim();if(input.length===0)return {status:'unanswered',correctAnswer};
 let correct=false;
 if(isCategorical(item))correct=categoricalMatch(item,input);
 else if(responseMode==='선택형')correct=correctChoice(item)?.id===input;
 else if(item.answer.kind==='integer'){const actual=parseScalar(input);correct=actual!==null&&closeEnough(actual,item.answer.value);}
 else if(item.answer.kind==='rational'){const actual=parseScalar(input),expected=item.answer.denominator===0?NaN:item.answer.numerator/item.answer.denominator;correct=actual!==null&&closeEnough(actual,expected);}
 else if(relativeFrequencyTopics.has(item.topic)&&item.answer.values.length===2){const actual=parseScalar(input),[numerator,denominator]=item.answer.values;correct=actual!==null&&denominator!==0&&closeEnough(actual,numerator!/denominator!);}
 else{const actual=parseVector(input,item.answer.values.length);correct=actual!==null&&actual.every((value,index)=>closeEnough(value,item.answer.kind==='vector'?item.answer.values[index]!:NaN));}
 return {status:correct?'correct':'incorrect',correctAnswer};
}

export function createAttemptRecord(items:readonly GeneratedItem[],responses:Readonly<Record<string,string>>,responseMode:ResponseMode,seed:string,difficulty:GeneratedItem['difficulty'],id:string,submittedAt=Date.now()):AttemptRecord{
 const results=items.map(item=>{const response=(responses[item.fingerprint]??'').trim()||null,graded=gradeResponse(item,response??'',responseMode);return {item,response,status:graded.status,correctAnswer:graded.correctAnswer};});
 const score=results.reduce((total,result)=>{total[result.status]++;return total;},{correct:0,incorrect:0,unanswered:0});
 return {id,submittedAt,seed,difficulty,responseMode,items:results,score:{total:results.length,...score}};
}

