// One marker per pattern in the longest replayed loop. Positions are schematic.
import { readFileSync } from 'node:fs';
import { a } from './layout.mjs';

const { capacity } = JSON.parse(readFileSync(new URL('../assets/data/e1.json', import.meta.url)));
const sizes = Object.keys(capacity.hebb);
const hebb = n => capacity.hebb[n];
const original = n => capacity['kernel_eps=0.01'][n];

function ring(count, outer) {
  // Up to four turns project the long memory loop onto the paper.
  const point = t => {
    const turn = outer ? (count > 100 ? 4 : count > 50 ? 2 : 1)*t : t;
    const r = outer ? 146 + 25*Math.sin(15*t + 1.23) : 76;
    return [231+r*Math.sin(turn), 185-r*Math.cos(turn)].map(n => n.toFixed(2)).join(' ');
  };
  const positions = n => Array.from({length:n}, (_,i) => point(i*2*Math.PI/n));
  const path = positions(outer ? 480 : 128).join(' ');
  return `<path d="M${path}Z" fill="none" stroke="currentColor" stroke-width="${outer ? 1 : 2}" opacity="${outer ? .48 : .86}"/>
    ${positions(count).map(p => `<circle transform="translate(${p})" r="${outer ? 3.35 : 8}"/>`).join('')}`;
}

export function diagram(tr) {
  const label = tr ? 'Merkezlenmiş Hebb' : 'Centred Hebb';
  const kernel = tr ? '2025 kuralı' : '2025 rule';
  return `<figure class="plate">
    <svg aria-hidden="true" viewBox="0 0 510 370" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <g class="circuits">${sizes.map(n => `<g data-size="${n}"${n === '800' ? '' : ' display="none"'}>
        ${ring(hebb(n), true)}
        <g style="color:var(--spot)" fill="currentColor">${ring(original(n), false)}</g>
        <text class="total" x="230" y="195" text-anchor="middle" fill="var(--link)">${original(n)}</text>
        <text class="total" x="505" y="50" text-anchor="end">${hebb(n)}</text>
      </g>`).join('')}</g>
      <text x="231" y="220" text-anchor="middle">${kernel}</text>
      <text x="503" y="74" text-anchor="end">${label}</text>
      <path d="M317 88H505" stroke="currentColor"/>
    </svg>
    <figcaption>
      <div class="size" role="group" aria-label="${tr ? 'Birim sayısı' : 'Network size'}" hidden>
        <span>${tr ? 'Birim sayısı' : 'Network size'}</span>
        ${sizes.map(n => `<button type="button" aria-pressed="${n === '800'}" data-units="${n}">${n}</button>`).join('')}
      </div>
      <span role="status" class="sr-only">${sizes.map(n => `<span data-summary="${n}"${n === '800' ? '' : ' hidden'}>${n} ${tr ? 'birim' : 'units'}. ${kernel} ${original(n)}, ${label} ${hebb(n)}.</span>`).join('')}</span>
      <a href="${a('/experiments/learning-rule-drift/')}">E1 ↗</a> &nbsp;${tr ? 'Her nokta, ağın baştan sona tekrarlayabildiği en uzun döngüdeki bir örüntüyü gösteriyor.' : 'Each dot is one pattern in the longest loop the network could replay.'}
    </figcaption>
  </figure>`;
}

export function introduction(tr) {
  return `<section class="hero">
  <div class="wrap">
    <div>
      <p class="kicker">${tr ? 'Birleşik Zekâ Teorisi' : 'Unified Theory of Intelligence'} · ${tr ? '2. baskı' : '2nd edition'}</p>
      <h1>${tr ? 'Bir ağ ne kadar hatırlar' : 'How much can a network remember'}<span>?</span></h1>
      <p class="lede">${tr ? '2025’te bir öğrenme kuralı önerdim. Bir yıl sonra 800 birimli bir ağda sınadım. Benim kuralımla ağ 9 örüntüyü sırayla tekrarlayabildi. Merkezlenmiş Hebb kuralıyla aynı ağ 195’e ulaştı.' : 'In 2025 I proposed a learning rule. A year later I tested it on a network of 800 units. With my rule it could replay a loop of 9 patterns. With the centred Hebb rule it reached 195.'}</p>
      <div class="hero-links">
        <a class="btn" href="#try">${tr ? 'Kendin dene' : 'Try it yourself'} <span aria-hidden="true">↓</span></a>
        <a href="${a('/paper/')}" hreflang="en">${tr ? 'Makaleyi oku (EN)' : 'Read the paper'}</a>
        <a href="${a('/paper/uti-second-edition.pdf')}" hreflang="en">PDF</a>
      </div>
    </div>
    ${diagram(tr)}
  </div>
</section>`;
}
