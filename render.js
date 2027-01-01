// Renders a 2-slide Instagram carousel (1080x1350) from a question JSON file.
// Usage: node render.js posts/2026-12-24.json  -> writes posts/2026-12-24-q.png and -a.png
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const css = `
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1350px;font-family:Inter,'DejaVu Sans',sans-serif;color:#0f1b2d;background:#f6f4ef;}
.wrap{position:relative;width:100%;height:100%;padding:84px 84px 72px;display:flex;flex-direction:column}
.bar{position:absolute;left:0;top:0;width:100%;height:18px;background:#0e5c63}
.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:44px}
.tag{font-size:26px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#0e5c63}
.topic{font-size:26px;font-weight:600;color:#fff;background:#0e5c63;padding:10px 22px;border-radius:40px}
.title{font-family:'Inter Display',Inter,sans-serif;font-size:72px;font-weight:800;line-height:1.02;margin-bottom:36px;letter-spacing:-.01em}
.stem{font-size:var(--stem);line-height:1.38;font-weight:500;margin-bottom:40px}
.choices{display:flex;flex-direction:column;gap:16px}
.ch{display:flex;gap:22px;align-items:center;background:#fff;border:2px solid #e2ddd2;border-radius:18px;padding:18px 26px;font-size:var(--ch);font-weight:500}
.ch b{flex:none;width:52px;height:52px;border-radius:50%;background:#0f1b2d;color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px}
.ch.ok{border-color:#0e5c63;background:#e3f1ef}
.ch.ok b{background:#0e5c63}
.ans{font-family:'Inter Display',Inter,sans-serif;font-size:60px;font-weight:800;line-height:1.08;margin-bottom:30px;color:#0e5c63}
.exp{font-size:var(--exp);line-height:1.42;font-weight:450;margin-bottom:34px}
.pearl{background:#0f1b2d;color:#fff;border-radius:22px;padding:30px 36px;font-size:30px;line-height:1.38}
.pearl span{display:block;font-size:22px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#7fd1c7;margin-bottom:10px}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-size:26px;font-weight:600;color:#5b6575;padding-top:30px}
.foot .h{color:#0f1b2d;font-weight:800}
.swipe{color:#0e5c63;font-weight:700}
.tipt{font-family:'Inter Display',Inter,sans-serif;font-size:var(--tt);font-weight:800;line-height:1.08;margin-bottom:34px;letter-spacing:-.01em}
.body p{font-size:var(--bd);line-height:1.42;font-weight:450;margin-bottom:22px}
.body p b{color:#0e5c63}
`;

function size(text, big, small, limit) {
  return text.length > limit ? small : big;
}

function qSlide(p) {
  const choices = Object.entries(p.choices)
    .map(([k, v]) => `<div class="ch"><b>${esc(k)}</b><div>${esc(v)}</div></div>`).join('');
  const stemSize = size(p.stem, '38px', '32px', 330);
  const chSize = Object.values(p.choices).join('').length > 200 ? '28px' : '32px';
  return `<div class="wrap" style="--stem:${stemSize};--ch:${chSize}"><div class="bar"></div>
    <div class="head"><div class="tag">Question of the day</div><div class="topic">${esc(p.topic)}</div></div>
    <div class="stem">${esc(p.stem)}</div>
    <div class="choices">${choices}</div>
    <div class="foot"><div class="h">@boardsrapidreview</div><div class="swipe">Swipe for answer →</div></div></div>`;
}

function aSlide(p) {
  const expSize = size(p.explanation, '34px', '29px', 420);
  return `<div class="wrap" style="--exp:${expSize}"><div class="bar"></div>
    <div class="head"><div class="tag">Answer</div><div class="topic">${esc(p.topic)}</div></div>
    <div class="ans">${esc(p.answer)}. ${esc(p.choices[p.answer])}</div>
    <div class="exp">${esc(p.explanation)}</div>
    ${p.pearl ? `<div class="pearl"><span>High-yield pearl</span>${esc(p.pearl)}</div>` : ''}
    <div class="foot"><div class="h">@boardsrapidreview</div><div>Follow for a daily question</div></div></div>`;
}

function tipSlide(p) {
  const text = p.body.join(' ');
  const bd = text.length > 520 ? '28px' : text.length > 380 ? '31px' : '34px';
  const tt = p.title.length > 48 ? '54px' : '64px';
  const body = p.body.map((t) => `<p>${esc(t).replace(/^([^:]{2,40}):/, '<b>$1:</b>')}</p>`).join('');
  return `<div class="wrap" style="--bd:${bd};--tt:${tt}"><div class="bar"></div>
    <div class="head"><div class="tag">High-yield tip</div><div class="topic">${esc(p.topic)}</div></div>
    <div class="tipt">${esc(p.title)}</div>
    <div class="body">${body}</div>
    ${p.pearl ? `<div class="pearl"><span>Exam tip</span>${esc(p.pearl)}</div>` : ''}
    <div class="foot"><div class="h">@boardsrapidreview</div><div>Save this for review</div></div></div>`;
}

(async () => {
  const file = process.argv[2];
  if (!file) { console.error('usage: node render.js <post.json>'); process.exit(1); }
  const p = JSON.parse(fs.readFileSync(file, 'utf8'));
  const isTip = p.type === 'tip';
  const need = isTip ? ['topic', 'title', 'body'] : ['topic', 'stem', 'choices', 'answer', 'explanation'];
  for (const k of need) {
    if (!p[k]) throw new Error(`missing field: ${k}`);
  }
  if (!isTip && !p.choices[p.answer]) throw new Error('answer letter not in choices');
  const base = file.replace(/\.json$/, '');
  const slides = isTip ? [['', tipSlide(p)]] : [['-q', qSlide(p)], ['-a', aSlide(p)]];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (const [suffix, body] of slides) {
    await page.setContent(`<!DOCTYPE html><html><head><style>${css}</style></head><body>${body}</body></html>`);
    // Fail loudly if content overflows the card.
    const overflow = await page.evaluate(() => document.querySelector('.wrap').scrollHeight > 1350);
    if (overflow) throw new Error(`${suffix || 'tip'} slide overflows; shorten the text`);
    const out = `${base}${suffix}.png`;
    await page.screenshot({ path: out });
    console.log('wrote', out);
  }
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
