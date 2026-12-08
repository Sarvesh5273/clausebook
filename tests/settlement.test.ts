import assert from 'node:assert/strict';import test from 'node:test';
import {D,asksFromNo,basis,readSize,settle,sweep} from '../src/engine';
import {clause,fixture,ids,policies,recorded,validateArchive} from '../src/fixtures';
import {reviewLive} from '../src/live';

test('Napoli research example: original fees, per-fill platform fee, and all four net P&Ls',()=>{
  const f=fixture('napoli'),b=recorded(f.id),u=sweep(b.under,D(500)),e=sweep(b.exact,D(500));
  assert.equal(basis(f.position).toString(),'399.987699');assert.equal(u.cost.toString(),'13.359375');assert.equal(e.fees.toString(),'0.859375');
  const expected={win:['310.19','296.83','296.83'],nil:['-399.99','86.65','86.65'],other:['-399.99','-413.35','-413.35'],cancel:['-399.99','-163.35','86.65']};
  for(const k of Object.keys(expected) as (keyof typeof expected)[]){const r=settle(f.position,policies[k],u,e)!;assert.deepEqual([r.none,r.under,r.exact].map(x=>x.toFixed(2)),expected[k])}
});
test('PSG is a second verified position with different basis and prices in the identical settlement function',async()=>{
  const f=fixture('paris'),b=recorded(f.id),u=sweep(b.under,D(500)),e=sweep(b.exact,D(500));
  assert.equal(f.position.size,'780.79');assert.equal(basis(f.position).toString(),'399.994929');assert.equal(e.cost.toString(),'21.36');
  const r=settle(f.position,policies.cancel,u,e)!;assert.equal(r.under.toFixed(2),'-171.35');assert.equal(r.exact.toFixed(2),'78.65');
  assert.equal(settle(f.position,policies.abandon,u,e),null);
});
test('depth walk uses exact sub-cent asks and calculates the fee at each execution price',()=>{
  const b=recorded('napoli');const e=sweep(b.exact,D(1000));assert.deepEqual(e.fills.map(x=>[String(x.price),String(x.size)]),[['0.025','536.68'],['0.026','463.32']]);
  assert.equal(e.principal.toString(),'25.46332');assert.equal(e.unfilled.toString(),'0');assert.ok(e.vwap!.gt(.025));
  assert.ok(e.platform.eq(D('536.68').mul('.025').mul('.975').plus(D('463.32').mul('.026').mul('.974')).mul('.05')));
});
test('out-of-depth remainder has no price, fee, or settlement value',()=>{
  const b=recorded('napoli'),u=sweep(b.under,D(5000)),e=sweep(b.exact,D(5000));assert.equal(u.unfilled.toString(),'2230.07');assert.equal(u.filled.toString(),'2769.93');
  const same=sweep(b.under,u.filled);assert.ok(same.cost.eq(u.cost));const r=settle(fixture('napoli').position,policies.cancel,u,e)!;assert.ok(r.under.minus(r.none).eq(u.filled.div(2).minus(u.cost)));
});
test('zero, empty book and minimum-order branches claim no hedge coverage',()=>{
  const b=recorded('napoli').under;const cheap=sweep(b,D(199.99));assert.ok(cheap.blocked);assert.ok(cheap.cost.isZero());assert.ok(cheap.unfilled.eq(199.99));assert.ok(sweep(b,D(200)).filled.eq(200));
  assert.ok(sweep(b,D(0)).cost.isZero());assert.ok(sweep({...b,levels:[]},D(500)).unfilled.eq(500));
});
test('invalid sizes and malformed book data are rejected; duplicate levels aggregate and sort',()=>{
  for(const x of ['','-1','NaN','1e3','0.111','100000000','Infinity'])assert.throws(()=>readSize(x));
  assert.deepEqual(asksFromNo([['0.92',1],['0.975','0.33'],['0.975',10]]),[{ask:'0.025',size:'10.33'},{ask:'0.08',size:'1'}]);
  for(const raw of [null,[['wrong',1]],[['1.2',2]],[['.98',-1]]])assert.throws(()=>asksFromNo(raw));
});
test('each reviewed rule is pinned; new text and unsupported adjudication point to the actual clause',async()=>{
  for(const id of ids){const f=fixture(id);await validateArchive(f);for(const m of f.markets){assert.match(clause(m,'abandon'),/If a result is awarded/);assert.ok(m.rules.includes(clause(m,'cancel')))}
    const m=f.markets[1],changed='If the game is canceled, the market will be refunded at entry cost.';
    assert.throws(()=>reviewLive(m,{marketId:m.id,provider:m.provider,status:'open',conditionId:m.conditionId,rulesPrimary:changed,rulesSecondary:m.secondary}),/refunded at entry cost/);
    await assert.rejects(validateArchive({...f,markets:f.markets.map((x,i)=>i===1?{...x,rules:changed}:x)}),/refunded at entry cost/);
  }
});
