import {chromium} from 'playwright'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1200,height:750}})
p.on('console',m=>console.log(m.text().slice(0,300)));p.on('pageerror',console.error)
p.setDefaultTimeout(45000)
const snap=async n=>{await p.waitForTimeout(1100);await p.screenshot({path:'/tmp/'+n+'.jpg',quality:86})}
try{
await p.goto(process.env.URL||'http://localhost:5173/');await p.evaluate(()=>document.fonts.ready);await snap('title')
const click=async n=>p.getByRole('button',{name:n,exact:true}).first().click()
await click('New Game');await p.waitForTimeout(2000);await snap('game')
console.log((await p.locator('body').innerText()).slice(-590))
await click('Nearby');await click('Small mailbox');await click('Open');await p.waitForTimeout(450);await click('Nearby');await snap('nearby');await click('Leaflet');await click('Take')
for(let n of ['North','East']){await p.waitForTimeout(300);await p.keyboard.press('m');await click(n)}
await snap('rear')
await p.keyboard.press('r');await click('Kitchen window');await click('Open');await p.waitForTimeout(400);await p.keyboard.press('m');await click('In');await p.waitForTimeout(400);if(await p.getByText('Continue',{exact:true}).isVisible())await click('Continue');await snap('kit')
await p.keyboard.press('m');await click('West');await snap('living');console.log(await p.locator("#region").textContent())
}finally{await b.close()}
