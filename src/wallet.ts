import {API, fixture, ids, owner as replayOwner, archivedAt, type FixtureId} from './fixtures';
import {D} from './engine';

export const secondWallet='9yyu6Mj9ob4qehRT2zXCGWX7w9Qu4dkG8NYxzFCTHc3J';
export type BasisProof={costMicro:string;feeMicro:string;signatures:string[]};
export type Holding={fixture:FixtureId;role:0|1|2;owner:string;account:string;market:string;isYes:boolean;size:string;readAt:string;proof:BasisProof|null;reason:string};
export const archivedHolding=(id:FixtureId):Holding=>{const p=fixture(id).position;return {fixture:id,role:0,owner:replayOwner,account:p.account,market:p.market,isYes:true,size:p.size,readAt:archivedAt,proof:{costMicro:p.costMicro,feeMicro:p.feeMicro,signatures:[p.signature]},reason:''}};
export const heldTitle=(h:Holding)=>[fixture(h.fixture).held+' win','Under 0.5 goals','Exact score 0–0'][h.role];
const b58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function validAddress(text:string){
  if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(text))return false;
  let n=0n;for(const c of text)n=n*58n+BigInt(b58.indexOf(c));
  let length=text.match(/^1*/)?.[0].length??0;while(n){length++;n>>=8n}return length===32;
}
type Row=Record<string,unknown>;
const integer=(v:unknown):string|null=>typeof v==='string'&&/^\d+$/.test(v)?v:typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?String(v):null;
const pages=async(path:string,params:Record<string,string>,signal:AbortSignal,max:number)=>{
  let start=0;const rows:Row[]=[];
  for(let page=0;page<max;page++){
    const qs=new URLSearchParams({...params,start:String(start),end:String(start+100)});
    const r=await fetch(`${API}/${path}?${qs}`,{signal:AbortSignal.any([signal,AbortSignal.timeout(12000)]),cache:'no-store'});
    if(!r.ok)throw Error(`Jupiter ${path} returned HTTP ${r.status}`);
    const data=await r.json();if(!Array.isArray(data.data)||typeof data.pagination?.hasNext!=='boolean')throw Error(`Unexpected ${path} response`);
    rows.push(...data.data);if(!data.pagination.hasNext)return rows;
    const end=data.pagination.end;if(!Number.isSafeInteger(end)||end<=start)throw Error(`Incomplete ${path} pagination`);start=end;
  }
  throw Error(`Cannot verify all ${path} within the ${max*100}-row lookup limit`);
};
/** A valid cost number alone isn't proof. Reconcile current open-lot quantity,
 * total cost AND fees against filled buys after this position opened. Sells or
 * other unresolved changes deliberately downgrade to gross-payout mode. */
export function reconcileBasis(p:Row,history:Row[]):BasisProof|null{
  const cost=integer(p.totalCostUsd),fee=integer(p.feesPaidUsd),micro=integer(p.contractsMicro);
  if(cost===null||fee===null||micro===null||typeof p.openedAt!=='number'||!Number.isSafeInteger(p.openedAt))return null;
  let size=0n,c=0n,f=0n;const orders=new Set<string>(),signatures=[] as string[];
  for(const e of history){
    if(e.positionPubkey!==p.pubkey||e.eventType!=='order_filled')continue;
    if(typeof e.timestamp!=='number'||!Number.isSafeInteger(e.timestamp))return null;
    if(e.timestamp<p.openedAt)continue;
    const q=integer(e.filledContractsMicro),ec=integer(e.totalCostUsd),ef=integer(e.feeUsd);
    if(e.ownerPubkey!==p.ownerPubkey||e.marketId!==p.marketId||e.isYes!==p.isYes||e.isBuy!==true||!q||!ec||!ef||BigInt(q)===0n||typeof e.orderPubkey!=='string'||orders.has(e.orderPubkey)||typeof e.signature!=='string'||!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(e.signature))return null;
    orders.add(e.orderPubkey);signatures.push(e.signature);size+=BigInt(q);c+=BigInt(ec);f+=BigInt(ef);
  }
  return signatures.length&&size===BigInt(micro)&&c===BigInt(cost)&&f===BigInt(fee)?{costMicro:cost,feeMicro:fee,signatures}:null;
}
export async function lookupWallet(input:string,signal:AbortSignal){
  const owner=input.trim();if(!validAddress(owner))throw Error('Enter a valid 32-byte Solana public address.');
  const all=await pages('positions',{ownerPubkey:owner},signal,20),at=new Date().toISOString(),seen=new Set<string>();
  const items:Holding[]=[];const histories=new Map<string,Row[]>();
  for(const p of all){
    if(p.ownerPubkey!==owner||p.owner!==undefined&&p.owner!==owner)throw Error('Jupiter returned a position for a different owner');
    let chosen:FixtureId|undefined,idx=-1;
    for(const id of ids){idx=fixture(id).markets.findIndex(m=>m.id===p.marketId);if(idx>=0){chosen=id;break}}
    if(chosen===undefined||p.claimed!==false)continue;
    const m=p.marketMetadata as Row|undefined;
    if(!m||m.status!=='open'||m.provider!=='polymarket'||m.marketId!==p.marketId||p.source!=='program')continue;
    if(typeof p.pubkey!=='string'||!validAddress(p.pubkey)||typeof p.isYes!=='boolean')throw Error('Incomplete position identity or side');
    if(seen.has(p.pubkey))throw Error('Positions changed during pagination. Check again.');seen.add(p.pubkey);
    const q=integer(p.contractsMicro);if(q===null)throw Error('Cannot read the exact position quantity');if(BigInt(q)===0n)continue;
    const market=String(p.marketId),h:Holding={owner,account:p.pubkey,fixture:chosen,role:idx as 0|1|2,market,isYes:p.isYes,size:D(q).div(1e6).toString(),readAt:at,proof:null,reason:'Current position and open-lot fill records do not establish the same quantity, cost and fees.'};
    try{
      if(!histories.has(market))histories.set(market,await pages('history',{ownerPubkey:owner,marketId:market},signal,5));
      h.proof=reconcileBasis(p,histories.get(market)!);
      if(h.proof)h.reason='';
    }catch(err){if(signal.aborted)throw err;h.reason='Fill history could not be verified: '+(err as Error).message}
    items.push(h);
  }
  return {owner,at,items,examined:all.length};
}
