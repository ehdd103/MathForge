import {phase2eTemplates} from '../subjects/ai-math/index.js';
import type {GeneratedItem, GenerationRequest} from '../domain/model.js';
import {generate as generateWithRegistry} from './engine.js';

export {GenerationError, generate, measureDifficulty, semanticFingerprint, validateCandidate} from './engine.js';
export type {GenerationErrorCode} from './engine.js';
export type {Template} from './template.js';
export type {AnswerSpec, Candidate, Difficulty, DifficultyMetrics, GeneratedItem, GenerationRequest, ItemFormat, TopicId, ValidationIssue} from '../domain/model.js';
export const aiMathTemplateRegistry=phase2eTemplates;
/** Phase 3 UI entry point. Uses the versioned default registry and preserves bounded generation semantics. */
export function generateMathItems(request:GenerationRequest,maxAttempts=128):GeneratedItem[]{return generateWithRegistry(request,aiMathTemplateRegistry,maxAttempts);}
