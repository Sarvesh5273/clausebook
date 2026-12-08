// Fixed cohort: ALL 18 fixtures on the official UCL 2026/27 matchday 6 slate,
// 8–9 Dec. The roster was fixed before looking at any candidate's hedge clauses.
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const api='https://api.jup.ag/prediction/v1';
const schedule='https://www.uefa.com/uefachampionsleague/news/02a8-2174c9e9019d-f909a77bd77a-1000--2026-27-champions-league-all-the-league-phase-fixtures-a/';
const slate=[
 ['Viking – Feyenoord','1474325','vf-fey'],['Villarreal – Sabah','1474324','vil-sf'],['AEK Athens – Galatasaray','1475119','aek1-gal'],['Roma – Sporting CP','1475121','rom-spo'],['Aston Villa – Paris Saint-Germain','1475120','ast-psg'],['Barcelona – Manchester City','1475122','fcb-mnc'],['Bayern München – Slavia Praha','1475118','bay-slp'],['Manchester United – Leipzig','1475117','mnu-rbl'],['Napoli – Club Brugge','1475124','nap-bru'],
 ['Real Betis – Como','1479800','bet-com'],['Slovan Bratislava – Shakhtar Donetsk','1479798','sba-shd'],['Arsenal – Real Madrid','1480367','ars-rma'],['Borussia Dortmund – Inter','1480365','bvb-int'],['LASK – Fenerbahçe','1480366','lin2-fen'],['Liverpool – Porto','1480369','liv-por'],['Lens – Bodø/Glimt','1480368','rcl-bog'],['PSV Eindhoven – Atlético de Madrid','1480370','psv-atm'],['Stuttgart – Lille','1480364','stu-lil']
];
const rows=[];
for(const [i,[match,n,teams]] of slate.entries()){
 const eventId='POLY-'+n,date='2026-12-'+(i<9?'08':'09'),url=api+'/events/'+eventId+'?includeMarkets=true';
 const row={match,eventId,date,url,both:false,status:'unavailable',note:'',candidates:[]};rows.push(row);
 try{
   const res=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Jupiter HTTP '+res.status);const j=await res.json();
   if(j.eventId!==eventId||j.subcategory!=='ucl'||j.metadata.slug!==`ucl-${teams}-${date}`||!Array.isArray(j.markets))throw Error('Fixture identity mismatch');
   const open=j.markets.filter(m=>m.provider==='polymarket'&&m.status==='open'&&m.periodNumber==null&&m.periodType==null);
   const u=open.filter(m=>m.sportsMarketType==='totals'&&m.sportsLine==='0.5'&&m.title==='Under');
   const e=open.filter(m=>m.sportsMarketType==='soccer_exact_score'&&/\b0\s*[-–:]\s*0\b/.test(m.title));
   row.both=u.length>0&&e.length>0;
   row.candidates=[...u,...e].map(m=>({id:m.marketId,title:m.title,kind:m.sportsMarketType,providerUrl:'https://gamma-api.polymarket.com/markets/'+m.marketId.split('-')[1],condition:m.conditionId,rulesPrimary:m.rulesPrimary,rulesSecondary:m.rulesSecondary,sha256:createHash('sha256').update(m.rulesPrimary+'\n'+m.rulesSecondary).digest('hex'),clause:m.rulesPrimary.match(/If the (?:match|game) is canceled[^.]*\./)?.[0]??null}));
   if(!row.both){row.status='missing';row.note=`Listed Under markets: ${u.length}, exact-score markets: ${e.length}`;continue}
   if(u.length!==1||e.length!==1){row.status='ambiguous';row.note='Non-unique candidate';continue}
   const [a,b]=row.candidates,parse=c=>c?.match(/^(If the (?:match|game) is canceled, does not start by .*?, or is abandoned with no official result by that time, this market will resolve) (50-50|to "0-0"|to "No"|to "Under")\.$/);
   const p=parse(a.clause),q=parse(b.clause);
   if(!p||!q||a.rulesSecondary||b.rulesSecondary||p[1].replace('the game','the match')!==q[1].replace('the game','the match')||!a.rulesPrimary.includes('90 minutes')||!b.rulesPrimary.includes('90 minutes')||!a.rulesPrimary.includes('combined total is less than 1')||!b.rulesPrimary.includes('final score')){row.status='ambiguous';row.note='Unsupported condition, scope, or payout wording';continue}
   const value=s=>s==='50-50'?0.5:s==='to "No"'?0:1;
   row.underPays=value(p[2]);row.exactPays=value(q[2]);row.status=row.underPays===row.exactPays?'same':'different';
 }catch(err){row.note=String(err)}
}
const counts={examined:rows.length,both:rows.filter(r=>r.both).length,...Object.fromEntries(['different','same','ambiguous','missing','unavailable'].map(k=>[k,rows.filter(r=>r.status===k).length]))};
const report={asOf:new Date().toISOString(),scope:'All scheduled UEFA Champions League league-phase matchday 6 fixtures. Open standard Polymarket contracts listed in the Jupiter fixture API: full-match Under 0.5 goals and exact 0–0 YES. Presence does not establish depth. Compare pre-kickoff cancellation only.',schedule,counts,rows};
await mkdir('public/evidence',{recursive:true});await writeFile('public/evidence/fixture-audit.json',JSON.stringify(report,null,2)+'\n');console.table(rows.map(({match,status,note})=>({match,status,note})));console.log(counts);
