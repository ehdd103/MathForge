import {describe,expect,it} from 'vitest';
import {distributeQuestionCount} from '../src/app/quiz.js';

describe('문항 수 배분',()=>{
 it('혼합 요청을 선택된 템플릿마다 하나 이상 배분하고 남은 수를 순환 배분한다',()=>{
  expect(distributeQuestionCount(7,[3,4,5])).toEqual([3,2,2]);
 });
 it('요청 합계와 개별 생성 공간을 넘지 않는다',()=>{
  const allocation=distributeQuestionCount(9,[2,4,8]);
  expect(allocation.reduce((sum,count)=>sum+count,0)).toBe(9);
  expect(allocation.every((count,index)=>count<=([2,4,8][index]??0))).toBe(true);
 });
 it('선택된 유형마다 문항이 없으면 요청을 거부한다',()=>{
  expect(()=>distributeQuestionCount(1,[1,2])).toThrow(RangeError);
 });
 it('총 생성 공간보다 큰 요청을 거부한다',()=>{
  expect(()=>distributeQuestionCount(4,[1,2])).toThrow(RangeError);
 });
 it('정수가 아닌 요청 수와 음수 공간을 거부한다',()=>{
  expect(()=>distributeQuestionCount(1.5,[2])).toThrow(RangeError);
  expect(()=>distributeQuestionCount(1,[2,-1])).toThrow(RangeError);
 });
});
