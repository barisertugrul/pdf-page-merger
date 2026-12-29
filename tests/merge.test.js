const test = require('node:test');
const assert = require('node:assert/strict');
const { PDFDocument } = require('../vendor/pdf-lib.min.js');
const M = require('../merge.js');

const label = (order) => order.map((p) => `${p.source[0]}${p.index}`).join(' ');

// Page width identifies each page after merging.
async function makePdf(widths) {
  const doc = await PDFDocument.create();
  widths.forEach((w) => doc.addPage([w, 500]));
  return M.loadPdf(await doc.save());
}
const widthsOf = async (bytes) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getWidth());

test('interleaves equal counts', () => assert.equal(label(M.planOrder(2, 2)), 'o0 e0 o1 e1'));
test('odd source may have one extra page', () => assert.equal(label(M.planOrder(2, 1)), 'o0 e0 o1'));
test('reverses each source separately', () => {
  assert.equal(label(M.planOrder(3, 3, { reverseEven: true })), 'o0 e2 o1 e1 o2 e0');
  assert.equal(label(M.planOrder(2, 2, { reverseOdd: true })), 'o1 e0 o0 e1');
});
test('leftover pages go to the end', () => {
  assert.equal(label(M.planOrder(1, 3)), 'o0 e0 e1 e2');
  assert.equal(label(M.planOrder(3, 1)), 'o0 e0 o1 o2');
});
test('detects mismatched counts', () => {
  assert.deepEqual([[3, 3], [3, 2], [2, 3], [4, 2]].map(([a, b]) => M.countsMatch(a, b)), [true, true, false, false]);
});
test('suggests an output name', () => {
  assert.equal(M.suggestName('Frostig Görsel Algı Testi 1.pdf', 'Frostig Görsel Algı Testi 2.pdf'), 'Frostig Görsel Algı Testi');
  assert.equal(M.suggestName('scan 10.pdf', 'scan 11.pdf'), 'scan');
  assert.equal(M.suggestName('Rapor 2025 tek.pdf', 'Rapor 2025 çift.pdf'), 'Rapor 2025');
  assert.equal(M.suggestName('Belge.pdf', 'Belge 2.pdf'), 'Belge - birleşik');
  assert.equal(M.suggestName('abc.pdf', 'xyz.pdf'), 'abc - birleşik');
});
test('sanitizes file names', () => assert.equal(M.sanitizeName(' a/b:c?.pdf '), 'a_b_c_'));
test('merges pages in order', async () => {
  const out = await M.mergePages(await makePdf([101, 103, 105]), await makePdf([106, 104, 102]), M.planOrder(3, 3, { reverseEven: true }));
  assert.deepEqual(await widthsOf(out), [101, 102, 103, 104, 105, 106]);
});
test('leaves out pages missing from the order', async () => {
  const out = await M.mergePages(await makePdf([101, 103]), await makePdf([102, 104]), M.planOrder(2, 2).slice(0, -1));
  assert.deepEqual(await widthsOf(out), [101, 102, 103]);
});
test('rejects bad files with a clear code', async () => {
  const bytes = (s) => new TextEncoder().encode(s);
  await assert.rejects(M.loadPdf(bytes('hello')), { code: 'not-pdf' });
  await assert.rejects(M.loadPdf(bytes('%PDF-1.4\ngarbage')), { code: 'corrupt' });
  const encrypted = '%PDF-1.4\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n2 0 obj\n<</Type/Pages/Kids[]/Count 0>>\nendobj\n3 0 obj\n<</Filter/Standard>>\nendobj\ntrailer\n<</Root 1 0 R/Encrypt 3 0 R>>\n%%EOF';
  await assert.rejects(M.loadPdf(bytes(encrypted)), { code: 'encrypted' });
});
