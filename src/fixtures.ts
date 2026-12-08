import archive from './data/sources.json';
import captures from './data/books.json';
import {asksFromNo,type BookPair,type Policy} from './engine';
export const API='https://api.jup.ag/prediction/v1';
export type FixtureId=keyof typeof archive.fixtures;
export type Market=(typeof archive.fixtures.napoli.markets)[number];
export const owner=archive.owner, archivedAt=archive.readAt;
export const ids:FixtureId[]=['napoli','paris'];
const labels={napoli:{home:'Napoli',away:'Club Brugge',held:'Napoli',homeBadge:'napoli',awayBadge:'brugge'},paris:{home:'Aston Villa',away:'Paris SG',held:'Paris SG',homeBadge:'villa',awayBadge:'paris'}};
export function fixture(id:FixtureId){return {...archive.fixtures[id],...labels[id],id}}
export type Fixture=ReturnType<typeof fixture>;
export function recorded(id:FixtureId):BookPair{
  const books=captures[id],f=fixture(id);
  for(const [i,k] of (['under','exact'] as const).entries())if(books[k].market!==f.markets[i+1].id)throw Error('Capture/market mismatch');
  const book=(key:'under'|'exact')=>({...books[key],levels:asksFromNo(books[key].noBids)});
  return {under:book('under'),exact:book('exact')};
}
// Six reviewed, pinned instruments. An event ID, a similar title or a price does not authorize a grouping.
export const ruleHashes:Record<string,string>={
  'POLY-7431450':'84d2f77de16944a92c3a9d4622766b2a221a6752a769ac0615506924e7ba05d2','POLY-7432101-1':'1eba6e2cfba3d89e980fa983d2ad944546afc931efce6de02bc99bf5c4af21a1','POLY-7433685':'c39d1b3ba640472d04b163b7e7c70621b40410d4a0cfc994ba496ec1e6fc69c8',
  'POLY-7431440':'848bad881454c44d3082dda1571348715c722971bb111f1d2308eb52c536e096','POLY-7432314-1':'8318d1a3ba8163304693d083ec70359506c143f8e341d8b24201663f600395db','POLY-7433556':'8be5b4ad044b5a7949272de506e8d21f64e8ba816edd880a6637c4868625d239'};
const sentences=(s:string)=>s.split(/(?<=[.!?])\s+/);
export function firstDifference(oldText:string,newText:string){const before=sentences(oldText),after=sentences(newText);return after.find(s=>!before.includes(s))??before.find(s=>!after.includes(s))??newText}
export async function validateArchive(f:Fixture){
  for(const m of f.markets){const bytes=new TextEncoder().encode(m.rules+'\n'+m.secondary);const sum=await crypto.subtle.digest('SHA-256',bytes);const hex=Array.from(new Uint8Array(sum),v=>v.toString(16).padStart(2,'0')).join('');if(hex!==ruleHashes[m.id])throw Error(`Rule review required for ${m.id}. The archived terms changed. “${m.rules}”`)}
}
export const policies={win:[1,0,0],nil:[0,1,1],other:[0,0,0],cancel:[0,.5,1],missing:[0,.5,1],abandon:null} as const satisfies Record<string,Policy>;
export type StateId=keyof typeof policies;
export const states=Object.keys(policies) as StateId[];
export const describe=(f:Fixture)=>({win:`${f.held} win`,nil:'Scoreless draw',other:'Scoring draw or opponent win',cancel:'Canceled before kickoff',missing:'No acceptable result data',abandon:'Abandoned after kickoff'});
export const subtitles:Record<StateId,string>={win:'Completed · regulation time',nil:'Completed · final score 0–0',other:'Completed · at least one goal',cancel:'No play · cancellation confirmed',missing:'24 hours after the match ended',abandon:'Official ruling not supplied'};
export function clause(m:Market,id:StateId){
  const fragments=sentences(m.rules);
  const part=id==='cancel'?fragments.find(s=>/^If the (game|match) is canceled/.test(s)):
    id==='abandon'?fragments.find(s=>s.startsWith('If a result is awarded')):
    id==='missing'?fragments.find(s=>s.startsWith('If no acceptable data')):
    m.kind==='soccer_exact_score'?fragments.find(s=>s.includes('based on the final score')):
    m.kind==='totals'?fragments.find(s=>s.includes('combined total is less than 1')):
    m.rules.match(/If [^\n]*? wins, this market will resolve to "Yes"\./)?.[0];
  return part??m.rules;
}
