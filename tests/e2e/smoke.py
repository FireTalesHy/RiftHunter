"""Test navigateur : parcours complet (menu -> combat -> carte -> mort -> relance -> sauvegarde).
Usage : python3 tests/e2e/smoke.py [dossier_captures]   (lance son propre serveur local)"""
import sys, os, time, threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/rift-shots'
os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
handler = functools.partial(Quiet, directory=ROOT)
srv = socketserver.TCPServer(('127.0.0.1', 0), handler)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{port}/index.html'

errors = []
fails = []
def check(cond, msg):
    print(('OK   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)

def kill_player(page, cause):
    # ferme un éventuel choix de carte en cours puis fait mourir le héros (invulnérabilité retirée)
    for _ in range(10):
        if page.evaluate("window.__rift.game.state") == 'levelup':
            page.keyboard.press('Digit1'); page.wait_for_timeout(350)
            continue
        page.evaluate("(c) => { const g = window.__rift.game; g.player.invuln = 0; g.hurtPlayer(1e9, c); }", cause)
        if page.evaluate("window.__rift.game.state") == 'dead': return
        page.wait_for_timeout(100)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL); page.wait_for_function('window.__rift')
    page.screenshot(path=f'{OUT}/1-menu.png')
    check(page.locator('#btn-play').is_visible(), 'menu : bouton JOUER visible')
    st = page.evaluate('window.__rift.save.favorites')
    check(st == ['lame_affutee', 'orbe_gardien', 'souverain_sang', 'tempete_acier'], 'favorites préconfigurées')

    # deck favori
    page.click('#btn-deck'); page.wait_for_selector('.card-grid .card')
    page.screenshot(path=f'{OUT}/2-deck.png')
    cards = page.locator('.card-grid .card:not(.locked)')
    check(page.locator('.card.fav').count() == 4, 'deck : 4 favorites affichées')
    page.click('[data-card=frappe_vive]')
    check(page.evaluate('window.__rift.save.favorites.length') == 5, 'deck : 5e favorite ajoutée')
    page.click('[data-card=gel_runique]')
    check(page.evaluate('window.__rift.save.favorites.length') == 5, 'deck : limite de 5 respectée')
    page.click('[data-card=frappe_vive]')  # retire
    page.click('#btn-back')
    page.click('#btn-upgrades'); page.wait_for_selector('.upgrade')
    page.screenshot(path=f'{OUT}/3-upgrades.png')
    page.click('#btn-back')

    # jouer
    page.click('#btn-play')
    page.wait_for_function("window.__rift.game.state === 'running'")
    check(True, 'une partie démarre en un clic')
    # joystick tactile : glisser dans la zone de gauche
    x0, y0 = page.evaluate('window.__rift.game.player.x'), page.evaluate('window.__rift.game.player.y')
    page.mouse.move(80, 600); page.mouse.down(); page.mouse.move(160, 560, steps=5)
    page.wait_for_timeout(800)
    page.screenshot(path=f'{OUT}/4-joystick.png')
    x1 = page.evaluate('window.__rift.game.player.x')
    check(x1 > x0 + 50, f'joystick : le héros se déplace ({x0:.0f} -> {x1:.0f})')
    page.mouse.up()
    page.wait_for_timeout(300)
    # clavier
    page.keyboard.down('KeyS'); page.wait_for_timeout(400); page.keyboard.up('KeyS')
    page.wait_for_timeout(5000)
    page.screenshot(path=f'{OUT}/5-combat.png')
    g = page.evaluate('({t:window.__rift.game.time, e:window.__rift.game.enemies.length, k:window.__rift.game.kills, hp:window.__rift.game.player.hp})')
    print('   état après 7 s :', g)
    check(g['t'] > 5, 'le temps de jeu avance')

    # montée de niveau
    page.evaluate('window.__rift.game.addXp(window.__rift.game.xpNeed)')
    page.wait_for_selector('.levelup .card')
    t0 = page.evaluate('window.__rift.game.time')
    page.wait_for_timeout(600)
    check(page.evaluate('window.__rift.game.time') == t0, 'montée de niveau : simulation figée')
    check(page.locator('.levelup .card').count() == 3, 'trois cartes proposées')
    page.screenshot(path=f'{OUT}/6-levelup.png')
    page.keyboard.press('Digit1')
    page.wait_for_function("window.__rift.game.state === 'running'")
    check(page.locator('.levelup').count() == 0, 'choix appliqué, le combat reprend')

    # pause
    page.keyboard.press('Escape')
    page.wait_for_selector('#btn-resume')
    page.screenshot(path=f'{OUT}/7-pause.png')
    tp = page.evaluate('window.__rift.game.time'); page.wait_for_timeout(500)
    check(page.evaluate('window.__rift.game.time') == tp, 'pause : simulation figée')
    page.click('#btn-resume')
    check(page.evaluate("window.__rift.game.state") == 'running', 'reprise')

    # boss : on saute à la fin de la manche
    page.evaluate('window.__rift.game.time = 269; window.__rift.game.player.hp = window.__rift.game.player.maxHp = 5000; window.__rift.game.spawner.skipToBoss()')
    page.wait_for_function('window.__rift.game.boss', timeout=8000)
    page.wait_for_timeout(2500)
    page.screenshot(path=f'{OUT}/8-boss.png')
    check(page.locator('.boss-bar:not(.hidden)').count() == 1, 'barre de vie du boss affichée')
    # mort
    kill_player(page, 'Test de défaite')
    page.wait_for_selector('.results')
    page.screenshot(path=f'{OUT}/9-results.png')
    check('Test de défaite' in page.inner_text('.cause'), 'résultat : cause de la défaite affichée')
    coins = page.evaluate('window.__rift.save.coins')
    # recommencer sans recharger
    page.click('#btn-again')
    page.wait_for_function("window.__rift.game.state === 'running' && window.__rift.game.time < 1")
    check(True, 'recommencer relance une partie sans recharger')
    kill_player(page, 'x')
    page.wait_for_selector('.results')
    page.click('#btn-menu')

    # persistance
    best = page.evaluate('window.__rift.save.bestTime')
    page.reload(); page.wait_for_function('window.__rift')
    page.evaluate("document.querySelector('.login-pop')?.remove()")
    check(page.evaluate('window.__rift.save.bestTime') == best and best > 200, f'record conservé après rechargement ({best:.0f} s)')
    check(page.evaluate('window.__rift.save.coins') >= coins, 'pièces conservées')
    page.screenshot(path=f'{OUT}/10-menu-after.png')

    # paysage / ordinateur
    page.set_viewport_size({'width': 1280, 'height': 720})
    page.click('#btn-play'); page.wait_for_timeout(3000)
    page.keyboard.down('KeyD'); page.wait_for_timeout(500); page.keyboard.up('KeyD')
    page.wait_for_timeout(2500)
    page.screenshot(path=f'{OUT}/11-desktop.png')
    check(page.evaluate('window.__rift.game.player.x') > 50, 'clavier : déplacement sur ordinateur')
    # charge : ~70 ennemis à l'écran, mesure de la cadence d'images
    page.evaluate("""(() => { const g = window.__rift.game; g.player.maxHp = g.player.hp = 1e9; const sp = g.spawner;
        for (let i = 0; i < 90; i++) { const a = i * 0.7, d = 140 + (i % 9) * 22; sp.spawnEnemy(['charognard','traqueur','scindeur','kamikaze','arbaletrier'][i % 5], g.player.x + Math.cos(a) * d, g.player.y + Math.sin(a) * d, false, 'test'); }
        Object.assign(g.ranks, { fleche_enflammee: 2, fleche_electrique: 2, fleche_explosive: 1, tempete_acier: 2, frappe_vive: 4 }); g.recomputeStats(); })()""")
    page.wait_for_timeout(3000)
    perf = page.evaluate("""() => new Promise(r => { let n = 0; const t0 = performance.now();
        const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r({fps: n / 3, enemies: window.__rift.game.enemies.length}); };
        requestAnimationFrame(f); })""")
    print('   charge :', perf, '(rendu logiciel sans GPU)')
    check(perf['enemies'] <= 82, 'plafond d\'ennemis respecté en charge')
    check(perf['fps'] > 15, f"cadence acceptable même sans GPU ({perf['fps']:.0f} i/s)")
    # PWA
    sw = page.evaluate("navigator.serviceWorker.getRegistration().then(r => !!r)")
    check(sw, 'service worker enregistré')
    man = page.evaluate("fetch('manifest.webmanifest').then(r => r.json()).then(j => j.icons.length)")
    check(man >= 2, 'manifeste PWA lisible')
    # effets réduits
    page.evaluate("window.__rift.game.abandon()")
    page.wait_for_timeout(200)
    b.close()

check(not errors, f'aucune erreur console ({errors[:3]})')
srv.shutdown()
print(f'\n{len(fails)} échec(s)')
sys.exit(1 if fails else 0)
