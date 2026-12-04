(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const algorithms = {
    sezar: {
      name: 'Sezar', defaults: { k: '3' },
      note: 'Her harf anahtar kadar ileri kaydırılır. Z harfinden sonra sıra yeniden A ile başlar.',
      reverseNote: 'Her harf anahtar kadar geri kaydırılır. A harfinden önce Z gelir.',
      crackNote: '29 kaydırma denenir. Adaylar sık kullanılan kelimelerin tekrarlarına ve Türkçe harf dizilerine göre sıralanır.',
      formulas: ['y = (x + k) mod 29', 'x = (y − k) mod 29', 'k ∈ {0, …, 28}']
    },
    affine: {
      name: 'Affine', defaults: { a: '5', b: '8' },
      note: 'Harfin sıra numarası a ile çarpılır, b eklenir ve sonucun 29 ile bölümünden kalan alınır.',
      reverseNote: 'Şifreli harfin numarasından b çıkarılır ve sonuç a’nın mod 29 altındaki tersiyle çarpılır.',
      crackNote: '28 çarpan ile 29 ötelemenin tüm birleşimleri denenir. Sık kelimeler ve harf dizileri adayların sırasını belirler.',
      formulas: ['y = (ax + b) mod 29', 'x = a⁻¹(y − b) mod 29', '28 × 29 = 812']
    },
    vigenere: {
      name: 'Vigenere', defaults: { word: 'KALEM' },
      note: 'Anahtar kelime metin boyunca tekrarlanır. Her harf, karşısına gelen anahtar harfinin sıra numarası kadar kaydırılır.',
      reverseNote: 'Anahtar kelime tekrarlanır. Her şifreli harften o konumdaki anahtar harfinin sıra numarası çıkarılır.',
      crackNote: 'Önce şifreli metin 2–8 konum kaydırılır ve eşleşmelerden anahtar uzunluğu tahmin edilir. Sonra metin bu uzunluğa göre sütunlara ayrılır. Her sütundaki harf sıklıklarından bir anahtar harfi aranır.',
      formulas: ['yᵢ = (xᵢ + kᵢ) mod 29', 'xᵢ = (yᵢ − kᵢ) mod 29', '2 ≤ uzunluk ≤ 8']
    }
  };
  const modes = {
    sifreleme: { label: 'Şifreleme', button: 'ŞİFRELE', verb: 'Şifrele', icon: 'lock', index: 0 },
    desifreleme: { label: 'De-Şifreleme', button: 'DEŞİFRELE', verb: 'Deşifrele', icon: 'unlock', index: 1 },
    'sifre-kirma': { label: 'Şifre Kırma', button: 'ŞİFREYİ KIR', verb: 'Şifreyi Kır', icon: 'search', index: 2 }
  };
  const shortExamples = ['MERHABADÜNYA', 'ŞİFREATÖLYESİ', 'ÇIĞLIKDEĞİLISLIK', 'GÖKYÜZÜNÜNRENGİ'];
  const longExamples = [
    'Akşamüstü kasabanın küçük istasyonunda bir tren durdu İçinden elinde mavi bir valiz taşıyan genç bir kadın indi Onu yıllardır görmediği kardeşi karşıladı Birlikte dar sokaklardan geçip denize bakan eve doğru yürüdüler Pencereden gelen ekmek kokusunu duyunca ikisi de çocukluk günlerini hatırladı Sofrada herkes için bir yer vardı ve o gece anlatacak çok şey birikmişti',
    'Dağın eteklerinde bir köy vardı Bu köyde her bahar eski değirmenin yanında bir şenlik düzenlenirdi Sabah güneş doğarken komşular meydanda buluşur çocuklar renkli uçurtmalarını hazırlardı Öğleden sonra rüzgar yükselir ve gökyüzünde birbirinden güzel şekiller görünürdü Gün bittiğinde küçük büyük herkes birlikte sofraya oturur gelecek yıl için yeni oyunlar düşünürdü',
    'Mahalle kütüphanesinde cumartesi günleri bir okuma grubu toplanırdı Masanın üzerinde herkesin getirdiği kitaplar yan yana dururdu Bazen bir hikayenin sonunu tartışır bazen de hiç duymadıkları bir kelimenin anlamını ararlardı Günlerden bir gün aralarına yeni bir öğrenci katıldı ve uzak bir şehirden getirdiği küçük defteri açarak kendi yazdıklarını okumaya başladı'
  ];
  const exampleKeys = {
    sezar: [{ k: 11 }, { k: 24 }, { k: 7 }],
    affine: [{ a: 7, b: 13 }, { a: 17, b: 4 }, { a: 3, b: 26 }],
    vigenere: [{ word: 'DENİZ' }, { word: 'ÇINAR' }, { word: 'GÖKYÜZÜ' }]
  };
  const states = new Map();
  let algorithm, mode, current, task, generation = 0, copyTimer;
  const isCrack = () => mode === 'sifre-kirma';
  const isEncrypt = () => mode === 'sifreleme';
  const formatNumber = value => value.toLocaleString('tr-TR');
  const keyDisplay = key => 'k' in key ? 'k = ' + key.k : 'a' in key ? 'a = ' + key.a + ', b = ' + key.b : key.word;
  const announce = text => { $('announcer').textContent = text; };

  function entryState() {
    const id = algorithm + '/' + mode;
    if (states.has(id)) return states.get(id);
    const values = { ...algorithms[algorithm].defaults };
    const state = { raw: '', values, result: null, example: 0, userComputed: false };
    const last = states.get(algorithm + '/sifreleme');
    if (isCrack()) {
      if (last?.userComputed && last.result) state.raw = last.result.output;
    } else {
      let input = shortExamples[0];
      if (!isEncrypt() && last?.result) {
        Object.assign(values, last.result.key);
        input = last.result.output;
      } else if (!isEncrypt()) {
        input = CipherLab.transform(algorithm, 'sifreleme', input, CipherLab.validateKey(algorithm, values));
      }
      const key = CipherLab.validateKey(algorithm, values);
      state.raw = input;
      state.result = { input, key, output: CipherLab.transform(algorithm, mode, input, key) };
      state.example = 1;
    }
    states.set(id, state);
    return state;
  }

  function cancelTask() {
    generation++;
    if (task) { task.terminate(); task = null; }
    $('submit').disabled = false;
    $('action-label').textContent = modes[mode]?.button || 'ŞİFRELE';
    $('cipher-form').removeAttribute('aria-busy');
  }
  function countLetters() {
    const count = (current.raw.normalize('NFC').match(/[abcçdefgğhıijklmnoöprsştuüvyzABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]/gu) || []).length;
    $('counter').textContent = formatNumber(count) + ' harf';
  }
  function clearErrors() {
    for (const node of document.querySelectorAll('.error')) { node.hidden = true; node.textContent = ''; }
    for (const field of document.querySelectorAll('[aria-invalid]')) field.removeAttribute('aria-invalid');
  }
  function showError(error) {
    const field = error.field || 'text';
    const target = field === 'text' ? $('message') : $('key-' + field);
    const note = $(field + '-error') || $('text-error');
    note.textContent = error.message;
    note.hidden = false;
    target?.setAttribute('aria-invalid', 'true');
    target?.focus();
    announce(error.message);
  }
  function updateDial() {
    let mapping = null;
    try {
      const key = isCrack() ? current.result?.key : CipherLab.validateKey(algorithm, current.values);
      if (key) {
        const dialKey = algorithm === 'vigenere' ? { word: key.word[0] } : key;
        mapping = CipherLab.transform(algorithm, isEncrypt() ? 'sifreleme' : 'desifreleme', CipherLab.alphabet, dialKey);
      }
    } catch { /* A partially edited key has no current mapping. */ }
    cipherDial.set(mapping);
    const cells = $('alphabet-ribbon').children;
    for (let i = 0; i < cells.length; i++) {
      cells[i].className = [i === 0 && mapping ? 'origin' : '', mapping && CipherLab.alphabet[i] === mapping[0] ? 'target' : ''].join(' ').trim();
    }
  }
  function setSpinState(field) {
    const input = $('key-' + field);
    const min = field === 'a' ? 1 : 0;
    const valid = /^\d+$/.test(input.value) && Number(input.value) >= min && Number(input.value) <= 28;
    if (valid) input.setAttribute('aria-valuenow', String(Number(input.value)));
    else input.removeAttribute('aria-valuenow');
    const box = input.closest('.numeric');
    box.querySelector('[data-step="-1"]').disabled = valid && Number(input.value) === min;
    box.querySelector('[data-step="1"]').disabled = valid && Number(input.value) === 28;
  }
  function renderFields() {
    const box = $('key-fields');
    if (isCrack()) {
      const help = { sezar: '29 kaydırma Türkçe kelime sıklığına göre karşılaştırılır.',
        affine: '812 anahtar çifti Türkçe kelime sıklığına göre karşılaştırılır.',
        vigenere: 'Anahtar uzunluğu 2–8 harf arasında aranır. Birkaç yüz harflik metin daha iyi sonuç verir.' };
      box.innerHTML = '<p class="break-hint">' + help[algorithm] + '</p>';
      return;
    }
    if (algorithm === 'vigenere') {
      box.innerHTML = '<div class="key-field"><label for="key-word">Anahtar kelime</label><div class="key-line"><input class="word-input" id="key-word" data-field="word" type="text" spellcheck="false" autocomplete="off" aria-describedby="word-hint word-error"><span class="key-hint" id="word-hint">Türkçe harfler</span></div><p id="word-error" class="error" hidden></p></div>';
      $('key-word').value = current.values.word;
      return;
    }
    const fields = algorithm === 'sezar' ? [['k', 'Kaydırma miktarı', 0]] : [['a', 'Çarpan', 1], ['b', 'Öteleme', 0]];
    box.innerHTML = fields.map(([field, label, min]) =>
      '<div class="key-field"><label for="key-' + field + '">' + label + ' <span class="math-token">(' + field + ')</span></label>' +
      '<div class="key-line"><div class="numeric"><button type="button" data-step="-1" data-for="' + field + '" aria-label="' + label + ' değerini azalt">' + icon('minus') + '</button>' +
      '<input type="text" inputmode="numeric" autocomplete="off" role="spinbutton" aria-valuemin="' + min + '" aria-valuemax="28" data-field="' + field + '" id="key-' + field + '" aria-describedby="' + field + '-hint ' + field + '-error">' +
      '<button type="button" data-step="1" data-for="' + field + '" aria-label="' + label + ' değerini artır">' + icon('plus') + '</button></div>' +
      '<span class="key-hint" id="' + field + '-hint">' + min + ' ≤ ' + field + ' ≤ 28</span></div><p id="' + field + '-error" class="error" hidden></p></div>').join('');
    for (const [field] of fields) { $('key-' + field).value = current.values[field]; setSpinState(field); }
  }

  function mappingDetail(result) {
    const n = Math.min(6, result.input.length);
    let pairs = '';
    for (let i = 0; i < n; i++) {
      pairs += '<div class="pair" aria-label="' + result.input[i] + ' harfi ' + result.output[i] + ' olur"><span>' + result.input[i] + '</span>' + icon('down') + '<strong>' + result.output[i] + '</strong></div>';
    }
    const from = CipherLab.alphabet.indexOf(result.input[0]);
    const to = CipherLab.alphabet.indexOf(result.output[0]);
    const key = result.key;
    let expression;
    if (algorithm === 'affine') {
      expression = isEncrypt() ? key.a + ' × ' + from + ' + ' + key.b : CipherLab.inverse(key.a) + ' × (' + from + ' − ' + key.b + ')';
    } else {
      const shift = algorithm === 'sezar' ? key.k : CipherLab.alphabet.indexOf(key.word[0]);
      expression = from + (isEncrypt() ? ' + ' : ' − ') + shift;
    }
    return '<div class="mapping"><div class="detail-heading"><h3>Harf dönüşümü</h3><span>' + (result.input.length > n ? 'İlk ' : '') + n + ' harf</span></div><div class="pair-row">' + pairs + '</div>' +
      '<div class="calculation"><span>İlk harfin hesabı</span><code>(' + expression + ') mod 29 = ' + to + '</code></div></div>';
  }
  function analysisDetail(result) {
    const { analysis, selected, key, output } = result;
    const guess = analysis.candidates[selected];
    const items = CipherLab.wordHits(output);
    const matched = items.length ? items.map(item => item.word + ' × ' + formatNumber(item.count)).join(' · ') : 'Sözlükteki kelimelerle eşleşme bulunamadı.';
    const count = analysis.periods ? '' : '<small>' + formatNumber(analysis.tested) + ' anahtar denendi</small>';
    let html = analysis.periods ? '<div class="analysis-key"><h3>Tahmini anahtar uzunluğu</h3><strong>' + analysis.estimatedPeriod + ' harf</strong></div>' : '';
    html += '<div class="analysis-key"><h3>Tahmini anahtar</h3><code>' + keyDisplay(key) + '</code>' + count + '</div>';
    let caption = 'Adaylar Türkçeye uygunluklarına göre sıralanır.';
    if (analysis.periods?.some(row => row.matches === row.comparisons && output.length >= 3 * row.period)) {
      caption = 'Şifreli metin aynı kısa diziyi tekrarlıyor. Bu metinden anahtarı güvenilir biçimde ayırt etmek güçtür.';
    } else if (output.length < (analysis.periods ? 150 : 45)) {
      caption = 'Metin kısa olduğu için birkaç anahtar benzer sonuç verebilir.';
    }
    html += '<p class="analysis-caption">' + caption + '</p>';
    html += '<details class="analysis-details" data-section="candidates"><summary>Anahtar adayları (' + analysis.candidates.length + ')</summary><ol class="candidate-list">';
    analysis.candidates.forEach((candidate, i) => {
      const preview = CipherLab.transform(algorithm, 'desifreleme', result.input.slice(0, 32), candidate.key);
      html += '<li><button type="button" data-candidate="' + i + '" aria-pressed="' + (selected === i) + '"><b>' + keyDisplay(candidate.key) + '</b><span>' + preview + (result.input.length > 32 ? '…' : '') + '</span></button></li>';
    });
    html += '</ol><p class="analysis-caption">Seçili adayda ' + formatNumber(guess.matches) + ' kelime eşleşmesi bulundu. ' + matched + '</p></details>';
    if (analysis.periods) {
      html += '<details class="analysis-details" data-section="periods"><summary>Kaydırma ve frekans analizi</summary><table class="analysis-table"><thead><tr><th>Kaydırma</th><th>Eşleşme</th><th>Oran</th><th>Çakışma indisi</th><th>Puan</th></tr></thead><tbody>';
      const pct = value => '%' + (value * 100).toFixed(1).replace('.', ',');
      for (const row of analysis.periods) {
        const isChosen = row.period === analysis.estimatedPeriod;
        html += '<tr' + (isChosen ? ' class="picked"' : '') + '><td>' + row.period + (isChosen ? '<span class="sr-only"> seçilen uzunluk</span>' : '') + '</td><td>' + formatNumber(row.matches) + ' / ' + formatNumber(row.comparisons) + '</td><td>' + pct(row.coincidence) + '</td><td>' + pct(row.ic) + '</td><td>' + row.score.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + '</td></tr>';
      }
      const shifts = Array.from(key.word, ch => ch + ' (+' + CipherLab.alphabet.indexOf(ch) + ')').join(' · ');
      html += '</tbody></table><p class="analysis-caption">Çakışma indisi, aynı sütuna düşen harflerin eşleşme oranıdır. Puan, kaydırmadaki eşleşmelerle birlikte aynı sütunda tekrarlanan harflere ve ikili harf dizilerine dayanır. Yeterince uzun metinlerde sütunların harf dağılımları da karşılaştırılır. En yüksek puanlı uzunluk seçilir. Ardından her sütunda 29 olası kaydırma Türkçe harf sıklıklarıyla karşılaştırılır. Adaylar ayrıca Türkçede görülen harf dizileri ve kelimelere göre sıralanır.</p><p class="analysis-caption"><strong>Sütun anahtarları</strong><br>' + shifts + '</p><a class="source-link" href="https://ninova.itu.edu.tr/tr/dersler/fen-bilimleri-enstitusu/2216/blg-520e/ekkaynaklar?g3452487=#page=3" target="_blank" rel="noopener noreferrer">Türkçe harf sıklıkları · Dalkılıç ve Dalkılıç, Tablo 1</a></details>';
    }
    return html;
  }
  function renderResult() {
    clearTimeout(copyTimer);
    $('copy-label').textContent = 'Kopyala';
    $('copy-icon').setAttribute('href', '#i-copy');
    const result = current.result;
    $('copy').disabled = !result;
    $('readout').classList.toggle('empty', !result);
    $('result-label').textContent = isEncrypt() ? 'Şifreli metin' : isCrack() ? 'Olası düz metin' : 'Düz metin';
    $('output').classList.toggle('long', !!result && result.output.length > 64);
    $('output').textContent = result ? result.output : 'Sonucu görmek için “' + modes[mode].verb + '” düğmesini kullanın.';
    $('result-count').textContent = result ? formatNumber(result.output.length) + ' harf' : '';
    $('result-detail').innerHTML = result ? (result.analysis ? analysisDetail(result) : mappingDetail(result)) : '';
  }
  function invalidate() {
    cancelTask(); clearErrors(); current.result = null; current.userComputed = false;
    renderResult(); updateDial();
  }
  function route() {
    cancelTask();
    const parts = location.hash.slice(1).split('/');
    algorithm = Object.hasOwn(algorithms, parts[0]) ? parts[0] : 'sezar';
    mode = Object.hasOwn(modes, parts[1]) ? parts[1] : 'sifreleme';
    current = entryState();
    for (const link of document.querySelectorAll('[data-algorithm]')) {
      link.href = '#' + link.dataset.algorithm + '/' + mode;
      if (link.dataset.algorithm === algorithm) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    for (const link of document.querySelectorAll('[data-mode]')) {
      link.href = '#' + algorithm + '/' + link.dataset.mode;
      if (link.dataset.mode === mode) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    $('text-label').textContent = isEncrypt() ? 'Düz metin' : 'Şifreli metin';
    $('message').placeholder = isEncrypt() ? 'Şifrelenecek metni girin…' : isCrack() ? 'Çözümlenecek uzun şifreli metni girin…' : 'Şifreli metni girin…';
    $('message').value = current.raw;
    $('action-label').textContent = modes[mode].button;
    $('action-icon').setAttribute('href', '#i-' + modes[mode].icon);
    $('note-title').textContent = isCrack() ? algorithms[algorithm].name + ' anahtarı nasıl aranır?' : algorithms[algorithm].name + ' nasıl çalışır?';
    $('note-body').textContent = algorithms[algorithm][isEncrypt() ? 'note' : isCrack() ? 'crackNote' : 'reverseNote'];
    $('formula').textContent = algorithms[algorithm].formulas[modes[mode].index];
    document.title = algorithms[algorithm].name + ' · ' + modes[mode].label + ' | Şifre Atölyesi';
    clearErrors(); renderFields(); countLetters(); renderResult(); updateDial();
    announce(algorithms[algorithm].name + ' ' + modes[mode].label);
  }

  function stepValue(field, delta) {
    const min = field === 'a' ? 1 : 0;
    const input = $('key-' + field);
    const number = /^\d+$/.test(input.value) ? Number(input.value) : min - delta;
    input.value = String(Math.min(28, Math.max(min, number + delta)));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  $('key-fields').addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (button) stepValue(button.dataset.for, Number(button.dataset.step));
  });
  $('key-fields').addEventListener('keydown', event => {
    const field = event.target.dataset.field;
    if (!field || field === 'word' || !['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault(); stepValue(field, event.key === 'ArrowUp' ? 1 : -1);
  });
  $('key-fields').addEventListener('input', event => {
    const field = event.target.dataset.field;
    if (!field) return;
    current.values[field] = event.target.value;
    if (field !== 'word') setSpinState(field);
    invalidate();
  });
  $('message').addEventListener('input', () => { current.raw = $('message').value; countLetters(); invalidate(); });
  $('example').addEventListener('click', () => {
    const i = current.example++;
    if (isCrack()) {
      const text = CipherLab.normalize(longExamples[i % longExamples.length]);
      const key = exampleKeys[algorithm][i % exampleKeys[algorithm].length];
      current.raw = CipherLab.transform(algorithm, 'sifreleme', text, key);
    } else {
      const text = shortExamples[i % shortExamples.length];
      let key;
      try { key = CipherLab.validateKey(algorithm, current.values); }
      catch { Object.assign(current.values, algorithms[algorithm].defaults); renderFields(); key = CipherLab.validateKey(algorithm, current.values); }
      current.raw = isEncrypt() ? text : CipherLab.transform(algorithm, 'sifreleme', text, key);
    }
    $('message').value = current.raw; countLetters(); invalidate();
    announce('Örnek metin yüklendi.');
  });

  function completeAnalysis(input, analysis) {
    const key = analysis.candidates[0].key;
    current.result = { input, key, output: CipherLab.transform(algorithm, 'desifreleme', input, key), analysis, selected: 0 };
    current.userComputed = true;
    renderResult(); updateDial();
    announce('Anahtar tahmini tamamlandı. ' + keyDisplay(key));
  }
  let workerUrl;
  function runAnalysis(input) {
    const id = generation;
    $('cipher-form').setAttribute('aria-busy', 'true'); $('submit').disabled = true;
    $('action-label').textContent = 'ANALİZ EDİLİYOR…';
    $('output').textContent = 'Olası anahtarlar karşılaştırılıyor…';
    announce('Analiz başladı.');
    function finish(action) {
      if (id !== generation) return;
      cancelTask();
      try { action(); } catch (error) { renderResult(); showError(error); }
    }
    const fallback = () => setTimeout(() => finish(() => completeAnalysis(input, CipherLab.crack(algorithm, input))), 0);
    try {
      if (!workerUrl) {
        const handler = 'self.onmessage = e => { try { self.postMessage({analysis: CipherLab.crack(e.data.algorithm, e.data.input)}); } catch(error) { self.postMessage({error: error.message, field: error.field}); } };';
        workerUrl = URL.createObjectURL(new Blob([$('cipher-library').textContent, '\n', handler], { type: 'text/javascript' }));
      }
      task = new Worker(workerUrl);
      task.onmessage = event => finish(() => {
        if (event.data.error) throw Object.assign(new Error(event.data.error), { field: event.data.field });
        completeAnalysis(input, event.data.analysis);
      });
      task.onerror = event => {
        if (id !== generation) return;
        event.preventDefault(); task?.terminate(); task = null; fallback();
      };
      task.postMessage({ algorithm, input });
    } catch { fallback(); }
  }
  $('cipher-form').addEventListener('submit', event => {
    event.preventDefault(); cancelTask(); clearErrors();
    current.result = null; renderResult();
    try {
      const input = CipherLab.normalize(current.raw);
      if (isCrack()) { runAnalysis(input); return; }
      const key = CipherLab.validateKey(algorithm, current.values);
      current.result = { input, key, output: CipherLab.transform(algorithm, mode, input, key) };
      current.userComputed = true;
      renderResult(); updateDial();
      announce((isEncrypt() ? 'Şifreli metin' : 'Düz metin') + ' hazır. ' + formatNumber(input.length) + ' harf.');
    } catch (error) { showError(error); }
  });
  $('result-detail').addEventListener('click', event => {
    const button = event.target.closest('[data-candidate]');
    if (!button || !current.result?.analysis) return;
    const result = current.result;
    const open = Array.from($('result-detail').querySelectorAll('details[open]'), node => node.dataset.section);
    result.selected = Number(button.dataset.candidate);
    result.key = result.analysis.candidates[result.selected].key;
    result.output = CipherLab.transform(algorithm, 'desifreleme', result.input, result.key);
    renderResult(); updateDial();
    for (const name of open) $('result-detail').querySelector('[data-section="' + name + '"]').open = true;
    $('result-detail').querySelector('[data-candidate="' + result.selected + '"]').focus({ preventScroll: true });
    announce(keyDisplay(result.key) + ' ile çözülen metin gösteriliyor.');
  });
  $('copy').addEventListener('click', async () => {
    const result = current.result;
    if (!result) return;
    let copied = false;
    try { await navigator.clipboard.writeText(result.output); copied = true; } catch {
      const selection = window.getSelection(), range = document.createRange();
      range.selectNodeContents($('output')); selection.removeAllRanges(); selection.addRange(range);
      try { copied = document.execCommand('copy'); } catch { /* Keep text selected for manual copy. */ }
      if (copied) selection.removeAllRanges();
    }
    if (current.result !== result) return;
    $('copy-label').textContent = copied ? 'Kopyalandı' : 'Metin seçildi';
    $('copy-icon').setAttribute('href', copied ? '#i-check' : '#i-copy');
    announce(copied ? 'Sonuç panoya kopyalandı.' : 'Metin seçildi. Kopyalama komutunu kullanabilirsiniz.');
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { $('copy-label').textContent = 'Kopyala'; $('copy-icon').setAttribute('href', '#i-copy'); }, 2000);
  });
  $('alphabet-ribbon').innerHTML = Array.from(CipherLab.alphabet, letter => '<span>' + letter + '</span>').join('');
  $('guide-grid').innerHTML = Array.from(CipherLab.alphabet, (letter, i) => '<span aria-label="' + letter + ', ' + i + '">' + letter + '<small>' + i + '</small></span>').join('');
  const guide = $('alphabet-dialog');
  $('show-alphabet').addEventListener('click', () => guide.showModal());
  $('close-guide').addEventListener('click', () => guide.close());
  guide.addEventListener('click', event => {
    if (event.target !== guide) return;
    const rect = guide.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) guide.close();
  });
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault(); $('workbench').focus(); $('workbench').scrollIntoView({ block: 'start' });
  });
  window.addEventListener('hashchange', route);
  route();
})();
