/** 선택된 템플릿들에 요청 문항 수를 고르게 배분한다. 각 템플릿에는 최소 한 문항을 배정한다. */
export function distributeQuestionCount(total:number,capacities:readonly number[]):number[]{
 if(!Number.isSafeInteger(total)||total<0)throw new RangeError('문항 수는 0 이상의 정수여야 합니다.');
 if(capacities.some(capacity=>!Number.isSafeInteger(capacity)||capacity<0))throw new RangeError('템플릿 생성 공간은 0 이상의 정수여야 합니다.');
 const available=capacities.reduce((sum,capacity)=>sum+capacity,0),active=capacities.filter(capacity=>capacity>0).length;
 if(total>available)throw new RangeError('선택한 템플릿의 생성 공간보다 요청 문항 수가 많습니다.');
 if(total<active)throw new RangeError('선택한 모든 유형에서 문항을 만들려면 문항 수가 유형 수 이상이어야 합니다.');
 const counts=capacities.map(capacity=>capacity>0?1:0);
 let remaining=total-active;
 while(remaining>0){
  let allocated=false;
  for(let index=0;index<capacities.length&&remaining>0;index++){
   if(counts[index]!<capacities[index]!){counts[index]!++;remaining--;allocated=true;}
  }
  if(!allocated)throw new RangeError('선택한 템플릿의 생성 공간이 부족합니다.');
 }
 return counts;
}
