import {Decimal} from 'decimal.js';

export type Level={ask:string; size:string};
export type Book={market:string;readAt:string;levels:Level[]};
export type BookPair={under:Book;exact:Book};
export const D=(v:Decimal.Value)=>new Decimal(v);
export const fees={builder:'0.02',taker:'0.05'};

/** Jupiter reports bids on both binary sides. Use dollar levels (the cent ladder loses precision). */
export function asksFromNo(raw:unknown):Level[]{
  if(!Array.isArray(raw))throw Error('Missing NO dollar ladder');
  const aggregated=new Map<string,Decimal>();
  for(const row of raw){
    if(!Array.isArray(row)||row.length!==2||row.some(v=>!['number','string'].includes(typeof v)))throw Error('Malformed book level');
    const bid=D(row[0]),size=D(row[1]);
    if(!bid.isFinite()||!size.isFinite()||bid.lt(0)||bid.gt(1)||size.lt(0))throw Error('Invalid price or depth');
    if(bid.eq(0)||bid.eq(1)||size.eq(0))continue;
    const ask=D(1).minus(bid).toString();aggregated.set(ask,(aggregated.get(ask)??D(0)).plus(size));
  }
  return [...aggregated].map(([ask,s])=>({ask,size:s.toString()})).sort((a,b)=>D(a.ask).cmp(b.ask));
}
export function readSize(text:string){
  if(!/^\d{1,8}(\.\d{1,2})?$/.test(text.trim()))throw Error('Enter a whole or fractional size with up to two decimal places.');
  return D(text.trim());
}
export function sweep(book:Book,size:Decimal,fee=fees){
  let remaining=size,principal=D(0),platform=D(0);
  const fills:{price:Decimal;size:Decimal}[]=[];
  for(const level of book.levels){
    if(remaining.isZero())break;
    const p=D(level.ask),qty=Decimal.min(remaining,level.size),value=qty.mul(p);
    principal=principal.plus(value); platform=platform.plus(value.mul(fee.taker).mul(D(1).minus(p)));
    fills.push({price:p,size:qty});remaining=remaining.minus(qty);
  }
  // This read-only model uses a $5 minimum trade value. Do not show below-minimum fills as executable.
  const blocked=principal.gt(0)&&principal.lt(5);
  if(blocked){principal=D(0);platform=D(0);remaining=size;fills.length=0}
  const filled=size.minus(remaining),builder=principal.mul(fee.builder);
  return {filled,unfilled:remaining,blocked,principal,builder,platform,fees:builder.plus(platform),cost:principal.plus(builder).plus(platform),vwap:filled.isZero()?null:principal.div(filled),fills};
}
export type Quote=ReturnType<typeof sweep>;
export type Position={size:string;costMicro:string;feeMicro:string};
export const basis=(p:Position)=>D(p.costMicro).plus(p.feeMicro).div(1e6);
/** Values are settlement units per held share, not probabilities. Null requires more rule evidence. */
export type Policy=readonly [number,number,number]|null;
export function compareHolding(h:{role:0|1|2;isYes:boolean;size:string;proof:{costMicro:string;feeMicro:string}|null},policy:Policy,u:Quote,e:Quote){
  if(!policy)return null;
  const base=D(h.size).mul(h.isYes?policy[h.role]:D(1).minus(policy[h.role]));
  const gross={none:base,under:base.plus(u.filled.mul(policy[1])),exact:base.plus(e.filled.mul(policy[2]))};
  if(!h.proof)return gross; // Gross settlements, with incremental costs displayed separately.
  const b=basis({...h.proof,size:h.size});return {none:base.minus(b),under:gross.under.minus(b).minus(u.cost),exact:gross.exact.minus(b).minus(e.cost)};
}
export function settle(position:Position,policy:Policy,u:Quote,e:Quote){
  return compareHolding({size:position.size,role:0,isYes:true,proof:position},policy,u,e);
}
