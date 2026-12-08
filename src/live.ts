import {API, firstDifference, type Fixture, type Market} from './fixtures';
import {asksFromNo,type BookPair} from './engine';
export function reviewLive(m:Market,now:{marketId:string;provider:string;status:string;conditionId:string;rulesPrimary:string;rulesSecondary:string}){
  if(now.marketId!==m.id||now.provider!==m.provider||now.conditionId!==m.conditionId)throw Error(`Market identity mismatch: ${m.id}`);
  if(now.rulesPrimary!==m.rules||now.rulesSecondary!==m.secondary){
    const changed=now.rulesPrimary!==m.rules?firstDifference(m.rules,now.rulesPrimary):firstDifference(m.secondary,now.rulesSecondary);
    throw Error(`Unsupported settlement rules for ${m.id}. Changed clause: “${changed}”`);
  }
  if(now.status!=='open')throw Error(`${m.title} is ${now.status}. No open-market comparison is available.`);
}
export async function loadBooks(f:Fixture,signal:AbortSignal):Promise<BookPair>{
  const get=async(path:string)=>{const r=await fetch(API+path,{signal:AbortSignal.any([signal,AbortSignal.timeout(12000)]),cache:'no-store'});if(!r.ok)throw Error(`Jupiter returned HTTP ${r.status} for ${path}`);return r.json()};
  const check=Promise.all(f.markets.map(async m=>reviewLive(m,await get('/markets/'+m.id))));
  const book=async(m:Market)=>{const raw=await get('/orderbook/'+m.id);if(!raw)throw Error(`No order book returned for ${m.id}`);return {market:m.id,readAt:new Date().toISOString(),levels:asksFromNo(raw.no_dollars)}};
  const [,under,exact]=await Promise.all([check,book(f.markets[1]),book(f.markets[2])]);return {under,exact};
}
