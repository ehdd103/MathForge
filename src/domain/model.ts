import type {VisualSpec} from './visual.js';
/** 요청 난이도. '기본'은 기존 호출과의 호환을 위한 3단계 이름이다. */
export type Difficulty = '입문' | '기초' | '기본' | '심화' | '도전';
export type DifficultyMetrics = Readonly<{calculationLoad:number;reasoningSteps:number;conditionComplexity:number}>;
export const difficultyLevel=(difficulty:Difficulty):1|2|3|4|5=>({입문:1,기초:2,기본:3,심화:4,도전:5})[difficulty] as 1|2|3|4|5;
export function scoreDifficulty(metrics:DifficultyMetrics):number{return metrics.calculationLoad*2+metrics.reasoningSteps*2+metrics.conditionComplexity*3;}
export function classifyDifficulty(metrics:DifficultyMetrics):1|2|3|4|5{const score=scoreDifficulty(metrics);return score<=7?1:score<=13?2:score<=20?3:score<=28?4:5;}
export type ItemFormat = '단답' | '선택';
export type TopicId = 'logic-truth-table' | 'text-bow' | 'text-similarity' | 'text-classification' | 'image-matrix' | 'image-transform' | 'image-classification' | 'relative-frequency-probability' | 'relative-frequency-interpretation' | 'relative-frequency-comparison' | 'prediction-trendline' | 'loss-calculation' | 'loss-minimum' | 'gradient-descent';
export type ContentBlock = { type:'text'; value:string } | { type:'math'; latex:string } | { type:'table'; rows:readonly (readonly string[])[] };
export type Choice = Readonly<{id:string; text:string}>;
export type AnswerSpec = Readonly<{kind:'integer'; value:number}> | Readonly<{kind:'vector'; values:readonly number[]}> | Readonly<{kind:'rational'; numerator:number; denominator:number}>;
export type ExplanationStep = Readonly<{text:string}>;
export type ValidationIssue = Readonly<{code:string; message:string}>;

export type GeneratedItem = Readonly<{id:string;templateId:string;templateVersion:number;curriculumRefs:readonly string[];topic:TopicId;difficulty:Difficulty;assessedDifficulty:1|2|3|4|5;difficultyMetrics:DifficultyMetrics;structureId:string;prompt:readonly ContentBlock[];choices:readonly Choice[];visuals?:readonly VisualSpec[];answer:AnswerSpec;rationale:readonly ExplanationStep[];parameters:Readonly<Record<string,string|number|boolean>>;seed:string;fingerprint:string}>;
export type GenerationRequest = Readonly<{topic:TopicId;difficulty:Difficulty;count:number;format:ItemFormat;seed:string}>;
export type Candidate = Readonly<{prompt:readonly ContentBlock[];choices:readonly Choice[];visuals?:readonly VisualSpec[];answer:AnswerSpec;rationale:readonly ExplanationStep[];parameters:Readonly<Record<string,string|number|boolean>>;structureId:string}>;







