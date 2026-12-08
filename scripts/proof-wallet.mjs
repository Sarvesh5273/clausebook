// Against a running, local Clausebook build. Only public Jupiter GETs, no signer.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';import {writeFile,mkdir} from 'node:fs/promises';
const app=process.env.APP_URL??'http://127.0.0.1:5173',owner='9yyu6Mj9ob4qehRT2zXCGWX7w9Qu4dkG8NYxzFCTHc3J',market='POLY-7431440';
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined});
try{
 const page=await browser.newPage(),calls=[],json={};
 await page.route('https://api.jup.ag/**',async route=>{const req=route.request(),u=new URL(req.url()),kind=u.pathname.split('/').at(-1);assert.equal(req.method(),'GET');assert.ok(['positions','history'].includes(kind));assert.equal(u.searchParams.get('ownerPubkey'),owner);calls.push(req.url());await route.continue()});
 const responses=[];page.on('response',res=>{const u=new URL(res.url());if(u.host==='api.jup.ag')responses.push(res.json().then(j=>{json[u.pathname.split('/').at(-1)]=j}))});
 await page.goto(app);await page.getByRole('button',{name:'Check a public wallet'}).click();await page.getByRole('button',{name:'Use second wallet example'}).click();await page.getByRole('button',{name:/Paris SG win · YES/}).click({timeout:30000});
 await page.locator('[data-row="cancel"]').waitFor();await Promise.all(responses);const p=json.positions.data.find(x=>x.marketId===market);const fills=json.history.data.filter(x=>x.eventType==='order_filled'&&x.positionPubkey===p.pubkey&&x.timestamp>=p.openedAt);
 const cancellation=await page.locator('[data-row="cancel"] td').allTextContents();assert.deepEqual(cancellation,['−$123.85','+$104.79','+$354.79']);
 await page.getByRole('button',{name:'Wallet evidence'}).click();const source=await page.getByRole('dialog').innerText();assert.ok(source.includes(owner)&&source.includes('$118.574999')&&source.includes('$5.2768'));
 const evidence={readAt:new Date().toISOString(),observedIn:'Real browser, live Jupiter position and history GETs, recorded PSG hedge books',calls,owner,market,account:p.pubkey,isYes:p.isYes,quantity:p.contractsDecimal,costMicro:p.totalCostUsd,feesMicro:p.feesPaidUsd,matchedFills:fills.map(x=>({signature:x.signature,slot:x.slot,filledMicro:x.filledContractsMicro,costMicro:x.totalCostUsd,feeMicro:x.feeUsd})),cancelComparison:cancellation};
 await mkdir('public/evidence',{recursive:true});await writeFile('public/evidence/second-wallet.json',JSON.stringify(evidence,null,2)+'\n');console.log(evidence);
}finally{await browser.close()}
