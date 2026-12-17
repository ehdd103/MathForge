import type {Candidate, Difficulty, TopicId, ValidationIssue} from '../domain/model.js';
import {SeededRandom} from './rng.js';
export type Template = Readonly<{id:string;version:number;topic:TopicId;curriculumRefs:readonly string[];maxUniqueItems?(difficulty:Difficulty):number;generate(rng:SeededRandom,difficulty:Difficulty):Candidate;solve(parameters:Candidate['parameters']):Candidate['answer'];validate(candidate:Candidate):readonly ValidationIssue[]}>;
