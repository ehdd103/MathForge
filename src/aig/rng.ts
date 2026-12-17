/** Mulberry32 v1: stable 32-bit PRNG. Seed text is hashed with FNV-1a. */
export class SeededRandom {
  private state: number;
  constructor(seed: string) { let h=0x811c9dc5; for(let i=0;i<seed.length;i++){h^=seed.charCodeAt(i);h=Math.imul(h,0x01000193);} this.state=h>>>0; }
  next(): number { let t=this.state+=0x6D2B79F5; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }
  int(min:number,max:number):number { if(!Number.isInteger(min)||!Number.isInteger(max)||max<min) throw new RangeError('잘못된 정수 범위'); return min+Math.floor(this.next()*(max-min+1)); }
  pick<T>(values:readonly T[]):T {if(!values.length) throw new RangeError('빈 후보'); return values[this.int(0,values.length-1)]!;}
}
