from playwright.sync_api import sync_playwright
from pathlib import Path
import json, copy, struct, os
root=Path(__file__).resolve().parents[1]
def payload(name,obj): return {'name':name,'mimeType':'application/json','buffer':json.dumps(obj).encode()}
def wait(p):
 p.wait_for_selector('#loading:not(.visible)',state='attached',timeout=35000)
 p.wait_for_timeout(200)
def toast(p): return p.locator('#toast').inner_text()
def exp(p):
 with p.expect_download(timeout=20000) as d: p.click('#export-top')
 return json.loads(Path(d.value.path()).read_text())
def import_files(p,files):
 p.locator('#file-input').set_input_files(files);p.wait_for_timeout(300);wait(p)
def report_in(p,rec):
 p.locator('#config-input').set_input_files(payload('test.report.json',rec));p.wait_for_timeout(300);wait(p)
def sample(p,name):
 p.click('[data-library=demo]');p.locator('.file[title="'+name+'"]').click();wait(p)
 assert p.locator('#artboard .error').count()==0,(name,toast(p))
 p.click('#first');p.wait_for_timeout(150)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1280,'height':900},accept_downloads=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('MOTIONSCOPE_URL','http://127.0.0.1:4173'));wait(p)
 p.click('#first');p.click('[data-tab=review]')
 rec=exp(p);bad=copy.deepcopy(rec);bad['review']['checks']['alpha']='pass';bad['settings']['time']=1
 orig=rec['dynamic']['slots'][0];bad['dynamic']['slots']=[orig,orig]
 report_in(p,bad);assert '重复' in toast(p),toast(p)
 assert p.locator('[data-check=alpha]').input_value()=='pending'
 assert exp(p)['settings']['time']==rec['settings']['time']
 print('PASS invalid config atomic rollback',flush=True)
 p.locator('[data-check=dynamic]').select_option('pass')
 p.locator('[data-check=spec]').select_option('pass')
 p.click('[data-tab=resources]');card=p.locator('.dyn-card[data-kind=text]').first
 card.locator('textarea').fill('new version');card.locator('[data-apply]').click()
 p.wait_for_timeout(700)
 rec=exp(p);assert rec['review']['checks']['dynamic']=='pending' and rec['review']['checks']['spec']=='pass'
 assert any(s.get('value')=='new version' for s in rec['dynamic']['slots'])
 print('PASS edit invalidates related checks not unrelated spec',flush=True)
 # two independent sources, validation and simultaneous report restore
 a=(root/'public/samples/starlight.json').read_bytes()
 fs=[{'name':n,'mimeType':'application/json','buffer':a} for n in ['a.json','b.json']]
 import_files(p,fs);rec=exp(p);assert len(rec['bundle'])==1,rec['bundle']
 rec['review']['checks']['alpha']='pass';rec['dynamic']['slots'][0]['status']='applied';rec['dynamic']['slots'][0]['value']='restore'
 import_files(p,fs+[payload('a.report.json',rec)])
 p.click('[data-tab=review]');assert p.locator('[data-check=alpha]').input_value()=='pass',(toast(p),p.locator('#current-name').inner_text())
 print('PASS scoped package and mixed report import',flush=True)
 # old report with whole loose package remains accepted after exact matching
 legacy=copy.deepcopy(rec);legacy['bundle']=[{**rec['bundle'][0],'path':'a.json'},{**rec['bundle'][0],'path':'b.json'}];legacy['review']['checks']['alpha']='fail'
 report_in(p,legacy);assert p.locator('[data-check=alpha]').input_value()=='fail',toast(p)
 assert len(exp(p)['bundle'])==1
 print('PASS legacy whole-selection manifest restores and renormalizes',flush=True)
 # draft-only removal protection
 p.click('[data-tab=resources]');p.locator('.dyn-card[data-kind=text]').first.locator('textarea').fill('draft not applied')
 target=p.locator('.file-row:has(.file.active) .remove-file');prompts=[]
 def deny(d): prompts.append(d.message);d.dismiss()
 p.once('dialog',deny);target.click();p.wait_for_timeout(150)
 assert prompts and '动态替换' in prompts[0] and p.locator('#current-name').inner_text()=='a.json'
 print('PASS draft-only removal confirmation',flush=True)
 # invalid grid rollback (change geometry then invalid input from report)
 sample(p,'sparkle-sprite.png');p.click('[data-tab=resources]');rec=exp(p)
 bad=copy.deepcopy(rec);bad['grid']['columns']=17;bad['review']['checks']['scene']='pass'
 report_in(p,bad);assert p.locator('#grid-columns').input_value()=='6'
 assert exp(p)['review']['checks']['scene']=='pending'
 print('PASS grid restore rollback',flush=True)
 # original private picture restored as pending -> old pass becomes pending.
 sample(p,'pag-image.pag');p.click('[data-tab=resources]');img=p.locator('.dyn-card[data-kind=image]').first
 img.locator('input[type=file]').set_input_files(str(root/'public/samples/scope-mascot.png'));p.wait_for_timeout(300)
 img=p.locator('.dyn-card[data-kind=image]').first;img.locator('[data-apply]').click();p.wait_for_timeout(650)
 p.click('[data-tab=review]');p.locator('[data-check=dynamic]').select_option('pass');r=exp(p)
 assert any(x.get('image',{}).get('sha256') for x in r['dynamic']['slots'] if x.get('image'))
 report_in(p,r);assert p.locator('[data-check=dynamic]').input_value()=='pending'
 p.click('[data-tab=resources]');assert '待补图' in p.locator('.dyn-counters').inner_text()
 print('PASS missing private image cannot preserve old pass',flush=True)
 # oversized header rejected before decoding dynamic image.
 img=p.locator('.dyn-card[data-kind=image]').first
 # reset pending so the hash mismatch does not mask header rejection
 img.locator('[data-reset]').click();img=p.locator('.dyn-card[data-kind=image]').first
 data=bytearray((root/'public/samples/scope-mascot.png').read_bytes());data[16:24]=struct.pack('>II',8192,8192)
 img.locator('input[type=file]').set_input_files({'name':'big.png','mimeType':'image/png','buffer':bytes(data)});p.wait_for_timeout(350)
 assert '16MP' in toast(p),toast(p)
 print('PASS oversized image header blocked',flush=True)
 # Spine action and skin remain attached to the entry when switching materials.
 sample(p,'scope-mascot.json');p.click('[data-tab=resources]')
 p.locator('#spine-action').select_option('hello');p.wait_for_timeout(150)
 p.locator('#spine-skin').select_option('tiny');p.wait_for_timeout(150)
 sample(p,'星光礼盒.json');sample(p,'scope-mascot.json');p.click('[data-tab=resources]')
 assert p.locator('#spine-action').input_value()=='hello'
 assert p.locator('#spine-skin').input_value()=='tiny'
 print('PASS Spine selected action and skin follow entry',flush=True)
 # built-in samples render end-to-end after package isolation and budget changes.
 for name in ['星光礼盒.json','PAG_LOGO.pag','rose.svga','vap-gift.mp4','yyeva-gift.mp4','scope-mascot.json','sparkle-sprite.png','sparkle.apng','sparkle.webp','sparkle.gif','pag-text.pag','pag-image.pag']:
  sample(p,name);assert p.locator('#frame-label').inner_text().startswith('FRAME 000'),name
  print('PASS sample',name,flush=True)
 assert not errors,errors
 print('ALL PASS no page errors',flush=True);b.close()
