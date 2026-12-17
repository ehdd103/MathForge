export type PixelGridVisual = Readonly<{type:'pixel-grid';rows:number;columns:number;pixels:readonly number[];minimum:number;maximum:number;palette:'binary'|'grayscale'}>;
export type FrequencyTableVisual = Readonly<{type:'frequency-table';headers:readonly string[];rows:readonly (readonly string[])[];totals:readonly number[]}>;
export type ScatterPlotVisual = Readonly<{type:'scatter-plot';points:readonly (readonly [number,number])[];trendLine:Readonly<{slope:number;intercept:number}>;predictionX?:number}>;
export type FunctionGraphVisual = Readonly<{type:'function-graph';coefficients:Readonly<{quadratic:number;linear:number;constant:number}>;domain:readonly [number,number];markedX?:number}>;
export type VisualSpec = PixelGridVisual | FrequencyTableVisual | ScatterPlotVisual | FunctionGraphVisual;
