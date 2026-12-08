import assert from 'node:assert/strict';import test from 'node:test';
import {reconcileBasis,secondWallet,validAddress} from '../src/wallet';
import {compareHolding,D,sweep} from '../src/engine';import {policies,recorded} from '../src/fixtures';
const p={pubkey:'Gcf72jc1XGGtxAKTkyyN2mieUesBsks9xghUYr5TwmNS',marketId:'POLY-7431440',ownerPubkey:secondWallet,isYes:true,totalCostUsd:'118574999',feesPaidUsd:'5276800',contractsMicro:'232500000',openedAt:1796683651};
const fill={eventType:'order_filled',positionPubkey:p.pubkey,marketId:p.marketId,ownerPubkey:p.ownerPubkey,isYes:true,isBuy:true,timestamp:p.openedAt,totalCostUsd:p.totalCostUsd,feeUsd:p.feesPaidUsd,filledContractsMicro:p.contractsMicro,orderPubkey:'F6i9faTXQypUVGqyfGinz4eHjxGSxqkWudZ3CPfNpPzH',signature:'5CFHWgM64pGSFV8MPdHGY3NomntgAZmU9pgax1rPo48Si6Np3gW6qa2k9GeCMxXDUAjRyEgHHhzRt1W71q8LhdUJ'};
test('basis is for the current lot only and requires matching side, cost, fees and filled size',()=>{
 const oldSale={...fill,isBuy:false,timestamp:p.openedAt-1000};const ok=reconcileBasis(p,[oldSale,fill]);assert.ok(ok);assert.deepEqual(ok.signatures,[fill.signature]);
 for(const change of [{isYes:false},{feeUsd:'0'},{filledContractsMicro:'232000000'},{totalCostUsd:'118575000'},{isBuy:false},{ownerPubkey:p.pubkey}])assert.equal(reconcileBasis(p,[{...fill,...change}]),null);
 assert.equal(reconcileBasis({...p,feesPaidUsd:null},[fill]),null);assert.equal(reconcileBasis(p,[fill,fill]),null);
});
test('NO side complements fractional payout; unknown basis reports gross amounts and no hedge-cost netting',()=>{
 const b=recorded('paris'),u=sweep(b.under,D(500)),e=sweep(b.exact,D(500));const h={size:'232.5',role:0 as const,isYes:false,proof:null};
 const canceled=compareHolding(h,policies.cancel,u,e)!;assert.equal(canceled.none.toFixed(2),'232.50');assert.equal(canceled.under.toFixed(2),'482.50');assert.equal(canceled.exact.toFixed(2),'732.50');assert.equal(u.cost.toFixed(2),'21.36');assert.ok(compareHolding(h,policies.win,u,e)!.none.isZero());assert.equal(compareHolding({...h,role:1},policies.cancel,u,e)!.none.toString(),'116.25');
});
test('wallet validates decoded length, not just the base58 character count',()=>{assert.ok(validAddress(secondWallet));assert.ok(validAddress('1'.repeat(32)));assert.ok(!validAddress('1'.repeat(33)));assert.ok(!validAddress('z'.repeat(44)));assert.ok(!validAddress('https://example.com'))});
