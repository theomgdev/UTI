import { a, REPO, SITE } from './layout.mjs';

export const BIBTEX = `@misc{karahan2026uti,
  author       = {Karahan, Cahit},
  title        = {Correlation-Seeking Networks, Put to the Test:
                  A Second Look at the Unified Theory of Intelligence},
  year         = {2026},
  month        = dec,
  version      = {2.0.0},
  howpublished = {\\url{${SITE}/paper/}},
  note         = {Second edition. Code and data: \\url{${REPO}}}
}`;

// Table 1 of the paper, with links to the labs. [claim, verdictClass, verdict, key, slug, id]
export const LEDGER = [
  ['The inverse-difference rule makes correlated neurons synchronise and store patterns', 'fixed', 'Broken, then fixed', 'Capacity grows like N^0.53 instead of N^1.03. It is Hebb plus a hidden drift.', 'learning-rule-drift', 'E1'],
  ['Loops of co-active neurons act as short-term memory', 'holds', 'Holds', 'Loops survive up to load 0.26 to 0.28. Theory says 0.269.', 'loops-working-memory', 'E2'],
  ['The network "thinks until it reaches a conclusion"', 'holds', 'Holds', 'Settling time grows from 1 to 20+ steps as the cue gets more ambiguous.', 'loops-working-memory', 'E2'],
  ['Binary outputs keep learning stable', 'half', 'Half right', 'Recall 0.97 with binary units and a weight budget, 0.29 graded, ≤ 0.25 without a budget.', 'binary-units-weight-budget', 'E5'],
  ['The first 7% of learning sets 70% of behaviour', 'dial', 'A dial, not a law', 'Early share from 0% to 100%. Exactly H(0.07T)/H(T) under 1/t learning.', 'seven-seventy-rule', 'E3'],
  ['Dream-state training builds input-output mappings', 'half', 'Half an algorithm', 'Correlated data: 85% dream only, 100% dream minus wake.', 'dream-and-wake', 'E4'],
  ['New neurons can be added with zero loss', 'fixed', 'Broken, then fixed', 'Old recall 0.41 after naive growth, 0.91 with rehearsal.', 'growth-and-rehearsal', 'E6'],
  ['High inference learning rates absorb harmful patterns quickly', 'confirmed', 'Confirmed, with a formula', 'Capture after about 2.9 (S/η)√(K/N) exposures.', 'safety-capture-formula', 'E7'],
  ['Frozen "safety correlations" resist bypass', 'time', 'Only buys time', 'Safety intact at 1,000 exposures, lost by 3,000.', 'safety-capture-formula', 'E7'],
  ['Bounded plasticity would be a safety buffer', 'confirmed', 'Confirmed', 'Capture impossible for η/γ ≲ 4 in this setting.', 'safety-capture-formula', 'E7'],
  ['Emergent reasoning, creativity, consciousness, infinite scalability, AGI', 'withdrawn', 'Withdrawn as claims', 'Not testable with a few hundred units. Kept as the vision.', null, '§6'],
];
export const LEDGER_TR = [
  'Ters fark kuralı, korelasyonlu nöronları eşzamanlar ve örüntüleri saklar',
  'Birlikte ateşlenen nöron döngüleri kısa süreli bellek olur',
  'Ağ "bir sonuca varana kadar düşünür"',
  'İkili çıktılar öğrenmeyi kararlı tutar',
  'Öğrenmenin ilk %7\'si davranışın %70\'ini belirler',
  'Rüya-durumu eğitimi girdi-çıktı eşlemeleri kurar',
  'Yeni nöronlar kayıpsız eklenebilir',
  'Kullanım sırasında yüksek öğrenme hızı zararlı örüntüleri çabuk kapar',
  'Dondurulmuş "güvenlik korelasyonları" aşılamaz',
  'Sınırlı plastisite bir güvenlik tamponu olur',
  'Ortaya çıkan akıl yürütme, yaratıcılık, bilinç, sınırsız ölçeklenme, AGI',
];
export const VERDICT_TR = { 'Broken, then fixed': 'Bozuk, düzeltildi', Holds: 'Tuttu', 'Half right': 'Yarı doğru', 'A dial, not a law': 'Yasa değil, ayar düğmesi', 'Half an algorithm': 'Algoritmanın yarısı', 'Confirmed, with a formula': 'Doğrulandı, formülüyle', 'Only buys time': 'Sadece zaman kazandırıyor', Confirmed: 'Doğrulandı', 'Withdrawn as claims': 'İddia olarak geri çekildi' };
export const KEY_TR = [
  'Kapasite N^1.03 yerine N^0.53 gibi büyüyor. Aslında Hebb artı gizli bir kayma.',
  'Döngüler 0.26 ile 0.28 yüküne kadar dayanıyor. Teori 0.269 diyor.',
  'İpucu belirsizleştikçe oturma süresi 1 adımdan 20+ adıma çıkıyor.',
  'İkili birim + ağırlık bütçesi: 0.97 hatırlama. Sürekli birim: 0.29. Bütçesiz: ≤ 0.25.',
  'Erken payı %0 ile %100 arasında. 1/t öğrenmede tam olarak H(0.07T)/H(T).',
  'Korelasyonlu veride sadece rüya %85, rüya eksi uyanıklık %100.',
  'Saf büyümede eski anıların hatırlanması 0.41, tekrar (rehearsal) ile 0.91.',
  'Ele geçirme yaklaşık 2.9 (S/η)√(K/N) tekrarda oluyor.',
  'Güvenlik 1.000 tekrarda sağlam, 3.000\'de bozuk.',
  'Bu düzende η/γ ≲ 4 iken ele geçirme imkânsız.',
  'Birkaç yüz birimle test edilemez. Vizyon olarak duruyor.',
];

export const PRINCIPLES = [
  ['Correlation, centred.', 'Strengthen links to neurons that agreed one step ago, weaken links to those that disagreed, by equal amounts. Any similarity kernel must have its mean removed.', 'learning-rule-drift', 'E1'],
  ['Plasticity on a budget.', 'Every neuron\u2019s total incoming strength is held in range. Binary units on a budget make sharp, durable memories; without the budget, any unit type goes deaf.', 'binary-units-weight-budget', 'E5'],
  ['Dream and wake.', 'Learn from the gap between what the world shows and what the network would have done alone. Dreaming alone learns the average.', 'dream-and-wake', 'E4'],
  ['Character is a schedule.', 'How much the first experiences shape the rest is set by the learning-rate schedule and by how much the network learns from its own states.', 'seven-seventy-rule', 'E3'],
  ['Grow quietly, then rehearse.', 'New units start with near-zero weights, and old memories are replayed before new ones are learned.', 'growth-and-rehearsal', 'E6'],
  ['Bound what the world can write.', 'A deployed network\u2019s plasticity stays anchored to its foundation. Freezing part of it is not enough; the plastic rest eventually overwhelms it.', 'safety-capture-formula', 'E7'],
];
export const PRINCIPLES_TR = [
  ['Merkezlenmiş korelasyon.', 'Bir adım önce hemfikir olduğun nöronlarla bağı güçlendir, karşı çıkanlarla zayıflat, eşit miktarda. Her benzerlik çekirdeğinin ortalaması çıkarılmalı.'],
  ['Bütçeli plastisite.', 'Her nöronun toplam gelen bağ gücü belli aralıkta kalır. Bütçeli ikili birimler keskin ve kalıcı anılar yapar; bütçe yoksa her birim türü sağırlaşır.'],
  ['Rüya ve uyanıklık.', 'Dünyanın gösterdiği ile ağın kendi başına yapacağı arasındaki farktan öğren. Tek başına rüya ortalamayı öğrenir.'],
  ['Karakter bir takvimdir.', 'İlk deneyimlerin geri kalanını ne kadar şekillendireceğini öğrenme hızı takvimi ve ağın kendi durumlarından ne kadar öğrendiği belirler.'],
  ['Sessizce büyü, sonra tekrar et.', 'Yeni birimler sıfıra yakın ağırlıklarla başlar; yeni şeyler öğrenmeden önce eski anılar tekrar oynatılır.'],
  ['Dünyanın yazabileceğini sınırla.', 'Kullanımdaki bir ağın plastisitesi temeline demirli kalır. Bir kısmını dondurmak yetmez; plastik kalan kısım eninde sonunda onu ezer.'],
];

export const OPEN_QUESTIONS = [
  ['Do principles 1 to 3 learn anything useful from real data?', 'Byte-level next-symbol prediction on text against a bigram model and a small byte-level transformer; MNIST from raw bits.'],
  ['How does capacity scale with sparse, local connectivity?', 'Sparse random graphs with a million units; measure loop capacity per synapse.'],
  ['Can self-taught learning be steered towards good habits rather than first habits?', 'Add a third factor (reward or novelty) to the rule and repeat E3 and E7.'],
  ['Do two coupled UTI networks share knowledge (the paper\u2019s "swarm")?', 'Feed one network\u2019s states to another; measure transfer, compare with distillation.'],
  ['Does working memory for new information emerge from continuous learning?', 'Present a novel pattern once and test recall after delays: a digit span for networks.'],
];

export function demoHTML(tr = false) {
  const t = tr
    ? { h: 'Aynı döngü, iki kural', sub: 'canlı · 256 birim', hebb: 'merkezlenmiş Hebb', kern: '2025 kuralı (ε = 0.01)', p: 'Döngü uzunluğu P', play: 'Duraklat', step: 'Bir adım', nw: 'Yeni döngü', note: 'İki ağ aynı P rastgele örüntüden oluşan döngüyü saklıyor ve %10\'u bozulmuş aynı ipucundan başlıyor. Her kare bir birim. P\'yi 6\'nın üstüne çıkar ve sağdakini izle.' }
    : { h: 'The same loop, two rules', sub: 'live · 256 units', hebb: 'centred Hebb', kern: '2025 rule (ε = 0.01)', p: 'Loop length P', play: 'Pause', step: 'One step', nw: 'New loop', note: 'Both networks store the same loop of P random patterns and start from the same cue with 10% of it flipped. Each square is one unit. Push P past 6 and watch the one on the right.' };
  return `<div class="demo" id="hero-demo" lang="${tr ? 'tr' : 'en'}">
  <div class="demo-head"><h2>${t.h}</h2><span class="label">${t.sub}</span></div>
  <div class="demo-pair">
    <figure><canvas class="units" data-net="hebb" aria-label="${t.hebb}"></canvas><figcaption><span><span class="swatch" style="background:var(--s1)"></span>${t.hebb}</span><b data-r="hebb-m">–</b></figcaption><div class="meter" style="color:var(--s1)"><i data-r="hebb-bar"></i></div></figure>
    <figure><canvas class="units" data-net="kernel" aria-label="${t.kern}"></canvas><figcaption><span><span class="swatch" style="background:var(--s2)"></span>${t.kern}</span><b data-r="kernel-m">–</b></figcaption><div class="meter" style="color:var(--s2)"><i data-r="kernel-bar"></i></div></figure>
  </div>
  <p class="label" data-r="step" style="margin:.7rem 0 0"></p>
  <p data-r="verdict" style="margin:.3rem 0 0;min-height:3em;font-size:.95rem" aria-live="polite"></p>
  <div class="controls">
    <label class="ctl" style="flex:1"><span>${t.p} <output for="hero-p"></output></span><input type="range" id="hero-p" min="1" max="40" step="1" value="12"></label>
    <div class="btn-row"><button class="btn small" data-play type="button" aria-pressed="true">${t.play}</button><button class="btn ghost small" data-step type="button">${t.step}</button><button class="btn ghost small" data-new type="button">${t.nw}</button></div>
  </div>
  <p class="note">${t.note}</p>
</div>`;
}

export function homeBody(exps) {
  const byslug = Object.fromEntries(exps.map((e) => [e.slug, e]));
  return `
<section class="hero">
  <div class="wrap">
    <div>
      <p class="kicker">Unified Theory of Intelligence · second edition</p>
      <h1>Correlation-seeking networks, put to the test</h1>
      <p class="lede">What if every neuron only asked one question, <em>“who fired with me a moment ago?”</em>, and wired itself accordingly? In 2025 I published that idea with bold claims and not a single experiment. This edition tests every claim on a CPU, compares it with forty years of theory, and keeps, fixes or throws it out.</p>
      <p class="byline">Cahit Karahan · Independent research · December 2026 · v2.0.0</p>
      <div class="btn-row">
        <a class="btn" href="${a('/paper/')}">Read the paper</a>
        <a class="btn ghost" href="${a('/experiments/')}">Run the experiments</a>
        <a class="btn ghost" href="${a('/paper/uti-second-edition.pdf')}">PDF</a>
        <a class="btn ghost" href="${REPO}">Code</a>
      </div>
      <div class="hero-facts">
        <div><b>11</b><span>claims tested</span></div>
        <div><b>7</b><span>experiments, ~3 min on a CPU</span></div>
        <div><b>50</b><span>references, each checked</span></div>
      </div>
    </div>
    ${demoHTML(false)}
  </div>
</section>

<section id="idea">
  <div class="wrap">
    <div class="section-head"><span class="label">The idea</span><div><h2>An anthill of neurons</h2><p>No ant has a plan of the nest, yet the nest gets built. UTI says a brain could work the same way.</p></div></div>
    <div class="two measure-two">
      <div>
        <p>Each neuron watches who was active one step ago and adjusts its incoming connections. Groups that keep firing together end up wired together; groups that keep disagreeing end up wired against each other. No teacher, no backpropagation, no line between training and use. Memory is just the wiring that this produces.</p>
        <p>To test that, the words have to become equations. The smallest model that keeps every ingredient of the 2025 paper has <i>N</i> on/off units, updated together:</p>
        <p class="eq mono" style="font-size:1rem">x<sub>j</sub>(t+1) = sign( Σ<sub>i</sub> W<sub>ji</sub> x<sub>i</sub>(t) )</p>
        <p>Learning happens on every step and uses only those two moments. The 2025 rule and the oldest rule in the book, temporal Hebb, are compared side by side, and the question in every experiment is the same: what does the network return to on its own?</p>
      </div>
      <div>
        <p>The first edition was written in one go, at night, with the confidence of someone who had not yet run the numbers. Reading it a year later I could see two papers in it: a vision, and a list of strong technical claims about that vision.</p>
        <p>The vision is old and in good company: Hebb, Hopfield, and whole research programs today. The technical claims were mine, and claims are things you can test. So I treated my own paper the way I would treat a stranger\u2019s. Where it was right, I say so. Where it was wrong, I say so more loudly, because those are the parts a reader could have built on and been hurt by.</p>
        <p><a href="${a('/whitepaper-2025/')}">Read the original 2025 whitepaper</a>, kept unchanged.</p>
      </div>
    </div>
  </div>
</section>

<section id="results">
  <div class="wrap">
    <div class="section-head"><span class="label">Results</span><div><h2>What held, what broke</h2><p>Table 1 of the paper. Every row links to a page where you can run the experiment in your browser, with the paper\u2019s numbers beside yours.</p></div></div>
    <div class="table-scroll">
    <table class="ledger">
      <thead><tr><th>#</th><th>2025 claim</th><th>Verdict</th><th>Key number</th><th></th></tr></thead>
      <tbody>
      ${LEDGER.map(([claim, cls, v, key, slug, id], i) => `<tr${slug ? ' class="row-link"' : ''}><td class="n">${i + 1}</td><td class="claim">${claim}</td><td class="verdict"><span class="stamp ${cls}">${v}</span></td><td class="key">${key}</td><td class="go">${slug ? `<a href="${a(`/experiments/${slug}/`)}">${id} · run →</a>` : `<a href="${a('/paper/')}#6-what-i-could-not-test-and-what-needs-a-gpu">${id}</a>`}</td></tr>`).join('\n      ')}
      </tbody>
    </table>
    </div>
  </div>
</section>

<section id="theory">
  <div class="wrap">
    <div class="section-head"><span class="label">The revised theory</span><div><h2>Six principles that survived</h2><p>Each keeps an idea of the original and states it in the form that survived the data. What they share: every one adds a small piece of regulation to the anthill. Ants, it turns out, also need rules about how much, when and from whom.</p></div></div>
    <ol class="principles">
      ${PRINCIPLES.map(([h, p, slug, id], i) => `<li><span class="num">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p><a href="${a(`/experiments/${slug}/`)}">Evidence: ${id}, ${byslug[slug].short.toLowerCase()} →</a></li>`).join('\n      ')}
    </ol>
  </div>
</section>

<section id="run">
  <div class="wrap">
    <div class="section-head"><span class="label">Reproduce</span><div><h2>Run it yourself</h2><p>Everything runs on a CPU with NumPy, in about three minutes. Every script fixes its seeds, and every number in the paper maps to a script and a JSON file.</p></div></div>
    <div class="two">
      <div class="copy-wrap"><pre id="cmd-run"><code>git clone https://github.com/theomgdev/UTI.git
cd UTI
pip install -r requirements.txt
./run_all.sh            # regenerates results/ and figures/
python -m pytest -q     # checks the algebra and the basics</code></pre><button class="copy" type="button" data-copy="#cmd-run">Copy</button></div>
      <div>
        <p>No Python at hand? Every experiment also runs in this browser. The model is ported line by line to JavaScript and runs in a Web Worker, and the paper\u2019s numbers are drawn next to yours so you can see where they agree.</p>
        <p class="btn-row"><a class="btn ghost small" href="${a('/experiments/')}">Open the browser labs</a><a class="btn ghost small" href="${REPO}/tree/main/results">Raw results</a></p>
      </div>
    </div>
  </div>
</section>

<section id="open">
  <div class="wrap">
    <div class="section-head"><span class="label">Open questions</span><div><h2>What needs a GPU</h2><p>Reasoning, creativity, consciousness and AGI cannot be tested with a few hundred units, so the paper withdraws them as claims and keeps them as the vision. These questions are within reach of a GPU. Pick one up if you like.</p></div></div>
    <div class="table-scroll"><table class="plain">
      <thead><tr><th>Question</th><th>Suggested experiment</th></tr></thead>
      <tbody>${OPEN_QUESTIONS.map(([q, e]) => `<tr><td>${q}</td><td class="muted">${e}</td></tr>`).join('')}</tbody>
    </table></div>
    <p style="margin-top:1.25rem"><a class="btn ghost small" href="${REPO}/discussions">Talk about it in Discussions</a></p>
  </div>
</section>

<section id="cite">
  <div class="wrap">
    <div class="section-head"><span class="label">Cite</span><div><h2>Citing this work</h2><p>If it is useful to you, please cite it. The repository also carries a <a href="${REPO}/blob/main/CITATION.cff">CITATION.cff</a>, so GitHub shows a “Cite this repository” button.</p></div></div>
    <div class="two">
      <div class="copy-wrap"><pre id="bibtex"><code>${BIBTEX}</code></pre><button class="copy" type="button" data-copy="#bibtex">Copy BibTeX</button></div>
      <div>
        <p class="label">Plain text</p>
        <p id="apa">Karahan, C. (2026). <i>Correlation-Seeking Networks, Put to the Test: A Second Look at the Unified Theory of Intelligence</i> (Version 2.0.0). ${SITE}/paper/</p>
        <p class="btn-row"><button class="copy" type="button" data-copy="#apa">Copy</button> <a class="btn ghost small" href="${a('/cite.bib')}">Download .bib</a></p>
      </div>
    </div>
  </div>
</section>`;
}

export function trBody() {
  return `
<section class="hero">
  <div class="wrap">
    <div>
      <p class="kicker">Birleşik Zekâ Teorisi · ikinci baskı</p>
      <h1>Korelasyon arayan ağlar, sınavda</h1>
      <p class="lede">Her nöron tek bir soru sorsa, <em>“bir an önce benimle kim ateşlendi?”</em>, ve bağlantılarını buna göre kursa ne olur? Bu fikri 2025'te iddialı ama tek bir deney bile içermeyen bir whitepaper olarak yayınladım. Bu baskıda her iddia CPU'da test edildi, kırk yıllık teoriyle karşılaştırıldı ve sonra ya korundu, ya düzeltildi, ya da atıldı.</p>
      <p class="byline">Cahit Karahan · Bağımsız araştırma · Aralık 2026 · v2.0.0</p>
      <div class="btn-row">
        <a class="btn" href="${a('/paper/')}" hreflang="en">Makaleyi oku (İngilizce)</a>
        <a class="btn ghost" href="${a('/experiments/')}" hreflang="en">Deneyleri çalıştır</a>
        <a class="btn ghost" href="${a('/paper/uti-second-edition.pdf')}" hreflang="en">PDF</a>
        <a class="btn ghost" href="${REPO}/blob/main/README_TR.md">GitHub</a>
      </div>
      <div class="hero-facts">
        <div><b>11</b><span>iddia test edildi</span></div>
        <div><b>7</b><span>deney, CPU'da ~3 dk</span></div>
        <div><b>50</b><span>kaynak, tek tek kontrol edildi</span></div>
      </div>
    </div>
    ${demoHTML(true)}
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head"><span class="label">Fikir</span><div><h2>Nöronlardan bir karınca yuvası</h2><p>Hiçbir karıncanın yuvanın planı yok, ama yuva yine de inşa ediliyor. UTI beynin de böyle çalışabileceğini söylüyor.</p></div></div>
    <div class="two">
      <div>
        <p>Her nöron bir adım önce kimin aktif olduğuna bakıyor ve gelen bağlantılarını ayarlıyor. Birlikte ateşlenmeye devam eden gruplar birbirine bağlanıyor, sürekli anlaşamayanlar birbirine karşı bağlanıyor. Öğretmen yok, geri yayılım yok, eğitimle kullanım arasında çizgi yok. Bellek dediğimiz şey, bunun ürettiği bağlantıların ta kendisi.</p>
        <p>Bunu test etmek için kelimelerin denkleme dönmesi gerek. 2025 makalesinin her bileşenini koruyan en küçük model <i>N</i> tane açık/kapalı birimden oluşuyor ve hepsi birlikte güncelleniyor:</p>
        <p class="eq mono" style="font-size:1rem">x<sub>j</sub>(t+1) = sign( Σ<sub>i</sub> W<sub>ji</sub> x<sub>i</sub>(t) )</p>
      </div>
      <div>
        <p>İlk baskıyı bir oturuşta, gece, rakamları henüz çalıştırmamış birinin özgüveniyle yazmıştım. Bir yıl sonra okuyunca içinde iki makale gördüm: bir vizyon, bir de o vizyon hakkında güçlü teknik iddialar listesi.</p>
        <p>Vizyon eski ve iyi bir yerde duruyor: Hebb, Hopfield ve bugün hâlâ süren koca araştırma programları. Teknik iddialar ise benimdi, iddialar da test edilir. O yüzden kendi makaleme bir yabancınınkine davranır gibi davrandım. Haklı olduğu yerde bunu söylüyorum. Yanlış olduğu yerde daha yüksek sesle söylüyorum, çünkü bir okurun üstüne inşa edip zarar görebileceği kısımlar onlar.</p>
        <p><a href="${a('/whitepaper-2025/')}" hreflang="en">2025 orijinal whitepaper</a>, olduğu gibi duruyor.</p>
      </div>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head"><span class="label">Sonuçlar</span><div><h2>Ne tuttu, ne çöktü</h2><p>Makaledeki Tablo 1. Her satır, deneyi tarayıcında çalıştırabileceğin, makalenin sayılarıyla seninkilerin yan yana durduğu bir sayfaya gidiyor (sayfalar İngilizce).</p></div></div>
    <div class="table-scroll">
    <table class="ledger">
      <thead><tr><th>#</th><th>2025 iddiası</th><th>Sonuç</th><th>Kilit sayı</th><th></th></tr></thead>
      <tbody>
      ${LEDGER.map(([, cls, v, , slug, id], i) => `<tr${slug ? ' class="row-link"' : ''}><td class="n">${i + 1}</td><td class="claim">${LEDGER_TR[i]}</td><td class="verdict"><span class="stamp ${cls}">${VERDICT_TR[v]}</span></td><td class="key">${KEY_TR[i]}</td><td class="go">${slug ? `<a href="${a(`/experiments/${slug}/`)}" hreflang="en">${id} · çalıştır →</a>` : `<a href="${a('/paper/')}#6-what-i-could-not-test-and-what-needs-a-gpu" hreflang="en">${id}</a>`}</td></tr>`).join('\n      ')}
      </tbody>
    </table>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head"><span class="label">Yeni teori</span><div><h2>Ayakta kalan altı ilke</h2><p>Her biri orijinaldeki bir fikri tutuyor ve onu veriden sağ çıktığı haliyle söylüyor. Ortak noktaları: her biri karınca yuvasına küçük bir düzenleme ekliyor. Meğer karıncaların da ne kadar, ne zaman ve kimden sorusuna kuralı lazımmış.</p></div></div>
    <ol class="principles">
      ${PRINCIPLES_TR.map(([h, p], i) => `<li><span class="num">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p><a href="${a(`/experiments/${PRINCIPLES[i][2]}/`)}" hreflang="en">Kanıt: ${PRINCIPLES[i][3]} →</a></li>`).join('\n      ')}
    </ol>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head"><span class="label">Tekrar üret</span><div><h2>Kendin çalıştır</h2><p>Her şey NumPy ile CPU'da, yaklaşık üç dakikada çalışıyor. Her betik tohumunu sabitliyor, makaledeki her sayı bir betiğe ve bir JSON dosyasına bağlı.</p></div></div>
    <div class="two">
      <div class="copy-wrap"><pre id="cmd-run"><code>git clone https://github.com/theomgdev/UTI.git
cd UTI
pip install -r requirements.txt
./run_all.sh            # results/ ve figures/ yeniden üretilir
python -m pytest -q     # cebiri ve temel davranışı kontrol eder</code></pre><button class="copy" type="button" data-copy="#cmd-run">Kopyala</button></div>
      <div>
        <p>Python yok mu elinin altında? Her deney bu tarayıcıda da çalışıyor. Model satır satır JavaScript'e taşındı, bir Web Worker içinde çalışıyor ve makalenin sayıları seninkilerin yanına çiziliyor.</p>
        <p class="btn-row"><a class="btn ghost small" href="${a('/experiments/')}" hreflang="en">Tarayıcı laboratuvarları</a></p>
      </div>
    </div>
  </div>
</section>

<section id="atif">
  <div class="wrap">
    <div class="section-head"><span class="label">Atıf</span><div><h2>Bu çalışmaya atıf</h2><p>İşine yaradıysa atıf yaparsan sevinirim. Depoda bir <a href="${REPO}/blob/main/CITATION.cff">CITATION.cff</a> da var, GitHub bunun için “Cite this repository” butonu gösteriyor.</p></div></div>
    <div class="copy-wrap"><pre id="bibtex"><code>${BIBTEX}</code></pre><button class="copy" type="button" data-copy="#bibtex">BibTeX kopyala</button></div>
  </div>
</section>`;
}

export function experimentsIndexBody(exps) {
  return `
<div class="wrap lab-hero">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${a('/')}">UTI</a> / Experiments</nav>
  <p class="kicker">Browser labs</p>
  <h1>Seven experiments you can run here</h1>
  <p class="tldr">Each claim of the 2025 paper became a question a CPU can answer. Each page below runs that experiment in your browser, ported line by line from the Python scripts, and draws the paper\u2019s numbers next to yours. Change the knobs; break things; see where the theory holds.</p>
</div>
<div class="wrap">
  <ul class="exp-list">
    ${exps.map((e) => `<li><a href="${a(`/experiments/${e.slug}/`)}"><span class="id">${e.id}</span><div><h3>${e.title}</h3><p>${e.description}</p></div><div class="stampcell"><span class="stamp ${e.verdict[0]}">${e.verdict[1]}</span></div><div class="key">${e.key}</div></a></li>`).join('\n    ')}
  </ul>
  <p class="honest" style="margin-top:2rem">The numbering follows the scripts in the repository (E1 to E7); the order follows the paper (§4.1 to §4.7). Everything runs locally; nothing is sent anywhere.</p>
</div>`;
}
