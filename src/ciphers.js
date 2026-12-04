/* The same pure functions run in the page, the analysis worker and the checks. */
const CipherLab = (() => {
  'use strict';
  const alphabet = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
  const size = alphabet.length;
  const letters = new Map();
  for (const letter of alphabet) {
    letters.set(letter, letter);
    letters.set(letter.toLocaleLowerCase('tr'), letter);
  }
  const mod = value => ((value % size) + size) % size;

  function invalid(field, message) {
    const error = new Error(message);
    error.field = field;
    throw error;
  }

  function normalize(raw, field = 'text') {
    const normalized = [];
    for (const character of String(raw ?? '').normalize('NFC')) {
      if (field === 'text' && /\s/u.test(character)) continue;
      const letter = letters.get(character);
      if (!letter) {
        const message = field === 'word'
          ? 'Anahtar kelimeyi boşluksuz, yalnızca Türkçe harflerle girin.'
          : '“' + character + '” Türkçe alfabede bulunmuyor. Lütfen bu karakteri düzeltin.';
        invalid(field, message);
      }
      normalized.push(letter);
    }
    if (!normalized.length) {
      invalid(field, field === 'word' ? 'Bir anahtar kelime girin.' : 'İşlem yapmak için bir metin girin.');
    }
    return normalized.join('');
  }

  function integer(raw, minimum, field, label) {
    const text = String(raw ?? '').trim();
    const value = Number(text);
    if (!/^\d+$/.test(text) || !Number.isInteger(value) || value < minimum || value >= size) {
      invalid(field, label + ' için ' + minimum + ' ile 28 arasında bir tam sayı girin.');
    }
    return value;
  }

  function validateKey(algorithm, values) {
    if (algorithm === 'sezar') return { k: integer(values.k, 0, 'k', 'Kaydırma miktarı') };
    if (algorithm === 'affine') return {
      a: integer(values.a, 1, 'a', 'Çarpan (a)'),
      b: integer(values.b, 0, 'b', 'Öteleme (b)')
    };
    return { word: normalize(values.word, 'word') };
  }

  function inverse(a) {
    for (let i = 1; i < size; i++) if (mod(a * i) === 1) return i;
    throw new Error('Çarpanın modüler tersi bulunamadı.');
  }

  const indices = text => Uint8Array.from(text, ch => alphabet.indexOf(ch));

  function transform(algorithm, mode, text, key) {
    const reverse = mode !== 'sifreleme';
    const codes = indices(text);
    const output = new Array(codes.length);
    let multiplier = 1;
    let offset = 0;
    let keyword = null;
    if (algorithm === 'sezar') offset = reverse ? -key.k : key.k;
    if (algorithm === 'affine') {
      multiplier = reverse ? inverse(key.a) : key.a;
      offset = reverse ? -multiplier * key.b : key.b;
    }
    if (algorithm === 'vigenere') keyword = indices(key.word);
    for (let i = 0; i < codes.length; i++) {
      const shift = keyword ? keyword[i % keyword.length] * (reverse ? -1 : 1) : offset;
      output[i] = alphabet[mod(multiplier * codes[i] + shift)];
    }
    return output.join('');
  }

  // M. E. Dalkılıç and G. Dalkılıç, On the Cryptographic Patterns and
  // Frequencies in Turkish Language, Table 1 (2002). Spaces excluded.
  const percentages = [
    11.82, 2.76, .97, 1.19, 4.63, 9.00, .43, 1.32, 1.07, 1.11, 5.12, 8.34, .03,
    4.70, 6.07, 3.71, 7.29, 2.47, .86, .84, 6.98, 3.03, 1.83, 3.27, 3.29, 1.97, 1.00, 3.42, 1.51
  ];
  const total = percentages.reduce((sum, value) => sum + value, 0);
  const probability = percentages.map(value => value / total);
  const logFrequency = probability.map(Math.log);
  const vocabulary = [
    'bir ve bu ile için çok daha ama gibi kadar sonra önce her olan olarak değil zaman aynı yeni başka çünkü ancak böyle şimdi veya hem yine nasıl neden bütün herkes kendi hangi bugün karşı artık bile şey hiç iyi var yok ben sen biz siz onlar bazı ilk son',
    'insan gün yıl yer dünya hayat çocuk kadın şehir ülke devlet ev okul kitap yol su iş günler gece sabah akşam göz el ses ay saat bilgi dil söz ara sıra içinde zamanla birlikte arasında üzerine tarafından gerekir olduğu olduğu için olanlar böylece üzere doğru büyük küçük güzel başka önemli önceki sonra da önce de uzun kısa yakın uzak yeni eski bütün birkaç türlü farklı her zaman iki üç dört beş yedi on yüz ilk kez beri hatta iken eğer tüm rağmen hemen henüz sadece özellikle ayrıca',
    'olmak yapmak görmek bilmek gelmek gitmek vermek almak okumak yazmak öğrenmek anlamak bakmak bulmak düşünmek söylemek çalışmak geldi vardı oldu eder dedi yaptı başlar kendi kendine zamanında boyunca araya geriye yeniden hiçbiri kadarından güneş deniz hava yağmur toprak yaprak ağaç orman kitaplar insanlar çocuklar öğretmen öğrenci arkadaş aile anne baba okulda küçükler birlikte kapı pencere masa sokak şehirde meydan yolculuk bahçe düşünce bilim sanat müzik ışık güzel sessiz haber tarih toplum eğitim kültür yaşam çalışma araştırma sonuç örnek yöntem harf kelime metin anahtar sayı şifre bilgi işlem kullanılır gerekir Türkiye Türkçe İstanbul Ankara Anadolu'
  ];
  const trainingText = `
    Her insan dünyayı başka bir gözle görür ve aynı olaydan farklı bir anlam çıkarabilir.
    Bir düşünceyi anlatmanın en iyi yollarından biri günlük hayattan küçük bir örnek vermektir.
    Öğretmen sınıfın penceresini açtı ve çocuklardan defterlerine en çok sevdikleri yeri yazmalarını istedi.
    Sabahın erken saatlerinde eski çarşıya doğru yürüyen insanlar bir süre sonra meydanda buluştular.
    Bir yolculuk sırasında duyduğumuz sesler gördüğümüz renkler ve tanıştığımız kişiler aklımızda kalır.
    Bilim insanları uzun bir süredir doğada meydana gelen değişiklikleri düzenli olarak gözlemliyor.
    Elde edilen sonuçların doğru olup olmadığını anlamak için aynı deney başka bir yerde yeniden yapılabilir.
    Ülkemizin çeşitli bölgelerinde yetişen bitkiler toprağın yapısına ve yağışın miktarına göre değişir.
    Anadolu boyunca uzanan eski yollar yüzlerce yıl önce farklı köyleri ve kentleri birbirine bağlardı.
    Birlikte çalışan öğrenciler önce soruyu dikkatle okudular sonra kendi aralarında bir karar verdiler.
    Güneşin batmasına yakın denizin üstünde ince bir sis belirdi ve uzaktan gelen gemiler görünmez oldu.
    İnsan dili yalnızca konuşarak öğrenmez dinlediklerini düşünür ve kendisine ait cümleler kurar.
    Evden çıkarken nerede buluşacağımızı sormuştu ben de köprünün yanındaki büyük ağacı göstermiştim.
    Günün sonunda yaptığımız işleri deftere geçirdik eksik kalan bölümleri ise ertesi sabaha bıraktık.
    Yeni bir kitap okumaya başladığımda önce sayfalarına bakarım yazarın seçtiği sözcükleri merak ederim.
    Bir toplumun kültürü müziğinde anlatılarında yemeklerinde oyunlarında ve günlük yaşamında iz bırakır.
    Çalışmanın amacı bütün sorulara hemen cevap vermek değildir iyi bir soru bazen yeni bir araştırma başlatır.
    Gölün çevresinde sessizce yürüdükçe ağaçların dalları arasından suya vuran ışığı daha iyi görebiliyordu.
    Hava serinlemiş olmasına rağmen mahalledeki çocuklar bahçeden ayrılmak istemiyorlardı.
    Sayılar arasındaki ilişkiyi bulabilmek için her adımı bir kâğıda yazıp sonuçları karşılaştırdık.
    Geçmişte insanların birbirine gönderdikleri mektuplar bugün bize o yılların yaşamını anlatıyor.
    Yaşam koşulları değiştikçe ihtiyaçlarımız da değişiyor ama birbirimizi anlama isteğimiz hep sürüyor.
    Bununla birlikte herkesin kendi düşüncesini rahatça söyleyebilmesi için biraz daha süre gerekiyordu.
    Çeşitli araçlar yardımıyla ölçülen değerler küçük bir tabloda bir araya getirilip dikkatle incelendi.
    Gelişmeler hakkında bilgi almak isteyenler toplantıdan önce hazırlanan notların tamamını okudular.
    Zeytin ağaçlarının altında oturmuş köyün geçmişini konuşuyorduk çocukluğumuzdan beri neler değişmişti.
    Baharın gelişiyle birlikte kuşların sesi yeniden duyulmaya başladı günler uzayıp geceler kısaldı.
  `;
  let model;
  function languageModel() {
    if (model) return model;
    const dictionary = new Set(vocabulary.join(' ').toLocaleUpperCase('tr').split(/\s+/));
    const pairs = new Float64Array(size * size);
    const counts = new Float64Array(size);
    const corpus = (trainingText + ' ' + vocabulary.join(' ')).toLocaleUpperCase('tr').replace(/Â/g, 'A');
    const stream = indices(corpus.replace(/[^ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]/gu, ''));
    for (let i = 1; i < stream.length; i++) {
      pairs[stream[i - 1] * size + stream[i]]++;
      counts[stream[i - 1]]++;
    }
    for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) {
      pairs[a * size + b] = Math.log((pairs[a * size + b] + 24 * probability[b]) / (counts[a] + 24));
    }
    const vowel = Array.from(alphabet, c => Number('AEIİOÖUÜ'.includes(c)));
    const shapes = new Float64Array(16).fill(1);
    const shapeContexts = new Float64Array(8).fill(2);
    let shape = 0;
    for (const c of stream) {
      shape = ((shape << 1) | vowel[c]) & 15;
      shapes[shape]++;
      shapeContexts[shape >> 1]++;
    }
    for (let i = 0; i < shapes.length; i++) shapes[i] = Math.log(shapes[i] / shapeContexts[i >> 1]);
    const triples = new Float64Array(size ** 3);
    const contexts = new Uint32Array(size ** 2);
    for (let i = 2; i < stream.length; i++) {
      const context = stream[i - 2] * size + stream[i - 1];
      triples[context * size + stream[i]]++;
      contexts[context]++;
    }
    for (let i = 0; i < triples.length; i++) {
      const backoff = Math.exp(pairs[i % (size * size)]);
      triples[i] = Math.log((triples[i] + 6 * backoff) / (contexts[Math.floor(i / size)] + 6));
    }
    // Aho–Corasick counts overlapping common words in an unspaced stream.
    const node = () => ({ next: new Int32Array(size), fail: 0, weight: 0, hits: 0 });
    const nodes = [node()];
    for (const word of dictionary) {
      if (word.length < 2) continue;
      let state = 0;
      for (const letter of indices(word)) {
        if (!nodes[state].next[letter]) {
          nodes[state].next[letter] = nodes.length;
          nodes.push(node());
        }
        state = nodes[state].next[letter];
      }
      nodes[state].weight = word.length === 2 ? .3 : Math.min(8, (word.length - 2) * 1.45);
      nodes[state].hits = 1;
    }
    const queue = Array.from(nodes[0].next).filter(Boolean);
    for (let i = 0; i < queue.length; i++) {
      const parent = nodes[queue[i]];
      const fallback = nodes[parent.fail];
      parent.weight += fallback.weight;
      parent.hits += fallback.hits;
      for (let c = 0; c < size; c++) {
        const child = parent.next[c];
        if (child) {
          nodes[child].fail = fallback.next[c];
          queue.push(child);
        } else parent.next[c] = fallback.next[c];
      }
    }
    const transitions = new Int32Array(nodes.length * size);
    nodes.forEach((item, i) => transitions.set(item.next, i * size));
    model = { pairs, triples, vowel, shapes, transitions, weights: nodes.map(x => x.weight), hits: nodes.map(x => x.hits), dictionary };
    return model;
  }

  function evaluate(codes, language) {
    const { pairs, transitions, weights, hits } = language;
    let state = 0, score = 0, matches = 0, previous = 0;
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      state = transitions[state * size + c];
      matches += hits[state];
      score += .36 * logFrequency[c] + .64 * (i ? pairs[previous * size + c] : logFrequency[c]) + weights[state];
      previous = c;
    }
    return { score: score / codes.length, matches };
  }

  function crackSubstitution(algorithm, codes, language) {
    const plain = new Uint8Array(codes.length);
    const table = new Uint8Array(size);
    const candidates = [];
    const lastA = algorithm === 'sezar' ? 1 : size - 1;
    for (let a = 1; a <= lastA; a++) {
      const inv = inverse(a);
      for (let b = 0; b < size; b++) {
        for (let c = 0; c < size; c++) table[c] = mod(inv * (c - b));
        for (let i = 0; i < codes.length; i++) plain[i] = table[codes[i]];
        const key = algorithm === 'sezar' ? { k: b } : { a, b };
        candidates.push({ key, ...evaluate(plain, language) });
      }
    }
    candidates.sort((left, right) => right.score - left.score);
    return { tested: candidates.length, candidates: candidates.slice(0, 5) };
  }

  // Count identical symbols whose positions differ by a multiple of the period.
  // A symbol can be either a letter or a pair of consecutive letters.
  function alignedPairs(symbols, symbolCount, period) {
    const counts = new Uint32Array(period * symbolCount);
    let matches = 0;
    for (let i = 0; i < symbols.length; i++) {
      const slot = (i % period) * symbolCount + symbols[i];
      matches += counts[slot];
      counts[slot]++;
    }
    const height = Math.floor(symbols.length / period);
    const comparisons = period * height * (height - 1) / 2 + (symbols.length % period) * height;
    return { matches, comparisons };
  }

  function excessMatches(matches, comparisons, baseline) {
    const rate = baseline.matches / baseline.comparisons;
    const variance = comparisons * rate * (1 - rate) * (1 - comparisons / baseline.comparisons);
    return variance > 0 ? (matches - comparisons * rate) / Math.sqrt(variance) : 0;
  }

  // Pool positions with similar ciphertext histograms. A nearly repeated
  // key may share most columns while one column uses a different alphabet.
  function columnEvidence(codes, period) {
    const groups = Array.from({ length: period }, () => new Uint32Array(size));
    for (let i = 0; i < codes.length; i++) groups[i % period][codes[i]]++;
    // Dirichlet-multinomial evidence for the ordered observations.
    const mass = 24;
    function evidence(counts) {
      let n = 0, score = 0;
      for (const count of counts.slice().sort()) {
        for (let j = 0; j < count; j++) score += Math.log((mass / size + j) / (mass + n++));
      }
      return score;
    }
    const values = groups.map(evidence);
    while (groups.length > 1) {
      let best = null;
      for (let i = 0; i < groups.length; i++) for (let j = 0; j < i; j++) {
        const pooled = groups[i].map((count, c) => count + groups[j][c]);
        const value = evidence(pooled);
        const gain = value - values[i] - values[j];
        if (gain > 0 && (!best || gain > best.gain)) best = { i, j, pooled, gain, value };
      }
      if (!best) break;
      groups[best.j] = best.pooled;
      values[best.j] = best.value;
      groups.splice(best.i, 1);
      values.splice(best.i, 1);
    }
    return values.reduce((sum, score) => sum + score, 0) - 0.5 * period * Math.log(groups.length);
  }

  function estimatePeriod(codes) {
    const bigrams = new Uint16Array(codes.length - 1);
    for (let i = 0; i < bigrams.length; i++) bigrams[i] = codes[i] * size + codes[i + 1];
    const allLetters = alignedPairs(codes, size, 1);
    const allBigrams = alignedPairs(bigrams, size * size, 1);
    const periods = [];
    for (let period = 2; period <= 8; period++) {
      let matches = 0;
      for (let i = period; i < codes.length; i++) {
        if (codes[i] === codes[i - period]) matches++;
      }
      const comparisons = codes.length - period;
      const letters = alignedPairs(codes, size, period);
      const pairs = alignedPairs(bigrams, size * size, period);
      // Compare repeats to their background rate in this ciphertext. Weight the
      // direct lag by its sample size and count two letters for a matching bigram.
      const direct = excessMatches(matches, comparisons, allLetters);
      const score = direct * Math.sqrt(comparisons / letters.comparisons)
        + excessMatches(letters.matches, letters.comparisons, allLetters)
        + 2 * excessMatches(pairs.matches, pairs.comparisons, allBigrams);
      periods.push({ period, matches, comparisons, coincidence: matches / comparisons,
        ic: letters.matches / letters.comparisons, score });
    }
    if (codes.length >= 80 && allLetters.matches && allLetters.matches < allLetters.comparisons) {
      const evidence = periods.map(row => columnEvidence(codes.subarray(0, 2400), row.period));
      const baseline = Math.max(...evidence);
      for (let i = 0; i < periods.length; i++) {
        periods[i].score = Math.log1p(Math.max(0, periods[i].score)) + evidence[i] - baseline - 0.25 * Math.log(periods[i].period);
      }
    }
    // Ascending order makes an exact tie resolve to the shorter period.
    const best = periods.reduce((best, row) => row.score > best.score ? row : best);
    return { estimatedPeriod: best.period, periods };
  }

  // Adjacent plaintext letters connect successive key positions, including
  // the last and first. Find the best cycle for the Turkish bigram model.
  function bigramSeed(sample, period, choices, language) {
    const edges = choices.map((left, j) => {
      const right = choices[(j + 1) % period];
      const scores = new Float64Array(left.length * right.length);
      for (let pos = j; pos + 1 < sample.length; pos += period) {
        for (let a = 0; a < left.length; a++) {
          const previous = mod(sample[pos] - left[a].k);
          for (let b = 0; b < right.length; b++) {
            const next = mod(sample[pos + 1] - right[b].k);
            scores[a * right.length + b] += language.pairs[previous * size + next]
              - 0.45 * logFrequency[next];
          }
        }
      }
      return scores;
    });
    let bestScore = -Infinity, bestKey;
    const width = choices[0].length;
    for (let start = 0; start < width; start++) {
      let scores = new Float64Array(width).fill(-Infinity);
      scores[start] = 0;
      const parents = [];
      for (let j = 1; j < period; j++) {
        const next = new Float64Array(width).fill(-Infinity);
        const back = new Uint8Array(width);
        for (let b = 0; b < width; b++) for (let a = 0; a < width; a++) {
          const value = scores[a] + edges[j - 1][a * width + b];
          if (value > next[b]) { next[b] = value; back[b] = a; }
        }
        parents[j] = back;
        scores = next;
      }
      for (let end = 0; end < width; end++) {
        const value = scores[end] + edges[period - 1][end * width + start];
        if (value <= bestScore) continue;
        bestScore = value;
        bestKey = new Array(period);
        let at = end;
        for (let j = period - 1; j >= 0; j--) {
          bestKey[j] = choices[j][at].k;
          if (j) at = parents[j][at];
        }
      }
    }
    return bestKey;
  }

  function recoverKeywords(codes, period, language) {
    const columns = Array.from({ length: period }, () => new Uint32Array(size));
    for (let i = 0; i < codes.length; i++) columns[i % period][codes[i]]++;
    // Sparse columns cannot reliably rule out a shift from letter counts alone.
    const shiftsPerColumn = codes.length < size * period ? size : 5;
    const choices = columns.map(column => {
      const options = [];
      for (let k = 0; k < size; k++) {
        let score = 0;
        for (let c = 0; c < size; c++) score += column[c] * logFrequency[mod(c - k)];
        options.push({ k, score });
      }
      return options.sort((a, b) => b.score - a.score).slice(0, shiftsPerColumn);
    });
    let key;
    const sample = codes.subarray(0, 1600);
    const buffer = new Uint8Array(sample.length);
    function decode(input, shifts, output) {
      for (let i = 0; i < input.length; i++) output[i] = (input[i] - shifts[i % period] + size) % size;
    }
    const examined = new Map();
    function evaluateKeyword(plain) {
      const result = evaluate(plain, language);
      let adjustment = 0;
      let shape = language.vowel[plain[0]] * 2 + language.vowel[plain[1]];
      for (let i = 2; i < plain.length; i++) {
        const context = plain[i - 2] * size + plain[i - 1];
        const c = plain[i];
        shape = ((shape << 1) | language.vowel[c]) & 15;
        adjustment += 0.45 * (language.triples[context * size + c] - logFrequency[c]);
        if (i >= 3) adjustment += language.shapes[shape];
      }
      result.score += 0.85 * adjustment / plain.length;
      return result;
    }
    function scoreKey() {
      const word = key.map(k => alphabet[k]).join('');
      if (!examined.has(word)) {
        decode(sample, key, buffer);
        examined.set(word, { key: { word }, ...evaluateKeyword(buffer) });
      }
      return examined.get(word).score;
    }
    // Nearby frequency fits can be separated using adjacent letters and words.
    for (const seed of [choices.map(list => list[0].k), bigramSeed(sample, period, choices, language)]) {
      key = seed;
      scoreKey();
      for (let pass = 0; pass < 3; pass++) {
        let changed = false;
        for (let j = 0; j < key.length; j++) {
          const previous = key[j];
          let best = previous, bestScore = -Infinity;
          for (const option of choices[j]) {
            key[j] = option.k;
            const score = scoreKey();
            if (score > bestScore) { best = key[j]; bestScore = score; }
          }
          key[j] = best;
          if (best !== previous) changed = true;
        }
        if (!changed) break;
      }
    }
    const byScore = (left, right) => right.score - left.score;
    const candidates = Array.from(examined.values()).sort(byScore).slice(0, 5);
    if (sample.length < codes.length) {
      const full = new Uint8Array(codes.length);
      for (const candidate of candidates) {
        decode(codes, indices(candidate.key.word), full);
        Object.assign(candidate, evaluateKeyword(full));
      }
      candidates.sort(byScore);
    }
    return candidates;
  }

  function crack(algorithm, text) {
    const clean = normalize(text);
    const codes = indices(clean);
    if (algorithm !== 'vigenere') return crackSubstitution(algorithm, codes, languageModel());
    if (codes.length <= 8) invalid('text', 'Sekiz kaydırmanın tamamını karşılaştırmak için en az 9 harf girin. Daha uzun bir metin tahmini iyileştirir.');
    const { estimatedPeriod, periods } = estimatePeriod(codes);
    const candidates = recoverKeywords(codes, estimatedPeriod, languageModel());
    return { tested: periods.length, estimatedPeriod, periods, candidates };
  }

  function wordHits(plain) {
    const found = [];
    for (const word of languageModel().dictionary) {
      if (word.length < 2) continue;
      let count = 0, start = 0;
      for (;;) {
        const index = plain.indexOf(word, start);
        if (index < 0) break;
        count++; start = index + 1;
      }
      if (count) found.push({ word, count });
    }
    return found.sort((a, b) => b.count - a.count || b.word.length - a.word.length).slice(0, 4);
  }
  return { alphabet, mod, normalize, validateKey, transform, crack, wordHits, percentages, inverse };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = CipherLab;
