import type {AttemptRecord} from '../domain/study.js';

const DATABASE_NAME='mathforge-learning-records';
const DATABASE_VERSION=1;
const STORE_NAME='attempts';
let databasePromise:Promise<IDBDatabase>|null=null;

function openDatabase():Promise<IDBDatabase>{
 if(typeof indexedDB==='undefined')return Promise.reject(new Error('이 브라우저는 IndexedDB를 지원하지 않습니다.'));
 if(databasePromise)return databasePromise;
 databasePromise=new Promise((resolve,reject)=>{
  const request=indexedDB.open(DATABASE_NAME,DATABASE_VERSION);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE_NAME)){const store=db.createObjectStore(STORE_NAME,{keyPath:'id'});store.createIndex('submittedAt','submittedAt');}};
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();databasePromise=null;};resolve(db);};
  request.onerror=()=>{databasePromise=null;reject(request.error??new Error('학습 기록 저장소를 열지 못했습니다.'));};
  request.onblocked=()=>{databasePromise=null;reject(new Error('다른 탭이 학습 기록 저장소를 사용 중입니다. 해당 탭을 새로고침한 뒤 다시 시도해 주세요.'));};
 });
 return databasePromise;
}
function complete(transaction:IDBTransaction):Promise<void>{return new Promise((resolve,reject)=>{transaction.oncomplete=()=>resolve();transaction.onerror=()=>reject(transaction.error??new Error('학습 기록 저장에 실패했습니다.'));transaction.onabort=()=>reject(transaction.error??new Error('학습 기록 저장이 취소되었습니다.'));});}

export async function listAttempts():Promise<AttemptRecord[]>{
 const db=await openDatabase(),transaction=db.transaction(STORE_NAME,'readonly'),done=complete(transaction),request=transaction.objectStore(STORE_NAME).getAll();
 const records=await new Promise<AttemptRecord[]>((resolve,reject)=>{request.onsuccess=()=>resolve(request.result as AttemptRecord[]);request.onerror=()=>reject(request.error??new Error('학습 기록을 읽지 못했습니다.'));});
 await done;return records.sort((a,b)=>b.submittedAt-a.submittedAt);
}
export async function saveAttempt(record:AttemptRecord):Promise<void>{
 const db=await openDatabase(),transaction=db.transaction(STORE_NAME,'readwrite');transaction.objectStore(STORE_NAME).put(record);await complete(transaction);
}
export async function deleteAttempt(id:string):Promise<void>{
 const db=await openDatabase(),transaction=db.transaction(STORE_NAME,'readwrite');transaction.objectStore(STORE_NAME).delete(id);await complete(transaction);
}
export async function clearAttempts():Promise<void>{
 const db=await openDatabase(),transaction=db.transaction(STORE_NAME,'readwrite');transaction.objectStore(STORE_NAME).clear();await complete(transaction);
}
