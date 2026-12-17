import {logicTemplate} from './logic.js';
import {bowTemplate} from './bow.js';
import {textSimilarityTemplate,textClassificationTemplate} from './textSimilarity.js';
export const aiMathTemplates=[logicTemplate,bowTemplate,textSimilarityTemplate,textClassificationTemplate] as const;

import {imageMatrixTemplate,imageTransformTemplate,imageClassificationTemplate} from './image.js';
export const allTemplates=[...aiMathTemplates,imageMatrixTemplate,imageTransformTemplate,imageClassificationTemplate] as const;

import {relativeFrequencyProbabilityTemplate,relativeFrequencyInterpretationTemplate,relativeFrequencyComparisonTemplate} from './relativeFrequency.js';
export const probabilityTemplates=[relativeFrequencyProbabilityTemplate,relativeFrequencyInterpretationTemplate,relativeFrequencyComparisonTemplate] as const;
export const phase2dTemplates=[...allTemplates,...probabilityTemplates] as const;

import {optimizationTemplates} from './predictionOptimization.js';
export const phase2eTemplates=[...phase2dTemplates,...optimizationTemplates] as const;
