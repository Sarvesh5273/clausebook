// Render original editable vector boards. Numbers are read from the project's
// archived evidence and decimal settlement engine. Run: node --import tsx scripts/technical-boards.mjs
import{mkdir,readFile,writeFile}from'node:fs/promises';
import{D,sweep}from'../src/engine.ts';import{recorded,policies}from'../src/fixtures.ts';
const dst='release/technical',w=JSON.parse(await readFile('public/evidence/second-wallet.json')),books=recorded('napoli');await mkdir(dst,{recursive:true});
const u=sweep(books.under,D(1000)),e=sweep(books.exact,D(1000)),delta=e.filled.mul(policies.cancel[2]).minus(e.cost).minus(u.filled.mul(policies.cancel[1])).plus(u.cost);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const txt=(x,y,str,sz=24,fill='#f2f0e8',weight=450,mono=false)=>`<text x="${x}" y="${y}" fill="${fill}" font-family="${mono?'Menlo, Consolas, monospace':'Arial, Helvetica, sans-serif'}" font-size="${sz}" font-weight="${weight}">${esc(str)}</text>`;
const colors={blue:['#182733','#526d84'],green:['#1a2e27','#537b65'],amber:['#332d20','#8b754d'],plain:['#202223','#484e4c']};
function card(x,y,width,height,tone,label,lines){const [bg,edge]=colors[tone];return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="5" fill="${bg}" stroke="${edge}" stroke-width="1.5"/>`+txt(x+22,y+34,label,17,'#c4ccc5',500,true)+lines.map(([s,sz],i)=>txt(x+22,y+79+i*38,s,sz??27)).join('')}
const arrow=(d)=>`<path d="${d}" fill="none" stroke="#adbcb1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#tip)"/>`;
const head=(num,title,sub,body,src)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(sub)}</desc><defs><marker id="tip" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="#adbcb1" stroke-width="1.2"/></marker></defs><rect width="1600" height="900" fill="#131618"/><path d="M64 85H1536M64 813H1536" stroke="#38413d"/>${txt(70,56,'Clausebook   /   Technical walkthrough',23,'#e6e4dc',550)}${txt(1390,55,`0${num} / 05`,18,'#b8c5ba',500,true)}${txt(72,168,title,55,'#f6f5ee',550)}${txt(74,220,sub,25,'#bec9c3')}${body}${txt(70,861,src,17,'#aebbb2',400,true)}</svg>`;
const boards=[];
boards.push(['01-inputs','Three inputs. One comparison.',head(1,'Three inputs. One comparison.','Trace the $250 conditional difference back to its sources.',
 card(74,298,450,151,'blue','01 / JUPITER POSITION','Public address; filled buys|Owner, side, size, cost, fees'.split('|').map(s=>[s,25]))+
 card(575,298,450,151,'blue','02 / JUPITER ORDER BOOK',[['Timestamped depth',28],['NO bids → implied YES asks',25]])+
 card(1076,298,450,151,'blue','03 / PROVIDER TERMS',[['Exact contract clauses',28],['Reviewed payouts per state',25]])+
 arrow('M299 450V493H730V541')+arrow('M800 450V541')+arrow('M1301 450V493H871V541')+
 card(460,549,680,145,'green','CLAUSEBOOK / CALCULATED IN THE BROWSER',[['Do nothing  /  Buy Under  /  Buy Exact',29],['After-cost P&L when basis reconciles',25]])+
 txt(461,746,'Read-only. Estimated hedges are not executed trades.',23,'#bdc8c2'),
 'Sources: wallet.ts  /  engine.ts  /  fixtures.ts')]);
boards.push(['02-basis','A position is not a cost basis.',head(2,'A position is not a cost basis.','Independent example: the second public wallet holds PSG YES.',
 card(74,288,540,142,'blue','OPEN POSITION  /  POLY-7431440',[[`${w.quantity} contracts · PSG YES`,32],['Owner: 9yyu6…C3J',23]])+
 card(74,481,540,159,'blue','CURRENT-LOT FILLED BUY',[[`${D(w.costMicro).div(1e6)} USD + ${D(w.feesMicro).div(1e6)} fees`,25],[`${w.quantity} contracts · same side`,25]])+
 arrow('M615 359H665V435H714')+arrow('M615 560H665V435')+
 card(722,345,354,181,'plain','RECONCILE',[['Quantity, cost, fees',26],['Equal in micro-units?',25]])+
 arrow('M1077 435H1112V344H1144')+arrow('M1112 435V571H1144')+
 card(1152,276,375,150,'green','MATCH',[[`$${D(w.costMicro).plus(w.feesMicro).div(1e6)} basis`,28],['Net P&L available',24]])+
 card(1152,500,375,150,'amber','MISMATCH',[['Gross payouts only',27],['Hedge costs separate',24]])+
 txt(75,742,'Match owner, position account, market and side before adding the filled buys.',25,'#c5cfc9'),
 'Evidence: public/evidence/second-wallet.json  /  src/wallet.ts · reconcileBasis')]);
boards.push(['03-clauses','Same fixture. Different obligations.',head(3,'Same fixture. Different obligations.','Napoli replay · dollars paid per YES contract, before costs.',
 txt(78,327,'SETTLEMENT STATE',18,'#afc0b6',500,true)+txt(665,327,'NAPOLI WIN',18,'#afc0b6',500,true)+txt(920,327,'UNDER 0.5',18,'#afc0b6',500,true)+txt(1230,327,'EXACT 0–0',18,'#afc0b6',500,true)+
 `<rect x="75" y="352" width="1452" height="102" rx="4" fill="#202426"/><rect x="75" y="470" width="1452" height="102" rx="4" fill="#1b3026"/>`+
 txt(98,416,'Completed 0–0',33)+txt(98,534,'Canceled before kickoff',33)+[policies.nil,policies.cancel].map((p,i)=>p.map((v,j)=>txt([665,920,1230][j],419+i*118,`$${Number(v).toFixed(2)}`,41,j===2&&i===1?'#a0dbb7':'#f2f0e8',550)).join('')).join('')+
 txt(76,663,'Under: “will resolve 50-50.”',28,'#d7ded9')+txt(797,663,'Exact score: “will resolve to \"0-0\".”',28,'#d7ded9')+
 txt(75,746,'500 estimated contracts each · equal hedge costs · 500 × ($1 − $0.50) = $250',24,'#b4d3be'),
 'Sources: provider rules 7432101 / 7433685  ·  src/fixtures.ts · policies')]);
boards.push(['04-depth','Prices change as depth runs out.',head(4,'Prices change as depth runs out.','Napoli replay · 1,000 contracts requested per hedge · three recorded levels per book.',
 card(75,285,701,228,'blue','UNDER 0.5 GOALS / ESTIMATED FILL',[[`${u.fills[0].size} at 2.5¢`,37],['All 1,000 at the first ask.',25],[`Estimated cost: $${u.cost.toFixed(2)}`,28]])+
 card(823,285,701,228,'blue','EXACT SCORE 0–0 / ESTIMATED FILL',[[`${e.fills[0].size} at 2.5¢  +  ${e.fills[1].size} at 2.6¢`,29],['Remaining size walks to the next ask.',25],[`Estimated cost: $${e.cost.toFixed(2)}`,28]])+
 arrow('M424 513V546H728V576')+arrow('M1173 513V546H874V576')+
 card(315,585,970,146,'green','CANCELLATION / EXACT MINUS UNDER',[[`$500 extra gross payout − $${e.cost.minus(u.cost).toFixed(2)} extra cost`,31],[`Difference after costs: $${delta.toFixed(2)}`,34]]),
 'Cost = principal + 2% builder fee + Σ(q × 0.05 × p × (1 − p))  /  src/engine.ts')]);
boards.push(['05-refusal','Change one clause. Stop the comparison.',head(5,'Change one clause. Stop the comparison.','Test fixture: simulated rule change. The market ID stays the same.',
 card(75,302,675,155,'blue','REVIEWED TOTALS CLAUSE',[['“…this market will resolve 50-50.”',30],['Jupiter Under: POLY-7432101-1',23]])+
 card(850,302,675,155,'amber','TEST INPUT / REPLACEMENT TEXT',[['“If canceled, refund the entry stake.”',29],['Same market ID; different obligation.',24]])+
 arrow('M416 458V508H728V553')+arrow('M1188 458V508H866V553')+
 card(349,560,904,155,'plain','LIVE-READ VALIDATION',[['Terms no longer match the reviewed copy.',31],['Block the comparison and show the changed clause.',26]])+
 txt(347,760,'A fingerprint detects text drift. It does not interpret new rules.',23,'#c7c1af'),
 'Evidence: src/live.ts · reviewLive  /  browser-tests/flow.spec.ts · live rule drift')]);
for(const [name,,svg] of boards)await writeFile(`${dst}/${name}.svg`,svg);
await writeFile(`${dst}/boards.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Clausebook · Technical boards</title><style>*{box-sizing:border-box}html{background:#131618;color:#f2f0e8;font:16px system-ui}body{max-width:1300px;margin:auto;padding:18px}header{position:sticky;top:0;background:#131618;padding:8px 0;display:flex;gap:18px;align-items:center;flex-wrap:wrap;border-bottom:1px solid #424640}a{color:#bfdac7}figure{margin:20px 0;scroll-margin:70px}img{display:block;width:100%;border:1px solid #424640}header b{margin-right:auto}</style><header><b>Clausebook / Technical boards</b>${boards.map(([n],i)=>`<a href="#${n}">0${i+1}</a>`).join('')}<a href="eleven-v4.txt">Narration</a></header>${boards.map(([n,title])=>`<figure id="${n}"><img src="${n}.svg" alt="${esc(title)}"></figure>`).join('')}</html>`);
