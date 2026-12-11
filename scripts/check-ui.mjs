import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:5173')
assert(['localhost','127.0.0.1','[::1]'].includes(origin.hostname), 'Use a loopback server')
const capture = process.argv.includes('--capture')
const directory = 'docs/ui-review/phase-1-step-2'
if (capture) await mkdir(directory,{recursive:true})
const browser = await chromium.launch({channel:'msedge'})
try {
  const page = await browser.newPage({baseURL:origin.origin,viewport:{width:1440,height:1024},colorScheme:'light'})
  page.setDefaultTimeout(7000)
  const issues = []
  page.on('pageerror', error => issues.push(error.message))
  page.on('console', msg => { if (msg.type()==='error') issues.push(msg.text()) })
  page.on('requestfailed', req => { if(req.failure()?.errorText !== 'net::ERR_ABORTED') issues.push(req.url()) })
  page.on('response', res=> { if(res.status()>=400) issues.push(res.status()+' '+res.url()) })
  const theme = page.getByLabel('Color theme')
  const shot = async name => {
    await page.evaluate(()=>document.fonts.ready)
    if(capture) await page.screenshot({path:directory+'/'+name+'.png',fullPage:true,animations:'disabled'})
  }
  const isDark = () => page.locator('html').evaluate(el=>el.classList.contains('dark'))
  await page.goto('/')
  await page.getByRole('link',{name:/Admin workspace/}).click()
  await page.getByRole('heading',{name:'Workforce overview'}).waitFor()
  await page.getByRole('link',{name:'Employees',exact:true}).click()
  await page.getByRole('heading',{name:'Planned module'}).waitFor()
  assert.equal(await page.getByRole('link',{name:'Employees',exact:true}).getAttribute('aria-current'),'page')
  await page.getByLabel('Toggle sidebar').click()
  assert.equal(await page.getByLabel('Toggle sidebar').getAttribute('aria-expanded'),'false')
  await page.getByRole('link',{name:'Dashboard',exact:true}).click()
  await page.getByLabel('Toggle sidebar').click()
  for(const workspace of ['admin','employee']) {
    await page.goto('/'+workspace+'/dashboard')
    await page.reload()
    await theme.selectOption('light')
    await shot(workspace+'-light')
    await theme.selectOption('dark')
    await page.reload()
    assert(await isDark())
    await shot(workspace+'-dark')
    await theme.selectOption('system')
    await page.emulateMedia({colorScheme:'dark'})
    await page.waitForFunction(()=>document.documentElement.classList.contains('dark'))
    assert(await isDark())
    await page.emulateMedia({colorScheme:'light'})
    await page.waitForFunction(()=>!document.documentElement.classList.contains('dark'))
    for(const width of [1440,1280,1024,768,390,360]) {
      await page.setViewportSize({width,height:900})
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+workspace+' '+width)
    }
    await shot(workspace+'-mobile')
    const trigger=page.getByRole('button',{name:'Open navigation'})
    await trigger.click()
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({state:'hidden'})
    assert(await trigger.evaluate(el=>el===document.activeElement))
    await trigger.click()
    await page.getByRole('dialog').getByRole('link',{name:'Holidays',exact:true}).click()
    await page.getByRole('heading',{name:'Planned module'}).waitFor()
    await page.getByRole('dialog').waitFor({state:'hidden'})
    await page.setViewportSize({width:1440,height:1024})
  }
  await page.goto('/employee/dashboard')
  await page.getByText('Mandatory · Draft').waitFor()
  await page.getByLabel('Preview scenario').selectOption('billable')
  await page.getByText('Optional · Draft').waitFor()
  await page.getByText('Atlas Modernization').waitFor()
  await page.goto('/not-a-page')
  await page.getByRole('heading',{name:'Page not found'}).waitFor()
  await page.goto('/dev/status')
  await page.getByText('Connected',{exact:true}).waitFor()
  await page.getByText('Not Configured').waitFor()
  await shot('development-status')
  assert.deepEqual(issues,[])
  for(const [path,status,body] of [['/api/v1/health',200],['/api',404],['/api/v1/invalid',404],['/api/v1/invalid',400,'{'],['/api/v1/invalid',413,JSON.stringify('a'.repeat(20000))]]) {
    const response=await fetch(new URL(path,origin),{method:body?'POST':'GET',headers:{accept:'text/html','content-type':'application/json'},body})
    assert.equal(response.status,status)
    assert.match(response.headers.get('content-type'),/application\/json/)
    const json=await response.json()
    assert.equal(json.success,status===200)
    if(status===200) {assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(json.runtime,'Cloudflare Workers');assert.equal(json.framework,'Express.js')}
  }
  console.log('Passed route, theme, responsive, keyboard, browser and API checks at '+origin.origin)
} finally { await browser.close() }
