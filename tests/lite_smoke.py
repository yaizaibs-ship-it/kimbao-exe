import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(1500)
        await pg.click('#random'); await pg.wait_for_timeout(200)
        await pg.click('.pick:nth-child(1) button[aria-label=Siguiente]'); await pg.screenshot(path='/tmp/lite_armario.png', full_page=True)
        await pg.click('[data-tab=texto]'); await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/lite_texto.png', full_page=True)
        await pg.click('[data-tab=foto]'); await pg.set_input_files('#ffile', '/tmp/foto.jpg'); await pg.wait_for_timeout(1200)
        print(await pg.inner_text('#finfo')); await pg.screenshot(path='/tmp/lite_foto.png', full_page=True)
        await pg.click('[data-tab=costura]'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/lite_costura.png', full_page=True)
        await pg.click('[data-tab=armario]'); await pg.click('#apply'); await pg.wait_for_timeout(300); print('toast:', await pg.inner_text('#toast'))
        print('\n'.join(errs) if errs else 'SIN ERRORES')
        await b.close()
asyncio.run(main())
