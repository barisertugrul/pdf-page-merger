// Page ordering and merging. No DOM access, so it runs in the browser and in Node tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./vendor/pdf-lib.min.js'));
  } else {
    root.PageMerger = factory(root.PDFLib);
  }
})(typeof self !== 'undefined' ? self : this, function (PDFLib) {
  'use strict';

  /** A complete scan has as many even pages as odd ones, or exactly one fewer. */
  function countsMatch(oddCount, evenCount) {
    return oddCount === evenCount || oddCount === evenCount + 1;
  }

  /** Interleaves both sources; leftover pages of the longer one go to the end. */
  function planOrder(oddCount, evenCount, { reverseOdd = false, reverseEven = false } = {}) {
    const order = [];
    for (let i = 0; i < Math.max(oddCount, evenCount); i++) {
      if (i < oddCount) order.push({ source: 'odd', index: reverseOdd ? oddCount - 1 - i : i });
      if (i < evenCount) order.push({ source: 'even', index: reverseEven ? evenCount - 1 - i : i });
    }
    return order;
  }

  const stripExtension = (name) => name.normalize('NFC').replace(/\.pdf$/i, '');

  function sanitizeName(name) {
    return stripExtension(name.trim())
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
      .replace(/[. ]+$/, '');
  }

  /** "Test 1.pdf" + "Test 2.pdf" -> "Test" */
  function suggestName(oddName, evenName) {
    const a = stripExtension(oddName);
    const b = stripExtension(evenName);
    let length = 0;
    while (length < a.length && length < b.length && a[length] === b[length]) length++;
    let prefix = a.slice(0, length);
    // Do not keep half of a number: "scan 10" + "scan 11" -> "scan", not "scan 1".
    if (/\d/.test(a[length] || '') || /\d/.test(b[length] || '')) prefix = prefix.replace(/\d+$/, '');
    prefix = prefix.replace(/[\s\-_.(]+$/, '');
    if (prefix.length < 3) prefix = a;
    return prefix === a || prefix === b ? `${prefix} - birleşik` : prefix;
  }

  class PdfLoadError extends Error {
    constructor(code) {
      super(code);
      this.code = code; // 'not-pdf' | 'encrypted' | 'corrupt'
    }
  }

  async function loadPdf(bytes) {
    const header = String.fromCharCode(...bytes.subarray(0, 1024));
    if (!header.includes('%PDF-')) throw new PdfLoadError('not-pdf');
    try {
      const doc = await PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
      if (doc.getPageCount() === 0) throw new Error('no pages');
      return doc;
    } catch (error) {
      throw new PdfLoadError(/encrypted/i.test(error.message) ? 'encrypted' : 'corrupt');
    }
  }

  /** Copies pages as they are; image streams are not re-encoded. */
  async function mergePages(oddDoc, evenDoc, order) {
    const output = await PDFLib.PDFDocument.create();
    const copyFrom = async (doc, source) => {
      const indices = order.filter((page) => page.source === source).map((page) => page.index);
      const pages = await output.copyPages(doc, indices);
      return new Map(indices.map((index, i) => [index, pages[i]]));
    };
    const copied = { odd: await copyFrom(oddDoc, 'odd'), even: await copyFrom(evenDoc, 'even') };
    for (const { source, index } of order) output.addPage(copied[source].get(index));
    return output.save();
  }

  return { countsMatch, planOrder, sanitizeName, suggestName, loadPdf, mergePages, PdfLoadError };
});
