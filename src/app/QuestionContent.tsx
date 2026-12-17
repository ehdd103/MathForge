import katex from 'katex';
import type {ContentBlock} from '../domain/model.js';
import VisualRenderer from './VisualRenderer.js';

const inlineMath=/L\([xa]\)=\d*\([xa][−+]-?\d+\)²(?:[+-]\d+)?|L\(x\)=-?\d+x²(?:[+-]\d+x)?[+-]\d+|g=2\(a[−+]-?\d+\)|y=-?\d+x(?:[+-]\d+)?|\[-?\d+(?:,\s*-?\d+)+\]|\(-?\d+,\s*-?\d+\)|\b\d+÷\d+\b/g;

export function FormattedText({value}:{value:string}){
 const parts=value.split(inlineMath),matches=value.match(inlineMath)??[];
 return <>{parts.map((part,index)=>{const expression=matches[index];if(!expression)return <span key={`text-${index}`}>{part}</span>;let latex=expression.replaceAll('−','-').replaceAll('²','^{2}');if(expression.startsWith('['))latex=`\\left[${expression.slice(1,-1)}\\right]`;else if(expression.startsWith('(')&&expression.endsWith(')'))latex=`\\left(${expression.slice(1,-1)}\\right)`;else if(expression.includes('÷'))latex=`\\frac{${expression.split('÷')[0]}}{${expression.split('÷')[1]}}`;return <span key={`math-${index}`} className="math-inline" dangerouslySetInnerHTML={{__html:katex.renderToString(latex,{throwOnError:true,trust:false})}}/>;})}</>;
}
export function QuestionContent({block}:{block:ContentBlock}){
 if(block.type==='text')return <p><FormattedText value={block.value}/></p>;
 if(block.type==='math')return <p className="math-line" dangerouslySetInnerHTML={{__html:katex.renderToString(block.latex,{throwOnError:false,trust:false})}}/>;
 return <div className="visual-table-wrap"><table className="visual-table"><caption className="sr-only">문항 자료 표</caption>{block.rows.length>0&&<thead><tr>{block.rows[0]!.map((cell,index)=><th scope="col" key={index}>{cell}</th>)}</tr></thead>}<tbody>{block.rows.slice(1).map((row,rowIndex)=><tr key={rowIndex}>{row.map((cell,columnIndex)=>columnIndex===0?<th scope="row" key={columnIndex}>{cell}</th>:<td key={columnIndex}>{cell}</td>)}</tr>)}</tbody></table></div>;
}
export function QuestionVisuals({item}:{item:{visuals?:GeneratedItemVisuals}}){
 return item.visuals&&item.visuals.length>0?<div className="visual-list">{item.visuals.map((visual,index)=><div className="visual-frame" key={`${visual.type}-${index}`}><VisualRenderer visual={visual}/></div>)}</div>:null;
}
type GeneratedItemVisuals=readonly import('../domain/visual.js').VisualSpec[];
