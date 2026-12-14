"""Parcours gacha : invocation x10, choix d'un héros de mêlée, partie dans un autre biome, missions.
Usage : python3 tests/e2e/gacha.py (sert le dossier du jeu sur un port libre)."""
import os, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []
def check(ok, msg): print(('OK  ' if ok else 'ÉCHEC'), msg); (None if ok else fails.append(msg))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 430, 'height': 860}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__rift')
    pg.wait_for_selector('#btn-summon')
    check(pg.evaluate('window.__rift.save.crystals') == 1600, 'cristaux de bienvenue')
    pg.click('#btn-summon'); pg.click('#btn-pull10'); pg.click('.sa-skip')
    pg.wait_for_selector('.pull-card')
    check(pg.locator('.pull-card').count() == 10, 'invocation ×10 : 10 cartes révélées')
    check(pg.locator('.pull-card.s4, .pull-card.s5').count() >= 1, 'au moins un 4★ dans un ×10')
    check(pg.evaluate('window.__rift.save.crystals') == 600, 'coût débité')
    pg.click('#btn-summon-ok'); pg.click('#btn-back')
    # donne un héros de mêlée et choisis-le
    pg.evaluate("window.__rift.save.heroes.vex = { awaken: 0 }")
    pg.click('#btn-heroes'); pg.click('[data-hero=vex]'); pg.click('#btn-choose')
    check(pg.evaluate('window.__rift.save.hero') == 'vex', 'héros choisi')
    pg.click('#tab-relics')
    if pg.locator('.relic-card').count():
        pg.locator('.relic-card').first.click()
        check(pg.evaluate('window.__rift.save.equipped.filter(Boolean).length') == 1, 'relique équipée')
    pg.click('#btn-back')
    pg.evaluate("Object.assign(window.__rift.save.biomes, { cryptes: { best: 2 }, glacier: { best: 0 } })")
    pg.click('#btn-expedition'); pg.click('[data-biome=glacier]'); pg.click('#btn-depart')
    pg.wait_for_function("window.__rift.game.state === 'running'")
    check(pg.evaluate('window.__rift.game.biome.id') == 'glacier' and pg.evaluate('window.__rift.game.stats.weapon') == 'scythe', 'partie lancée : Vex au Glacier')
    pg.evaluate("(() => { const g = window.__rift.game; g.player.hp = g.player.maxHp = 1e9; g.xpNeed = 1e9; })()")
    pg.wait_for_timeout(9000)
    check(pg.evaluate('window.__rift.game.kills') > 0, 'la faux élimine des ennemis')
    pg.evaluate("window.__rift.game.player.hp = 1; window.__rift.game.player.maxHp = 1; window.__rift.game.player.invuln = 0; window.__rift.game.hurtPlayer(99, 'Test')")
    pg.wait_for_selector('.results')
    check('💎' in pg.inner_text('.res-crystals'), 'résultats : cristaux gagnés affichés')
    pg.click('#btn-menu'); pg.click('#btn-missions'); pg.wait_for_selector('.mission')
    check(pg.locator('.mission').count() == 3, 'trois missions quotidiennes')
    check(not errs, f'aucune erreur console ({errs[:3]})')
    b.close()
print(f'\n{len(fails)} échec(s)')
raise SystemExit(1 if fails else 0)
