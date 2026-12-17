import type {Difficulty,GeneratedItem} from './model.js';

export type ResponseMode='선택형'|'단답형';
export type GradeStatus='correct'|'incorrect'|'unanswered';
export type AttemptItem=Readonly<{item:GeneratedItem;response:string|null;status:GradeStatus;correctAnswer:string}>;
export type AttemptRecord=Readonly<{id:string;submittedAt:number;seed:string;difficulty:Difficulty;responseMode:ResponseMode;items:readonly AttemptItem[];score:Readonly<{total:number;correct:number;incorrect:number;unanswered:number}>}>;
