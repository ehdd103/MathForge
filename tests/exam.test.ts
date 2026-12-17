import {describe,expect,it} from 'vitest';
import {allocateByWeight} from '../src/app/exam.js';

describe('시험지 문항 비율 배분',()=>{
 it('정수 문항을 비율에 따라 안정적으로 배분한다',()=>{
  expect(allocateByWeight(10,[20,20,20],[1,2,1])).toEqual([3,5,2]);
  expect(allocateByWeight(10,[20,20,20],[1,2,1])).toEqual(allocateByWeight(10,[20,20,20],[1,2,1]));
 });
 it('비율 0인 단원에는 배정하지 않고 다른 공간을 모두 사용한다',()=>{
  expect(allocateByWeight(5,[2,10,10],[1,3,0])).toEqual([1,4,0]);
 });
 it('유한 공간을 넘는 요청과 0 비율만 남는 설정을 거부한다',()=>{
  expect(()=>allocateByWeight(4,[2,1],[1,1])).toThrow(/생성 공간/);
  expect(()=>allocateByWeight(1,[2,2],[0,0])).toThrow(/양수 출제 비율/);
 });
 it('배분 결과 합계와 각 공간 상한을 보존한다',()=>{
  for(const weights of [[1,1,1],[8,1,2],[0,3,4]]){
   const result=allocateByWeight(7,[2,10,10],weights);
   expect(result.reduce((sum,value)=>sum+value,0)).toBe(7);
   expect(result.every((value,index)=>value<=([2,10,10][index]??0))).toBe(true);
  }
 });
});
