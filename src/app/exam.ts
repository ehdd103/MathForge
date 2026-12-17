/** 가중치 비율을 따르되 각 템플릿의 유한한 생성 공간을 넘지 않게 문항 수를 배분한다. */
export function allocateByWeight(total:number,capacities:readonly number[],weights:readonly number[]):number[]{
 if(!Number.isSafeInteger(total)||total<0)throw new RangeError('문항 수는 0 이상의 정수여야 합니다.');
 if(capacities.length!==weights.length||capacities.some(value=>!Number.isSafeInteger(value)||value<0)||weights.some(value=>!Number.isFinite(value)||value<0))throw new RangeError('출제 공간 또는 비율 설정이 올바르지 않습니다.');
 if(total>capacities.reduce((sum,value)=>sum+value,0))throw new RangeError('생성 공간이 부족합니다. 요청 수를 줄이거나 단원을 추가해 주세요.');
 const result=capacities.map(()=>0);let remaining=total;
 while(remaining>0){
  const active=capacities.map((capacity,index)=>({index,capacity:capacity-result[index]!,weight:weights[index]!})).filter(value=>value.capacity>0&&value.weight>0);
  const weightTotal=active.reduce((sum,value)=>sum+value.weight,0);
  if(weightTotal===0)throw new RangeError('남은 문항을 배분할 수 있는 양수 출제 비율이 없습니다.');
  const quota=new Map(active.map(value=>[value.index,remaining*value.weight/weightTotal]));
  let assigned=0;
  for(const value of active){const amount=Math.min(value.capacity,Math.floor(quota.get(value.index)!));result[value.index]!+=amount;assigned+=amount;}
  remaining-=assigned;
  if(remaining===0)break;
  const ranked=[...active].filter(value=>result[value.index]!<capacities[value.index]!).sort((a,b)=>(quota.get(b.index)!%1)-(quota.get(a.index)!%1)||a.index-b.index);
  if(ranked.length===0)throw new RangeError('선택한 단원의 생성 공간이 요청 수보다 작습니다.');
  for(const value of ranked){if(remaining===0)break;result[value.index]!++;remaining--;}
 }
 return result;
}
