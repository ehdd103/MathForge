import type {VisualSpec} from '../domain/visual.js';

const W=360,H=220,P={left:42,right:14,top:14,bottom:32};
const point=(x:number,y:number,minX:number,maxX:number,minY:number,maxY:number)=>({x:P.left+(x-minX)/(maxX-minX||1)*(W-P.left-P.right),y:H-P.bottom-(y-minY)/(maxY-minY||1)*(H-P.top-P.bottom)});
const ticks=(min:number,max:number,count=5)=>{const rough=(max-min)/count,magnitude=10**Math.floor(Math.log10(rough||1)),fraction=rough/magnitude,step=(fraction<=1?1:fraction<=2?2:fraction<=5?5:10)*magnitude,start=Math.ceil((min-1e-9)/step)*step;return Array.from({length:count+3},(_,i)=>Number((start+i*step).toPrecision(12))).filter(value=>value<=max+1e-9);};
const label=(v:number)=>Number.isInteger(v)?String(v):Number(v.toFixed(1)).toString();
function Axes({minX,maxX,minY,maxY}:{minX:number;maxX:number;minY:number;maxY:number}){
 const xTicks=ticks(minX,maxX),yTicks=ticks(minY,maxY),zeroX=Math.max(minX,Math.min(maxX,0)),zeroY=Math.max(minY,Math.min(maxY,0)),origin=point(zeroX,zeroY,minX,maxX,minY,maxY);
 return <g aria-hidden="true">{xTicks.map(x=>{const p=point(x,zeroY,minX,maxX,minY,maxY);return <g key={`x${x}`}><line x1={p.x} y1={P.top} x2={p.x} y2={H-P.bottom} className="chart-grid"/><text x={p.x} y={H-P.bottom+15} textAnchor="middle" className="chart-label">{label(x)}</text></g>;})}{yTicks.map(y=>{const p=point(zeroX,y,minX,maxX,minY,maxY);return <g key={`y${y}`}><line x1={P.left} y1={p.y} x2={W-P.right} y2={p.y} className="chart-grid"/><text x={P.left-7} y={p.y+3} textAnchor="end" className="chart-label">{label(y)}</text></g>;})}<line x1={P.left} y1={origin.y} x2={W-P.right} y2={origin.y} className="chart-axis"/><line x1={origin.x} y1={P.top} x2={origin.x} y2={H-P.bottom} className="chart-axis"/><text x={W-P.right} y={H-5} textAnchor="end" className="chart-label">x</text><text x="8" y={P.top+3} className="chart-label">y</text></g>;
}
function PixelGrid({visual}:Readonly<{visual:Extract<VisualSpec,{type:'pixel-grid'}>}>){
 const cell=36,width=visual.columns*cell,height=visual.rows*cell,range=visual.maximum-visual.minimum||1;
 return <svg className="pixel-grid" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${visual.rows}행 ${visual.columns}열 ${visual.palette==='binary'?'흑백':'회색조'} 픽셀 행렬`}>
  {visual.pixels.map((value,index)=>{const row=Math.floor(index/visual.columns),column=index%visual.columns,ratio=Math.max(0,Math.min(1,(value-visual.minimum)/range)),tone=Math.round(244-ratio*166),shade=visual.palette==='binary'?(value?'#26364d':'#ffffff'):`rgb(${tone},${tone},${tone})`,textColor=visual.palette==='binary'?(value?'#ffffff':'#172033'):(ratio>.68?'#ffffff':'#172033');return <g key={`${row}-${column}`}><rect x={column*cell+1} y={row*cell+1} width={cell-2} height={cell-2} fill={shade} stroke="var(--line)"/><text x={column*cell+cell/2} y={row*cell+cell/2+4} textAnchor="middle" fontSize="12" fill={textColor}>{value}</text></g>;})}
 </svg>;
}
function FrequencyTable({visual}:Readonly<{visual:Extract<VisualSpec,{type:'frequency-table'}>}>){
 return <div className="visual-table-wrap"><table className="visual-table"><caption className="sr-only">상대도수 자료 표</caption><thead><tr>{visual.headers.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{visual.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=>j===0?<th key={`${i}-${j}`} scope="row">{cell}</th>:<td key={`${i}-${j}`}>{cell}</td>)}</tr>)}</tbody></table></div>;
}
function ScatterPlot({visual}:Readonly<{visual:Extract<VisualSpec,{type:'scatter-plot'}>}>){
 const xs=visual.points.map(p=>p[0]),ys=visual.points.map(p=>p[1]),dataMinX=Math.min(...xs),dataMaxX=Math.max(...xs),spanX=dataMaxX-dataMinX||1,minX=Math.min(dataMinX,...(visual.predictionX===undefined?[]:[visual.predictionX])),maxX=Math.max(dataMaxX,...(visual.predictionX===undefined?[]:[visual.predictionX])),lineValues=[visual.trendLine.slope*minX+visual.trendLine.intercept,visual.trendLine.slope*maxX+visual.trendLine.intercept],minY=Math.min(...ys,...lineValues),maxY=Math.max(...ys,...lineValues),pad=(maxY-minY||1)*.15,loY=minY-pad,hiY=maxY+pad;
 const safeMinX=minX===maxX?minX-spanX*.1:minX,safeMaxX=minX===maxX?maxX+spanX*.1:maxX;
 const xy=(x:number,y:number)=>point(x,y,safeMinX,safeMaxX,loY,hiY),start=xy(minX,lineValues[0]!),end=xy(maxX,lineValues[1]!);
 return <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="산점도와 추세선. 점은 관측 자료이며 선은 제시된 추세선입니다."><Axes minX={safeMinX} maxX={safeMaxX} minY={loY} maxY={hiY}/><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} className="chart-line"/>{visual.points.map(([x,y],i)=>{const pos=xy(x,y);return <circle key={i} cx={pos.x} cy={pos.y} r="5" className="chart-dot"><title>자료 ({x}, {y})</title></circle>;})}<g className="chart-legend" aria-hidden="true"><circle cx={W-104} cy={P.top+5} r="4" className="chart-dot"/><text x={W-96} y={P.top+8} className="chart-label">자료</text><line x1={W-65} y1={P.top+5} x2={W-53} y2={P.top+5} className="chart-line"/><text x={W-49} y={P.top+8} className="chart-label">추세선</text></g></svg>;
}
function FunctionGraph({visual}:Readonly<{visual:Extract<VisualSpec,{type:'function-graph'}>}>){
 const [minX,maxX]=visual.domain,coefficients=visual.coefficients,samples=Array.from({length:81},(_,i)=>minX+(maxX-minX)*i/80),values=samples.map(x=>coefficients.quadratic*x*x+coefficients.linear*x+coefficients.constant),minY=Math.min(0,...values),maxY=Math.max(0,...values),pad=(maxY-minY||1)*.12,loY=minY-pad,hiY=maxY+pad,coords=samples.map((x,i)=>point(x,values[i]!,minX,maxX,loY,hiY)),path=coords.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
 return <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="이차 손실 함수 그래프"><Axes minX={minX} maxX={maxX} minY={loY} maxY={hiY}/><path d={path} className="chart-line" fill="none"/></svg>;
}
export default function VisualRenderer({visual}:{visual:VisualSpec}){
 switch(visual.type){case 'pixel-grid':return <PixelGrid visual={visual}/>;case 'frequency-table':return <FrequencyTable visual={visual}/>;case 'scatter-plot':return <ScatterPlot visual={visual}/>;case 'function-graph':return <FunctionGraph visual={visual}/>;}
}
