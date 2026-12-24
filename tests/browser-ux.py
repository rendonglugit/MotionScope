"""Visual/interaction smoke tests on actual browser entry point. Requires Playwright."""
from pathlib import Path
import json, os, math
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def wait(page): page.wait_for_selector('#loading:not(.visible)',state='attached',timeout=35000); page.wait_for_timeout(220)
def config(page):
    with page.expect_download(timeout=20000) as d: page.click('#export-top')
    return json.loads(Path(d.value.path()).read_text())
def dimensions(page,selector): return page.locator(selector).bounding_box()
def field(page,selector,value):
    page.locator(selector).fill(str(value));page.locator(selector).press('Tab');page.wait_for_timeout(100)
def pause(page):
    if page.locator('#play').get_attribute('aria-label')=='暂停': page.click('#play')
def sample(page,name): page.locator('[data-library=demo]').click();page.locator('.file[title="'+name+'"]').click();wait(page);pause(page)
def check_width(page,w):
    assert page.evaluate('document.documentElement.scrollWidth')<=w,(w,page.evaluate('document.documentElement.scrollWidth'))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    url=os.getenv('MOTIONSCOPE_URL','http://127.0.0.1:4173')
    p=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url);wait(p);pause(p);check_width(p,1440)
    assert not p.locator('#container-toggle').is_visible()
    assert not p.locator('#resize-controls').is_visible()
    p.click('[data-bg=white]')
    p.click('[data-stage-mode=phone]')
    assert p.locator('#scene-inspector').is_visible()
    p.locator('#scene-preset').select_option('room')
    p.locator('#device-model').select_option('android2400')
    field(p,'#container-w',420);field(p,'#container-h',240);field(p,'#container-x',-80);field(p,'#container-y',2100)
    p.locator('#container-fit').select_option('cover');p.click('#bounds')
    assert p.locator('#resize-controls').is_visible()
    assert p.locator('#artboard').evaluate("e=>getComputedStyle(e).overflow")=='hidden'
    p.click('#focus-player');assert not p.locator('#resize-controls').is_visible()
    p.wait_for_timeout(100);box=dimensions(p,'#scene-viewport');art=dimensions(p,'#artboard')
    assert abs((art['x']+art['width']/2)-(box['x']+box['width']/2))<2,(box,art)
    assert abs((art['y']+art['height']/2)-(box['y']+box['height']/2))<2,(box,art)
    p.screenshot(path='/tmp/ms-phone-focused.png')
    p.click('#focus-player')
    p.screenshot(path='/tmp/ms-phone-layout.png')
    p.click('[data-stage-mode=inspect]')
    assert p.locator('#stage').get_attribute('data-bg')=='white'
    assert not p.locator('#resize-controls').is_visible()
    before=config(p)['settings'];art=dimensions(p,'#artboard')
    p.mouse.move(art['x']+art['width']/2,art['y']+art['height']/2);p.mouse.down();p.mouse.move(art['x']+art['width']/2+50,art['y']+art['height']/2+30);p.mouse.up()
    after=config(p)['settings'];assert [before[k] for k in ['containerX','containerY','containerWidth','containerHeight']]==[after[k] for k in ['containerX','containerY','containerWidth','containerHeight']]
    p.click('[data-stage-mode=phone]');assert p.locator('#stage').get_attribute('data-bg')=='room';assert p.locator('#container-w').input_value()=='420'
    print('PASS isolated mode controls, focus centered, cover clipped, dual background',flush=True)
    p.click('[data-tab=review]');p.locator('[data-check=scene]').select_option('pass');p.locator('[data-check=spec]').select_option('pass')
    p.click('[data-tab=scene]');field(p,'#container-w',480)
    p.click('[data-tab=review]');assert p.locator('[data-check=scene]').input_value()=='pending';assert p.locator('[data-check=spec]').input_value()=='pass'
    p.locator('#mark-note').fill('draft note')
    p.click('[data-tab=overview]');p.click('[data-tab=review]');assert p.locator('#mark-note').input_value()=='draft note'
    p.click('[data-tab=scene]');p.locator('#scene-input').set_input_files(str(ROOT/'public/samples/scope-mascot.png'));p.wait_for_timeout(400)
    assert p.locator('#stage').get_attribute('data-bg')=='scene'
    # Scene image and geometry stay with the original material only.
    sample(p,'PAG_LOGO.pag');assert p.locator('#stage').get_attribute('data-bg')=='checker'
    sample(p,'星光礼盒.json');assert p.locator('#stage').get_attribute('data-bg')=='scene'
    p.click('[data-tab=review]');p.locator('[data-check=scene]').select_option('pass')
    report=config(p);assert report['sceneScreenshot']['included'] is False
    p.locator('#config-input').set_input_files({'name':'same.motion.json','mimeType':'application/json','buffer':json.dumps(report).encode()});wait(p)
    assert p.locator('#stage').get_attribute('data-bg')=='checker'
    assert p.locator('[data-check=scene]').input_value()=='pending'
    print('PASS material-scoped layouts and screenshot report invalidation, review note draft',flush=True)
    p.click('[data-stage-mode=inspect]');p.click('#range-toggle');field(p,'#range-a',0.5);field(p,'#range-b',1.5);p.click('#apply-range');p.wait_for_timeout(100)
    p.click('#first');p.wait_for_timeout(120);p.click('#play');p.wait_for_timeout(100);pause(p)
    assert 0.5<=config(p)['settings']['time']<=1.5
    p.click('#first');p.wait_for_timeout(150);p.locator('#stage').click();p.keyboard.press('Space');p.wait_for_timeout(150);pause(p)
    assert 0.5<=config(p)['settings']['time']<=1.5
    p.click('#pin-frame');p.wait_for_timeout(500);assert p.locator('#compare-frame').is_enabled();p.click('#compare-frame');p.wait_for_selector('#dialog[open]');p.click('#dialog-close')
    print('PASS unified A-B playback entry, pin and compare',flush=True)
    assert not errors,errors
    for w,h,theme in [(1024,768,'dark'),(390,844,'light'),(320,720,'dark')]:
        q=b.new_page(viewport={'width':w,'height':h},color_scheme=theme)
        q.on('pageerror',lambda e:errors.append(str(e)));q.goto(url);wait(q);pause(q);check_width(q,w)
        q.click('[data-view=library]');assert q.locator('.sidebar').is_visible();check_width(q,w)
        q.click('[data-library=local]');assert q.locator('[data-empty-import]').is_visible()
        q.click('[data-library=demo]');q.locator('.file[title="星光礼盒.json"]').click();wait(q)
        q.click('[data-stage-mode=phone]');check_width(q,w)
        if w<768:
            assert q.locator('#container-toggle').is_visible();q.click('#container-toggle')
        assert q.locator('#scene-inspector').is_visible()
        q.locator('#scene-preset').select_option('live');check_width(q,w)
        q.click('[data-tab=resources]');assert q.locator('.dynamic-workbench').is_visible();check_width(q,w)
        q.click('[data-tab=review]');assert q.locator('#review-counters').is_visible();check_width(q,w)
        q.click('[data-view=preview]');check_width(q,w)
        q.screenshot(path=f'/tmp/ms-final-mobile-{w}.png',full_page=True);q.close()
        print('PASS responsive',w,theme,flush=True)
    assert not errors,errors
    b.close()
