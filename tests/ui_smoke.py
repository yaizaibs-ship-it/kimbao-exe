import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs=[]
        for name,vp in [('desktop',{'width':1280,'height':900}),('iphone',{'width':390,'height':844})]:
            pg = await b.new_page(viewport=vp, device_scale_factor=2 if name=='iphone' else 1)
            pg.on('console', lambda m: errs.append(f'{name} console {m.type}: {m.text}') if m.type in ('error','warning') else None)
            pg.on('pageerror', lambda e: errs.append(f'{name} pageerror: {e}'))
            await pg.goto('http://localhost:8765/completa.html'); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'/tmp/ui_{name}_armario.png', full_page=False)
            # demo + acciones
            await pg.evaluate("localStorage.setItem('kimbao.demo','true')"); await pg.reload(); await pg.wait_for_timeout(2000)
            await pg.click('text=Outfit aleatorio'); await pg.wait_for_timeout(300)
            await pg.click('text=Aplicar look'); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'/tmp/ui_{name}_armario2.png')
            for app in ['Texto.exe','Cosiendo.exe','Creative.exe','Ajustes.exe','Bluetooth','Conversor.exe']:
                if name=='iphone': await pg.click('#start'); await pg.wait_for_timeout(200)
                await pg.click(f'.desk-icon:has-text("{app}")'); await pg.wait_for_timeout(900)
                await pg.screenshot(path=f'/tmp/ui_{name}_{app.split(".")[0].lower()}.png', full_page=(name=='iphone'))
        print('\n'.join(errs) if errs else 'SIN ERRORES DE CONSOLA')
        await b.close()
asyncio.run(main())
