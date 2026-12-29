(function () {
  'use strict';

  const { countsMatch, planOrder, sanitizeName, suggestName, loadPdf, mergePages } = window.PageMerger;
  const $ = (selector, parent = document) => parent.querySelector(selector);

  const EMPTY_TEXT = "PDF'i buraya bırak veya seç";
  const LOAD_ERRORS = {
    'not-pdf': 'Bu dosya bir PDF değil.',
    encrypted: 'Bu PDF şifreli. Önce korumasını kaldır.',
    corrupt: 'Bu PDF bozuk görünüyor, açılamadı.',
  };
  const THUMB_WIDTH = 300;

  const createSlot = (key) => ({
    root: $(`[data-slot="${key}"]`),
    data: null, // { file, doc, pageCount, preview, thumbs }
    reverse: false,
    loadId: 0,
  });
  const slots = { odd: createSlot('odd'), even: createSlot('even') };
  const ui = {
    output: $('#output'), warning: $('#warning'), name: $('#name'), trim: $('#trim'),
    steps: $('#steps'), hint: $('#hint'), restart: $('#restart'),
    merge: $('#merge'), status: $('#status'), preview: $('#preview'), swap: $('#swap'),
  };
  let refreshId = 0;
  let busy = false;

  function setStatus(text, isError = false) {
    ui.status.textContent = text;
    ui.status.classList.toggle('error', isError);
  }

  // --- Guidance: always tells the user the next thing to do ---

  const HINTS = {
    start: 'Belgenin 1, 3, 5… sayfalarını içeren PDF\'i “Tek sayfalar” kutusuna bırak veya kutuya tıklayıp seç. Belgenin kapağı varsa kapak bu dosyadadır.',
    needOdd: 'Şimdi 1, 3, 5… sayfalarını içeren PDF\'i “Tek sayfalar” kutusuna ekle.',
    needEven: 'Şimdi 2, 4, 6… sayfalarını içeren PDF\'i “Çift sayfalar” kutusuna ekle.',
    check: 'Aşağıdaki küçük resimlerde sayfalar doğru sırada mı? Doğruysa “Birleştir ve indir” düğmesine bas. Çift sayfalar sondan başa geliyorsa o dosyanın “Ters sırada tarandı” kutusunu işaretle. Dosyalar karıştıysa “Yer değiştir” düğmesine bas.',
    warning: 'Önce aşağıdaki uyarıyı oku. Yanlış dosya eklediysen doğrusunu üzerine bırak. Dosyalar doğruysa sırayı kontrol edip devam edebilirsin.',
    done: 'PDF hazır. Tarayıcının indirme klasöründen açıp kontrol edebilirsin.',
  };

  function updateGuidance({ warning = false, done = false } = {}) {
    const hasOdd = Boolean(slots.odd.data);
    const hasEven = Boolean(slots.even.data);
    const ready = hasOdd && hasEven;
    const completed = [hasOdd, hasEven, done];
    const current = completed.indexOf(false);
    [...ui.steps.children].forEach((step, i) => {
      step.classList.toggle('completed', completed[i]);
      if (i === current) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    slots.odd.root.classList.toggle('next', current === 0);
    slots.even.root.classList.toggle('next', current === 1);
    let hint = 'start';
    if (done) hint = 'done';
    else if (ready) hint = warning ? 'warning' : 'check';
    else if (hasOdd) hint = 'needEven';
    else if (hasEven) hint = 'needOdd';
    ui.hint.textContent = HINTS[hint];
    ui.restart.hidden = !done;
  }

  // --- Slots ---

  function drawSlot(slot, message = '', isError = false) {
    const { root, data } = slot;
    root.classList.toggle('filled', Boolean(data));
    root.classList.toggle('error', isError);
    $('.file-name', root).textContent = data ? data.file.name : EMPTY_TEXT;
    $('.file-info', root).textContent = message || (data ? `${data.pageCount} sayfa` : '');
    $('.remove', root).hidden = !data;
    $('.reverse', root).checked = slot.reverse;
  }

  function releaseData(data) {
    if (data) data.preview.then((pdf) => pdf && pdf.destroy());
  }

  function clearSlot(slot) {
    slot.loadId++;
    releaseData(slot.data);
    slot.data = null;
  }

  async function openFile(slot, file) {
    if (busy) return;
    clearSlot(slot);
    const loadId = slot.loadId;
    drawSlot(slot, `${file.name} açılıyor…`);
    refresh();
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await loadPdf(bytes);
      if (loadId !== slot.loadId) return; // another file was chosen meanwhile
      slot.data = {
        file, doc, pageCount: doc.getPageCount(), thumbs: new Map(),
        // The preview is optional: merging still works if it cannot be drawn.
        preview: pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise.catch(() => null),
      };
      drawSlot(slot);
      suggestOutputName();
      refresh();
    } catch (error) {
      if (loadId !== slot.loadId) return;
      drawSlot(slot, `${file.name}: ${LOAD_ERRORS[error.code] || 'Dosya okunamadı.'}`, true);
    }
  }

  function suggestOutputName() {
    if (slots.odd.data && slots.even.data) {
      ui.name.value = suggestName(slots.odd.data.file.name, slots.even.data.file.name);
    }
  }

  // --- Thumbnails: drawn one at a time, only when scrolled into view ---

  let renderQueue = Promise.resolve();

  function getThumb(data, index) {
    if (!data.thumbs.has(index)) {
      const job = renderQueue.then(async () => {
        const pdf = await data.preview;
        if (!pdf) return null;
        const page = await pdf.getPage(index + 1);
        const viewport = page.getViewport({ scale: THUMB_WIDTH / page.getViewport({ scale: 1 }).width });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d', { willReadFrequently: true }), viewport }).promise;
        page.cleanup();
        return canvas;
      }).catch(() => null);
      renderQueue = job;
      data.thumbs.set(index, job);
    }
    return data.thumbs.get(index);
  }

  /** Ignores the outer edge, where scanners leave specks, and tolerates a few stray dots. */
  async function isBlank(data, index) {
    const canvas = await getThumb(data, index);
    if (!canvas) return false;
    const x = Math.round(canvas.width * 0.06);
    const y = Math.round(canvas.height * 0.06);
    const { data: px } = canvas.getContext('2d').getImageData(x, y, canvas.width - 2 * x, canvas.height - 2 * y);
    let marks = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (Math.min(px[i], px[i + 1], px[i + 2]) < 200) marks++;
    }
    return marks <= 3;
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      entry.target.drawThumb();
    }
  }, { rootMargin: '300px' });

  function drawPreview(order) {
    observer.disconnect();
    ui.preview.replaceChildren(...order.map((page, i) => {
      const { data } = slots[page.source];
      const item = document.createElement('li');
      item.className = page.source;
      const thumb = document.createElement('div');
      thumb.className = 'thumb';
      thumb.textContent = '…';
      const position = document.createElement('b');
      position.textContent = i + 1;
      const origin = document.createElement('span');
      origin.className = 'origin';
      origin.textContent = ` ${page.source === 'odd' ? 'Tek' : 'Çift'} dosya, s. ${page.index + 1}`;
      item.append(thumb, position, origin);
      item.drawThumb = async () => {
        const canvas = await getThumb(data, page.index);
        if (!item.isConnected) return;
        if (canvas) thumb.replaceChildren(canvas);
        else thumb.textContent = 'Önizleme yok';
      };
      observer.observe(item);
      return item;
    }));
  }

  // --- Output ---

  function getOrder() {
    const { odd, even } = slots;
    return planOrder(odd.data.pageCount, even.data.pageCount, { reverseOdd: odd.reverse, reverseEven: even.reverse });
  }

  async function shouldTrim(order) {
    const last = order[order.length - 1];
    return ui.trim.checked && isBlank(slots[last.source].data, last.index);
  }

  function getWarnings() {
    const odd = slots.odd.data;
    const even = slots.even.data;
    const warnings = [];
    if (['name', 'size', 'lastModified'].every((key) => odd.file[key] === even.file[key])) {
      warnings.push('İki yuvada da aynı dosya var.');
    }
    if (!countsMatch(odd.pageCount, even.pageCount)) {
      warnings.push(`Sayfa sayıları uyuşmuyor: tek ${odd.pageCount}, çift ${even.pageCount}. Eksik taranmış sayfa olabilir. Devam edersen kalan sayfalar sona eklenir.`);
    }
    return warnings;
  }

  async function refresh() {
    const id = ++refreshId;
    const ready = Boolean(slots.odd.data && slots.even.data);
    ui.output.hidden = !ready;
    ui.swap.disabled = !(slots.odd.data || slots.even.data);
    setStatus('');
    if (!ready) {
      updateGuidance();
      observer.disconnect();
      ui.preview.replaceChildren();
      return;
    }
    const warnings = getWarnings();
    updateGuidance({ warning: warnings.length > 0 });
    ui.warning.hidden = warnings.length === 0;
    ui.warning.textContent = warnings.join(' ');
    ui.merge.textContent = warnings.length ? 'Yine de birleştir' : 'Birleştir ve indir';

    const order = getOrder();
    drawPreview(order);
    if (!ui.trim.checked) return;
    const trimmed = await shouldTrim(order);
    if (id !== refreshId) return;
    if (trimmed) ui.preview.lastElementChild.classList.add('removed');
    setStatus(trimmed ? 'Son sayfa boş, çıkarılacak.' : 'Son sayfa boş görünmüyor, çıkarılmayacak.');
  }

  function download(bytes, fileName) {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function setBusy(value) {
    busy = value;
    document.querySelectorAll('button, input').forEach((control) => { control.disabled = value; });
  }

  async function merge() {
    const fileName = `${sanitizeName(ui.name.value) || 'birlesik'}.pdf`;
    setBusy(true);
    setStatus('Birleştiriliyor…');
    try {
      let order = getOrder();
      if (await shouldTrim(order)) order = order.slice(0, -1);
      const bytes = await mergePages(slots.odd.data.doc, slots.even.data.doc, order);
      download(bytes, fileName);
      setStatus(`${order.length} sayfa birleştirildi. “${fileName}” indirme klasörüne kaydediliyor.`);
      updateGuidance({ done: true });
    } catch (error) {
      console.error(error);
      setStatus('Birleştirme tamamlanamadı. Dosyaları yeniden seçip tekrar dene.', true);
    } finally {
      setBusy(false);
    }
  }

  // --- Events ---

  for (const slot of Object.values(slots)) {
    const { root } = slot;
    const input = $('input[type="file"]', root);
    input.addEventListener('change', () => {
      if (input.files[0]) openFile(slot, input.files[0]);
      input.value = ''; // lets the same file be chosen again
    });
    $('.reverse', root).addEventListener('change', (event) => {
      slot.reverse = event.target.checked;
      refresh();
    });
    $('.remove', root).addEventListener('click', () => {
      clearSlot(slot);
      drawSlot(slot);
      refresh();
    });
    root.addEventListener('dragover', () => root.classList.add('over'));
    root.addEventListener('dragleave', (event) => {
      if (!root.contains(event.relatedTarget)) root.classList.remove('over');
    });
    root.addEventListener('drop', (event) => {
      root.classList.remove('over');
      const { files } = event.dataTransfer;
      if (busy || files.length === 0) return;
      if (files.length > 1) drawSlot(slot, 'Bu yuvaya tek dosya bırak.', true);
      else openFile(slot, files[0]);
    });
  }

  // Without this, a file dropped outside a slot would replace the page.
  for (const type of ['dragover', 'drop']) {
    window.addEventListener(type, (event) => event.preventDefault());
  }

  ui.swap.addEventListener('click', () => {
    const { odd, even } = slots;
    odd.loadId++;
    even.loadId++;
    [odd.data, even.data] = [even.data, odd.data];
    [odd.reverse, even.reverse] = [even.reverse, odd.reverse];
    drawSlot(odd);
    drawSlot(even);
    refresh();
  });
  ui.restart.addEventListener('click', () => {
    for (const slot of Object.values(slots)) {
      clearSlot(slot);
      slot.reverse = false;
      drawSlot(slot);
    }
    ui.trim.checked = false;
    refresh();
    $('input[type="file"]', slots.odd.root).focus();
  });
  ui.trim.addEventListener('change', refresh);
  ui.merge.addEventListener('click', merge);

  drawSlot(slots.odd);
  drawSlot(slots.even);
  refresh();
})();
