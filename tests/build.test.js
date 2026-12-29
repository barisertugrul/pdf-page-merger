const test = require('node:test');
const assert = require('node:assert/strict');
const { renderHtml } = require('../build.js');
const { version } = require('../package.json');

const html = `<script src="app.js"></script>
<!--zip-only-->
ZIP
<!--/zip-only-->
<!--site-only
<a href="{{zipUrl}}">SITE</a>
site-only-->
<!--version-->`;

test('site edition links to the ZIP and versions its assets', () => {
  const out = renderHtml(html, { site: true, zipUrl: 'download/x.zip' });
  assert.match(out, /<a href="download\/x\.zip">SITE<\/a>/);
  assert.ok(out.includes(`app.js?v=${version}`));
  assert.doesNotMatch(out, /ZIP|<!--/);
});
test('ZIP edition has no site-only content', () => {
  const out = renderHtml(html, { site: false });
  assert.match(out, /ZIP/);
  assert.match(out, /src="app\.js"/);
  assert.doesNotMatch(out, /SITE|<!--/);
});
test('rejects an unclosed marker', () => assert.throws(() => renderHtml('<!--site-only x', { site: true, zipUrl: 'x' })));
