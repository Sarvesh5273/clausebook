// Archive the reviewed market text and public position receipts separately from the fixed book capture.
import {mkdir, writeFile} from 'node:fs/promises';
const api='https://api.jup.ag/prediction/v1', owner='4c2drmqWqT5uva3UDPJ5gUR2AvyKfkFVVr1j7jwbBJgg';
async function get(path){const r=await fetch(api+path,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(`${path}: ${r.status}`);return r.json()}
const [positions,history]=await Promise.all([get('/positions?ownerPubkey='+owner),get('/history?ownerPubkey='+owner+'&start=0&end=100')]);
const data={owner,readAt:new Date().toISOString(),fixtures:{}};
for(const [name,ids] of Object.entries({napoli:['POLY-7431450','POLY-7432101-1','POLY-7433685'],paris:['POLY-7431440','POLY-7432314-1','POLY-7433556']})){
  const p=positions.data.find(x=>x.marketId===ids[0]);if(!p||p.ownerPubkey!==owner||!p.isYes||p.claimed||p.contractsDecimal==='0')throw Error('Expected open YES position missing');
  const fill=history.data.find(x=>x.eventType==='order_filled'&&x.marketId===ids[0]&&x.isBuy&&x.isYes);if(!fill)throw Error('Missing fill receipt');
  const markets=[];
  for(const id of ids){const m=await get('/markets/'+id);if(m.marketId!==id||m.provider!=='polymarket')throw Error('Market mismatch');markets.push({id,title:m.title,provider:m.provider,conditionId:m.conditionId,rules:m.rulesPrimary,secondary:m.rulesSecondary,kind:m.sportsMarketType,providerUrl:'https://gamma-api.polymarket.com/markets/'+id.split('-')[1]})}
  data.fixtures[name]={eventId:p.eventId,position:{market:p.marketId,account:p.pubkey,size:p.contractsDecimal,costMicro:p.totalCostUsd,feeMicro:p.feesPaidUsd,signature:fill.signature,fillTime:fill.timestamp},markets};
}
await mkdir('src/data',{recursive:true});await writeFile('src/data/sources.json',JSON.stringify(data,null,2)+'\n');console.log('Archived contract rules and position receipts at',data.readAt);
