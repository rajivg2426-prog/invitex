/* Motion Engine unit tests (no browser): the 12 house designs, the designer JSON path the
 * marketplace will use, and the safety rules for designer artwork.
 * Run: node tests/motion-engine-test.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
const results = [];
const ok = (t, c, n = '') => { results.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + t + (n ? ' — ' + n : '')); };
const ctx = { console, matchMedia: () => ({ matches: false }) };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['js/themes.js', 'js/motion/engine.js', 'js/motion/designs.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
const { IXMotion, IXT } = ctx;

const house = IXMotion.list();
ok('12 house designs registered', house.length === 12, house.map((d) => d.id).join(', '));
ok('each house design is a normal InviteX theme (editor, guest page, share card all use it)', house.every((d) => IXT.THEMES[d.id] && IXT.THEMES[d.id].premium && IXT.THEMES[d.id].motif === 'pm-' + d.id));
ok('each design draws its own artwork from every palette', house.every((d) => IXT.THEMES[d.id].palettes.every((p) => { const m = IXT.motif('pm-' + d.id, p); return /^<svg/.test(m.hero || m.corner) && m.divider; })));
ok('12 different opening scenes', new Set(house.map((d) => d.opener.scene)).size === 12);
ok('12 different ambient effects', new Set(house.map((d) => d.ambient.kind)).size === 12);
ok('every scene opens in 4.5 seconds or less', house.every((d) => d.opener.duration <= 4500));
ok('every palette has readable text (contrast at least 4.5:1)', house.every((d) => d.palettes.every((p) => IXMotion.contrast(p.bg, p.text) >= 4.5)));
ok('the opening keeps the ids the guest page needs', house.every((d) => { const h = IXMotion.openerHTML(d.id, { palette: IXT.THEMES[d.id].palettes[0], title: 'A & B', openLabel: 'Open' }); return h.includes('id="opener"') && h.includes('id="openBtn"') && h.includes('pm-s-' + d.opener.scene); }));
ok('titles are escaped in scenes and previews', !IXMotion.openerHTML('rose-envelope', { palette: IXT.THEMES['rose-envelope'].palettes[0], title: '<img src=x onerror=alert(1)>' }).includes('<img') && !IXMotion.miniStage('scroll' in {} ? '' : 'emerald-vows', { palette: IXT.THEMES['emerald-vows'].palettes[0], title: '<script>x</script>' }).includes('<script>'));
ok('classic themes are untouched (14 of them)', Object.keys(IXT.THEMES).length === 26);

// ---- a marketplace designer's JSON ----
const json = fs.readFileSync('docs/examples/designer-motion-design.json', 'utf8');
const r = IXMotion.fromJSON(json);
ok('a designer JSON design is accepted and registered', r.ok && IXT.THEMES['d-ananya-jaipur-jharokha'] && IXMotion.get('d-ananya-jaipur-jharokha'), JSON.stringify(r.errors));
const m = IXT.motif('pm-d-ananya-jaipur-jharokha', IXT.THEMES['d-ananya-jaipur-jharokha'].palettes[0]);
ok('colour tokens are filled from the palette', m.hero.includes('#d98c6c') && !m.hero.includes('{{'));
ok('designer is credited on the theme', IXT.THEMES['d-ananya-jaipur-jharokha'].author.name === 'Ananya Studio, Jaipur');
ok('gallery metadata comes from the spec', IXMotion.galleryMeta().meta['d-ananya-jaipur-jharokha'].occ.includes('reception'));

// ---- safety ----
const evil = JSON.parse(json);
evil.id = 'd-evil-test';
evil.art.hero = '<svg viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)"><rect width="5" height="5" fill="{{accent}}"/></a><image href="https://tracker.example/x.png"/><foreignObject><iframe src="https://x"></iframe></foreignObject><rect style="fill:url(https://x/y)" width="1" height="1"/><use href="https://x/sprite.svg#a"/></svg>';
const er = IXMotion.fromJSON(evil);
const em = IXT.motif('pm-d-evil-test', IXT.THEMES['d-evil-test'].palettes[0]).hero;
ok('unsafe artwork is cleaned, not shown as is', er.ok && er.warnings.some((w) => /unsafe/.test(w)));
ok('no scripts, event handlers, links, images, iframes or external URLs survive', !/script|onload|javascript|href|<image|iframe|foreignObject|https?:|<use/i.test(em.replace(' xmlns="http://www.w3.org/2000/svg"', '')), em);
ok('safe shapes survive', /<rect width="5" height="5" fill="#b0405a"\/>/.test(em));
const fnSpec = JSON.parse(json); fnSpec.id = 'd-fn-test'; fnSpec.art.hero = () => '<svg></svg>';
ok('designers cannot send code as artwork', !IXMotion.register(fnSpec, { source: 'designer' }).ok);
const bad = JSON.parse(json); bad.id = 'd-bad-test'; bad.opener.scene = 'custom-js'; bad.opener.duration = 9000; bad.ambient.density = 500; bad.palettes[0].bg = 'red;background:url(x)';
const br = IXMotion.fromJSON(bad);
ok('unknown scenes, long openings, heavy effects and bad colours are refused', !br.ok && br.errors.length >= 4, br.errors.join(' | '));
const steal = JSON.parse(json); steal.id = 'palace-gold';
ok('a designer cannot replace an InviteX design', !IXMotion.fromJSON(steal).ok && IXMotion.get('palace-gold')._source === 'house');
const steal2 = JSON.parse(json); steal2.id = 'royal-maroon';
ok('…or a classic theme', !IXMotion.fromJSON(steal2).ok && !IXT.THEMES['royal-maroon'].premium);
const anon = JSON.parse(json); anon.id = 'd-anon-test'; delete anon.author;
ok('designer designs must say who made them', !IXMotion.fromJSON(anon).ok);
ok('broken JSON is refused with a reason', /Not valid JSON/.test(IXMotion.fromJSON('{oops').errors[0]));

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
