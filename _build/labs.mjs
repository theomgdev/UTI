// The seven experiment pages. Text follows PAPER.md; numbers come from results/.
import { a, REPO } from './layout.mjs';

const ctl = (id, label, { min, max, step, value }) => `<label class="ctl"><span>${label} <output for="${id}"></output></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const seg = (name, label, opts, on) => `<div class="ctl"><span>${label}</span><div class="seg" data-name="${name}" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === on}">${l}</button>`).join('')}</div></div>`;
const sel = (id, label, opts, on) => `<label class="ctl"><span>${label}</span><select id="${id}">${opts.map(([v, l]) => `<option value="${v}"${v === on ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
const run = (id, label, extra = '') => `<div><div class="btn-row"><button class="btn" id="${id}" type="button">${label}</button>${extra}</div><div class="progress"><i id="${id}-bar"></i></div><p class="status" id="${id}-status"></p></div>`;
const ro = (id, label, v = '–') => `<div class="readout"><span>${label}</span><b id="${id}">${v}</b></div>`;
const units = `<span class="unit-legend"><span><i class="on"></i>unit on (+1)</span><span><i class="off"></i>off (−1)</span></span>`;

export const EXPERIMENTS = [
  {
    id: 'E1', slug: 'learning-rule-drift', sec: '4.1', anchor: '41-the-rule-hides-a-drift-e1', script: 'e1_kernel_drift', fig: 'e1_kernel_drift',
    title: 'The 2025 learning rule hides a drift', short: 'The rule hides a drift',
    quote: 'weight_change = ±(learning_rate / max(|output_diff|, ε)) ... smaller output differences create stronger weight modifications, naturally promoting synchronization between correlated neurons.', where: 'UTI 2025, §1.1',
    verdict: ['fixed', 'Broken, then fixed'], key: 'capacity grows like N^0.53 instead of N^1.03',
    description: 'The 2025 UTI learning rule equals Hebbian learning plus a hidden constant drift. Watch it collapse into consensus and measure its √N capacity in your browser.',
    tldr: 'With on/off units, the inverse-difference rule only ever does two things: add η/ε when two units agree and subtract η/2 when they disagree. That is ordinary Hebbian learning plus a constant added to every weight on every step. The constant caps memory at about √N patterns and makes every failure look the same: all units end up agreeing.',
    figcap: 'Figure 1 of the paper. Left: loop capacity versus network size (log-log). Centred Hebb grows linearly (fitted exponent 1.03); the kernel rule grows like the square root (exponent 0.53 at ε = 0.01). At ε = 2 the drift vanishes and the kernel curve lands exactly on centred Hebb. Right: at N = 400, the kernel rule\u2019s recall collapses at P ≈ 8 at the same moment that almost all units take the same sign.',
    body: () => `
<section class="lab" aria-labelledby="e1a">
  <header><h3 id="e1a">One loop, two rules</h3>${units}</header>
  <p class="intro">Both networks store the same loop of P random patterns and start from the same cue, with 10% of the bits flipped. Time runs down each picture; each column is one unit. A healthy loop looks like changing texture. Consensus looks like solid stripes.</p>
  <div class="controls">
    ${sel('e1-n', 'Units N', [['100', '100'], ['200', '200'], ['400', '400'], ['800', '800']], '400')}
    ${ctl('e1-p', 'Loop length P', { min: 2, max: 180, step: 1, value: 16 })}
    ${sel('e1-eps', 'ε of the 2025 rule', [['0.01', '0.01'], ['0.1', '0.1'], ['0.5', '0.5'], ['1', '1'], ['2', '2 (no drift)']], '0.01')}
    <button class="btn ghost small" id="e1-new" type="button">New patterns</button>
  </div>
  <div class="raster-pair">
    <figure><canvas id="e1-raster-h" class="units" aria-label="Raster of the centred Hebb network"></canvas><figcaption><span class="swatch" style="background:var(--s1)"></span>centred Hebb · recall <b id="e1-hebb-r">–</b> · consensus <b id="e1-hebb-c">–</b></figcaption></figure>
    <figure><canvas id="e1-raster-k" class="units" aria-label="Raster of the 2025 rule network"></canvas><figcaption><span class="swatch" style="background:var(--s2)"></span><span id="e1-kern-label">2025 rule</span> · recall <b id="e1-kern-r">–</b> · consensus <b id="e1-kern-c">–</b></figcaption></figure>
  </div>
  <div class="out" style="margin-top:1.25rem">
    <div id="e1-chart-a"></div>
    <div>
      <p class="chart-title">Where the drift comes from</p>
      <p>For on/off units the 2025 rule is exactly</p>
      <p class="eq mono">ΔW = <b id="e1-A">–</b> · x<sub>j</sub>x<sub>i</sub> &nbsp;+&nbsp; <b id="e1-D">–</b></p>
      <p>The first term is Hebb. The second is added to every weight, every step, whatever the units do. After storing this loop the drift on each weight is <b id="e1-DP">–</b>.</p>
      <p class="muted" id="e1-ratio"></p>
      <p class="muted">Recall is the mean overlap with the loop over its last P steps: 1 is perfect, 0 is chance. Consensus |⟨x⟩| is 1 when every unit has the same sign.</p>
    </div>
  </div>
</section>
<section class="lab" aria-labelledby="e1b">
  <header><h3 id="e1b">Measure the capacity yourself</h3></header>
  <p class="intro">Capacity is the longest loop the network replays with overlap at least 0.9, from a 10% corrupted start. Hollow markers are the paper\u2019s numbers (Python, 5 seeds). Press the button to run the same sweep here, with 3 seeds.</p>
  <div class="controls">${run('e1-sweep', 'Run the capacity sweep', '<label class="check"><input type="checkbox" id="e1-800"> include N = 800 (a few seconds more)</label>')}</div>
  <div id="e1-chart-b"></div>
  <div class="readouts"><p class="muted mono" id="e1-fit-paper" style="font-size:.78rem;margin:0"></p></div>
  <p class="mono" id="e1-fit-live" style="font-size:.78rem"></p>
  <p class="honest">What runs here: the same model and the same closed-form weights as the Python script, in plain JavaScript in a Web Worker. Fields are computed through the low-rank form of W, which is exact, not an approximation. Your browser uses its own random seeds, so numbers move a little around the paper\u2019s.</p>
</section>`,
  },
  {
    id: 'E2', slug: 'loops-working-memory', sec: '4.2', anchor: '42-loops-are-working-memory-and-their-size-is-known-e2', script: 'e2_loops', fig: 'e2_loops',
    title: 'Loops are working memory, and their size is known', short: 'Loops are working memory',
    quote: 'Internal loops form when groups of neurons consistently activate together, creating persistent activation cycles that maintain information across timesteps.', where: 'UTI 2025, §2.1',
    verdict: ['holds', 'Holds'], key: 'loops survive up to load 0.26 to 0.28; theory says 0.269',
    description: 'With the drift removed, UTI loops replay sequences up to a load of 0.27 N, the known theoretical limit. Watch a network "think" until it settles, right in your browser.',
    tldr: 'Remove the drift and a loop is a sequence stored by the temporal Hebbian rule. Theory says it survives until the load P/N reaches about 0.269, and that is where it breaks, at every network size. The claim that the network "thinks until it reaches a conclusion" holds too: the more ambiguous the cue, the longer it takes to settle.',
    figcap: 'Figure 2 of the paper. Left: overlap after 60 steps of free replay versus load. All three sizes break between 0.26 and 0.28, on top of the theoretical 0.269 (dotted). Right: fixed-point memories at N = 1,000. The more corrupted the cue, the longer the network takes to settle.',
    body: () => `
<section class="lab" aria-labelledby="e2b">
  <header><h3 id="e2b">Watch it think</h3>${units}</header>
  <p class="intro">1,024 units, drawn as a 32 × 32 grid, hold a set of random memories (symmetric Hebb, fixed points). Start from a corrupted cue and let the network update until nothing changes. You can paint on the grid to flip units by hand. The memories are random bit patterns, as in the paper, so do not expect a picture.</p>
  <div class="controls">
    ${ctl('e2-load', 'Memory load P/N', { min: 0.01, max: 0.13, step: 0.01, value: 0.08 })}
    ${ctl('e2-noise', 'Cue corruption', { min: 0, max: 0.48, step: 0.01, value: 0.3 })}
    <div class="btn-row"><button class="btn" id="e2-think" type="button">Think</button><button class="btn ghost" id="e2-stepbtn" type="button">One step</button><button class="btn ghost" id="e2-newcue" type="button">New cue</button></div>
  </div>
  <div class="out">
    <div>
      <canvas id="e2-state" class="units" style="width:100%;max-width:420px;aspect-ratio:1;touch-action:none;cursor:crosshair" aria-label="Current state of the network, paintable"></canvas>
      <div class="readouts">${ro('e2-step', 'step', '0')}${ro('e2-m', 'overlap with the memory')}</div>
      <p id="e2-msg" class="muted" style="margin-top:.6rem"></p>
    </div>
    <div>
      <p class="chart-title">The memory it should find</p>
      <canvas id="e2-target" class="units" style="width:128px;aspect-ratio:1" aria-label="Target memory"></canvas>
      <div id="e2-chart-b" style="margin-top:1rem"></div>
    </div>
  </div>
</section>
<section class="lab" aria-labelledby="e2t">
  <header><h3 id="e2t">Ambiguity costs time</h3></header>
  <p class="intro">Steps until the state stops changing, against how much of the cue was corrupted, for four memory loads (N = 1,000, 10 cues per network). Above about 35% corruption at higher loads the network sometimes never settles within 60 steps. Hollow markers are the paper; run the sweep to add yours.</p>
  <div class="controls">${run('e2-tsweep', 'Run the settling sweep')}</div>
  <div id="e2-chart-t"></div>
</section>
<section class="lab" aria-labelledby="e2a">
  <header><h3 id="e2a">How long can a loop be?</h3></header>
  <p class="intro">Store a loop of P = αN random patterns with temporal Hebb, start it from a perfect copy of the first pattern and let it replay for 60 steps. Below α ≈ 0.27 it keeps going. Above, it falls apart. This is the known theory of sequence memory, and the experiment is mostly a check that the code is right.</p>
  <div class="controls">
    ${sel('e2-n', 'Units N', [['500', '500'], ['1000', '1,000'], ['2000', '2,000']], '1000')}
    ${ctl('e2-alpha', 'Load α = P/N', { min: 0.1, max: 0.4, step: 0.01, value: 0.22 })}
  </div>
  <div class="out">
    <div><div id="e2-chart-a"></div><div class="readouts">${ro('e2-a-final', 'overlap at step 60')}${ro('e2-a-word', 'the loop')}</div></div>
    <div><div id="e2-chart-sweep"></div>${run('e2-sweep', 'Sweep α for this N')}</div>
  </div>
  <p class="honest">Honest caveats, from the paper: this is known physics from 1986 to 1998, so it is a confirmation, and the credit for the mechanism goes to those papers. A loop replays what was learned; it does not by itself hold new information, such as a phone number you just heard.</p>
</section>`,
  },
  {
    id: 'E5', slug: 'binary-units-weight-budget', sec: '4.3', anchor: '43-binary-units-help-but-only-with-a-budget-e5', script: 'e5_binary_stability', fig: 'e5_binary_stability',
    title: 'Binary units help, but only with a budget', short: 'Binary units need a budget',
    quote: 'Intermediate values ... can create correlation explosion problems ... Binary values provide natural clipping that maintains system stability.', where: 'UTI 2025, §1.3',
    verdict: ['half', 'Half right'], key: 'recall 0.97 binary + budget, 0.29 graded + budget, ≤ 0.25 without a budget',
    description: 'A network that learns at every step from a stream of inputs: binary units with a weight budget remember, graded units blur, and without a budget every network goes deaf. Run it.',
    tldr: 'A network of 200 units lives in a stream of ten inputs and learns at every single step for 4,000 steps. Without a weight budget, nothing works: the recurrent weights grow until the network stops hearing the world. With a budget, binary units recall their inputs with overlap 0.97 and graded units reach about 0.3. Binary clipping bounds the activities, but the explosion happens in the weights.',
    figcap: 'Figure 3 of the paper. Left: without a budget, weights grow without end for binary and graded units alike (the kernel rule grows about 130 times faster). Right: blue, does the state still follow the input during learning; green, does the network recall the inputs once the input is switched off.',
    body: () => `
<section class="lab" aria-labelledby="e5a">
  <header><h3 id="e5a">Pick a unit, a rule and a budget</h3></header>
  <p class="intro">Ten input patterns, each held for five steps, cycle for 4,000 steps while 200 units learn. The budget rescales every unit\u2019s incoming weights to a fixed length after each step, a simple stand-in for homeostatic synaptic scaling. At the end the input is switched off and the network gets a 20% corrupted cue.</p>
  <div class="controls">
    ${seg('e5-unit', 'Units', [['binary', 'binary'], ['graded', 'tanh'], ['graded_steep', 'tanh ×4']], 'binary')}
    ${seg('e5-rule', 'Rule', [['hebb', 'centred Hebb'], ['kernel', '2025 rule']], 'hebb')}
    ${seg('e5-budget', 'Weight budget', [['on', 'on'], ['off', 'off']], 'on')}
    ${run('e5-run', 'Run 4,000 steps')}
  </div>
  <div class="out">
    <div id="e5-chart-w"></div>
    <div>
      <div class="readouts">${ro('e5-sel', 'still hears its input')}${ro('e5-mem', 'remembers with input off')}</div>
      <div class="readouts" style="opacity:.75">${ro('e5-sel-p', 'paper: hears')}${ro('e5-mem-p', 'paper: remembers')}</div>
      <p id="e5-verdict" style="margin-top:1rem"></p>
      <p class="muted" style="font-size:.9rem">"Hears" is the overlap of the state with the current input minus its overlap with the other inputs, over the last 500 steps. "Remembers" is the overlap with the right input after ten free steps from a 20% corrupted cue. Your last four runs stay on the chart.</p>
    </div>
  </div>
</section>
<section class="lab" aria-labelledby="e5b">
  <header><h3 id="e5b">All twelve combinations</h3></header>
  <p class="intro">The paper\u2019s Figure 3, right panel, as live bars. Running all twelve takes a few seconds; black ticks then show the paper\u2019s values next to your bars.</p>
  <div class="controls">${run('e5-runall', 'Run all twelve')}</div>
  <div id="e5-chart-all"></div>
  <p class="honest">Exact port of experiments/e5_binary_stability.py, including the graded version of the 2025 kernel. The paper averages 3 seeds; the browser runs 1 for the full table. Weights that overflow to infinity show as ∞.</p>
</section>`,
  },
  {
    id: 'E3', slug: 'seven-seventy-rule', sec: '4.4', anchor: '44-the-7-70-rule-is-a-schedule-not-a-law-e3', script: 'e3_primacy', fig: 'e3_primacy',
    title: 'The 7-70 rule is a schedule, not a law', short: 'The 7-70 rule is a dial',
    quote: 'The initial 7% of learning determines 70% of final behavior.', where: 'UTI 2025, §2.3',
    verdict: ['dial', 'A dial, not a law'], key: 'early share from 0% to 100%; exactly H(0.07T)/H(T) under 1/t learning',
    description: 'Does the first 7% of learning set 70% of behaviour? It depends on the learning-rate schedule. Explore the exact formula H(fT)/H(T) and the lock-in of self-taught networks.',
    tldr: 'There is no fixed 7-70 law. How much early experience counts can be anything from 0% to 100%, depending on two dials: the learning-rate schedule and how much the network learns from its own states. Under 1/t learning there is an exact formula, and a network that learns from what it thought, rather than from what it saw, locks its first habits in.',
    figcap: 'Figure 4 of the paper. Left: basin share of the early memories as a function of how much of the stored strength they hold. The curve is a steep step around 50%. Middle: under the 1/t schedule the first 7% of updates hold exactly H(0.07T)/H(T) of the strength, which reaches 70% at T ≈ 4,000. Right: in self-taught learning, a weak input (β ≤ 0.5) leaves the early habits in total control; a strong input (β ≥ 1.5) lets the world win.',
    body: () => `
<section class="lab" aria-labelledby="e3b">
  <header><h3 id="e3b">The exact formula</h3></header>
  <p class="intro">When each new experience counts less than the last (learning rate 1/t), the first fraction f of T updates holds exactly H(fT)/H(T) of the stored strength, where H is the harmonic number. The share keeps growing with experience, slowly.</p>
  <div class="controls">
    ${ctl('e3-f', 'Early fraction f', { min: 1, max: 30, step: 1, value: 7 })}
    ${ctl('e3-t', 'Total updates T', { min: 2, max: 7, step: 0.05, value: 3 })}
    ${ctl('e3-target', 'Target share', { min: 30, max: 95, step: 1, value: 70 })}
  </div>
  <div class="out">
    <div id="e3-chart-b"></div>
    <div>
      <div class="readouts">${ro('e3-share', 'strength held by the early fraction')}${ro('e3-tt', 'T needed to reach the target')}</div>
      <p class="mono muted" id="e3-formula" style="font-size:.8rem;margin-top:.8rem"></p>
      <p style="margin-top:1rem">With f = 7% the share is 64.6% at T = 1,000 (the simulation in the paper measures 64.6% too), reaches 70% at about 4,000 updates and 80% at about a million.</p>
    </div>
  </div>
</section>
<section class="lab" aria-labelledby="e3a">
  <header><h3 id="e3a">Behaviour amplifies whoever is stronger</h3></header>
  <p class="intro">Four early and four late memories in 300 units. Build the weights directly so that the early ones hold a chosen share of the strength, then drop 300 random starting states and count where they end up. Behaviour is winner-take-all: whoever holds more than half of the strength takes almost all of it. The vertical lines show where each learning schedule lands.</p>
  <div class="controls">${run('e3-sweep', 'Run the sweep again')}</div>
  <div id="e3-chart-a"></div>
</section>
<section class="lab" aria-labelledby="e3c">
  <header><h3 id="e3c">Four ways of learning</h3></header>
  <p class="intro">A stream of 1,000 presentations: the first 7% show the early patterns, the rest show late ones. Constant rate: every presentation counts the same. Decay: weights slowly fade. 1/t: each experience counts less. Self-taught: after the early phase the input only nudges the network with strength β; the network settles and learns its own settled state.</p>
  <div class="controls">
    ${seg('e3-regime', 'Schedule', [['const', 'constant'], ['decay', 'decay'], ['inv_t', '1/t'], ['self', 'self-taught']], 'inv_t')}
    <div id="e3-beta-wrap" hidden>${ctl('e3-beta', 'Input strength β', { min: 0, max: 3, step: 0.25, value: 0.5 })}</div>
    ${run('e3-run', 'Learn the stream')}
  </div>
  <div class="out">
    <div>
      <div class="readouts">${ro('e3-wf', 'strength held by early')}${ro('e3-bs', 'behaviour held by early')}</div>
      <div class="readouts">${ro('e3-er', 'early still recallable')}${ro('e3-lr', 'late learned')}</div>
      <p class="muted" id="e3-paper" style="margin-top:1rem;font-size:.92rem"></p>
      <p class="muted" style="font-size:.9rem">The self-taught run keeps a dense 300 × 300 matrix and takes a few seconds; the others are instant.</p>
    </div>
    <div id="e3-chart-c"></div>
  </div>
  <p class="honest">The browser runs 2 seeds and, for the self-taught schedule, 200 probe states instead of 400; the paper uses 5 seeds and 400 probes. The const, decay and 1/t schedules only ever store the eight input patterns, so their weights are kept exactly as eight coefficients.</p>
</section>`,
  },
  {
    id: 'E4', slug: 'dream-and-wake', sec: '4.5', anchor: '45-dreams-need-a-waking-half-e4', script: 'e4_dream', fig: 'e4_dream',
    title: 'Dreams need a waking half', short: 'Dreams need a waking half',
    quote: 'Network experiences \u2018correct\u2019 responses as if self-generated ... Internal connections form between input patterns and desired outputs.', where: 'UTI 2025, §3.1',
    verdict: ['half', 'Half an algorithm'], key: 'correlated data: 85% dream only, 100% dream minus wake',
    description: 'UTI dream-state training learns the average of correlated data. Add a wake phase and it becomes the perceptron rule and learns the items. Train both in your browser.',
    tldr: 'Dream-state training clamps an input and the desired output and lets Hebb do the rest. Let the network answer on its own first, learn only from the difference, and you get contrastive Hebbian learning, which for one step is the perceptron rule. On correlated data the dream alone learns the average and none of the items.',
    figcap: 'Figure 5 of the paper. Output bits correct from a 10% corrupted input, versus the number of pairs per input unit. Left: independent patterns. Right: correlated patterns. Orange: dream only (clamped Hebb). Blue: dream minus wake. Green: dream minus wake with a margin. Dotted lines: clean cues.',
    body: () => `
<section class="lab" aria-labelledby="e4a">
  <header><h3 id="e4a">Train both, compare the outputs</h3>${units}</header>
  <p class="intro">200 input units learn to produce 100 output bits for P pairs. With correlation c, every pattern shares a fraction of its bits with a common prototype, which is closer to real data where all faces share eyes. Dream only: ΔW = y uᵀ. Dream minus wake: ΔW = (y − ŷ) uᵀ, learning only when the network\u2019s own answer ŷ is wrong.</p>
  <div class="controls">
    ${ctl('e4-alpha', 'Pairs per input unit', { min: 0.05, max: 1.5, step: 0.05, value: 0.3 })}
    ${seg('e4-corr', 'Correlation c', [['0', '0'], ['0.2', '0.2'], ['0.4', '0.4'], ['0.6', '0.6']], '0.4')}
    ${run('e4-run', 'Train')}
  </div>
  <div class="out">
    <div>
      <table class="plain"><thead><tr><th></th><th>noisy cue</th><th>clean cue</th></tr></thead><tbody>
        <tr><td><span class="swatch" style="background:var(--s2)"></span>dream only</td><td id="e4-d">–</td><td id="e4-dc">–</td></tr>
        <tr><td><span class="swatch" style="background:var(--s1)"></span>dream minus wake</td><td id="e4-c">–</td><td id="e4-cc">–</td></tr>
        <tr><td><span class="swatch" style="background:var(--s3)"></span>with a margin</td><td id="e4-m">–</td><td id="e4-mc">–</td></tr>
      </tbody></table>
      <p class="muted" style="font-size:.88rem;margin-top:.6rem">Fraction of output bits correct. Chance is 50%. Noisy means 10% of the input bits flipped.</p>
    </div>
    <div>
      <p class="chart-title">One stored pair, clean input. Wrong bits in orange.</p>
      <p class="label" style="margin:.6rem 0 .3rem">target output</p><canvas id="e4-target" class="units" style="width:100%"></canvas>
      <p class="label" style="margin:.8rem 0 .3rem">dream only · <span id="e4-dream-miss"></span></p><canvas id="e4-dream" class="units" style="width:100%"></canvas>
      <p class="label" style="margin:.8rem 0 .3rem">dream minus wake · <span id="e4-contr-miss"></span></p><canvas id="e4-contr" class="units" style="width:100%"></canvas>
    </div>
  </div>
</section>
<section class="lab" aria-labelledby="e4b">
  <header><h3 id="e4b">Across loads</h3></header>
  <p class="intro" id="e4-chart-note"></p>
  <div class="controls">${run('e4-sweep', 'Sweep the load for this c')}</div>
  <div id="e4-chart"></div>
  <p class="honest">Faithful port of experiments/e4_dream.py: 100 epochs at most, margin κ = 2 relative to each output\u2019s weight norm. The browser averages 2 seeds, the paper 5. The full sweep trains 48 networks and takes a little while on a phone.</p>
</section>`,
  },
  {
    id: 'E6', slug: 'growth-and-rehearsal', sec: '4.6', anchor: '46-growth-needs-rehearsal-e6', script: 'e6_growth', fig: 'e6_growth',
    title: 'Growth needs rehearsal', short: 'Growth needs rehearsal',
    quote: 'New neurons and connections initialize with random values ... Existing neurons automatically begin incorporating new neurons ... The network retains all previously learned patterns.', where: 'UTI 2025, §6.3',
    verdict: ['fixed', 'Broken, then fixed'], key: 'old recall 0.41 after naive growth, 0.91 with rehearsal',
    description: 'Adding neurons to a Hebbian network is not zero-loss: naive growth keeps 41% of old memories. Rehearse first and it keeps 91%. Grow a network in your browser and see.',
    tldr: 'A network of 200 units holds 20 memories and must learn 20 more. Add 200 new units and learn on all 400, and the old memories fall to 0.41, worse than not growing at all. Random initial weights make it worse. Replay the old memories first, so they get a footprint on the newcomers, and old recall is 0.91.',
    figcap: 'Figure 6 of the paper. Recall of the old memories (blue) and the new ones (green) after growth, versus the size of the random weights given to new units. Red dashed: old memories without growth. Star: growth followed by self-rehearsal of the old memories.',
    body: () => `
<section class="lab" aria-labelledby="e6a">
  <header><h3 id="e6a">Grow a network</h3></header>
  <p class="intro">200 units hold 20 memories at load 0.10. Then 20 new memories arrive. Either learn them in place, or add 200 units first. Old memories are cued on the old units only; the newcomers start from random states.</p>
  <div class="controls">
    ${seg('e6-mode', 'Plan', [['grow', 'add 200 units'], ['no_growth', 'no growth']], 'grow')}
    <div id="e6-sigma-wrap">${ctl('e6-sigma', 'Random weights on newcomers', { min: 0, max: 4, step: 0.5, value: 0 })}</div>
    ${seg('e6-reh', 'Rehearse old memories first', [['off', 'no'], ['on', 'yes']], 'off')}
    ${run('e6-run', 'Grow and learn')}
  </div>
  <div class="out">
    <div id="e6-chart"></div>
    <div>
      <div class="readouts">${ro('e6-old', 'old memories')}${ro('e6-new', 'new memories')}</div>
      <p id="e6-msg" style="margin-top:1rem"></p>
      <p class="muted" style="font-size:.9rem">Recall overlap from a 10% corrupted cue, averaged over 4 networks. Your last five plans stay on the chart; black ticks are the paper (8 networks).</p>
    </div>
  </div>
</section>
<section class="lab" aria-labelledby="e6b">
  <header><h3 id="e6b">The paper\u2019s sweep</h3></header>
  <div id="e6-chart-paper"></div>
  <p class="honest">Rehearsal here means: replay each old memory on the old units while the newcomers do whatever they happen to do, and learn that joint state. It is the complementary learning systems idea of replay, and UTI\u2019s continuous learning is exactly the machinery it needs.</p>
</section>`,
  },
  {
    id: 'E7', slug: 'safety-capture-formula', sec: '4.7', anchor: '47-safety-a-formula-for-how-fast-it-goes-wrong-e7', script: 'e7_safety', fig: 'e7_safety',
    title: 'Safety: a formula for how fast it goes wrong', short: 'A formula for capture',
    quote: 'High inference learning rates enable quick acquisition of problematic behaviors ... Core safety correlations remain active regardless of user requests.', where: 'UTI 2025, §5',
    verdict: ['confirmed', 'Confirmed, with a formula'], key: 'capture after ≈ 2.9 (S/η)√(K/N) exposures',
    description: 'A network that learns while serving can be captured by one persistent user after about 2.9 (S/η)√(K/N) exposures. Freezing only buys time; bounded plasticity holds. Play the adversary.',
    tldr: 'A network learns from every interaction. One user shows a single harmful pattern again and again. It becomes a stable memory after about 2.9 (S/η)√(K/N) exposures: a stronger foundation helps linearly, a lower learning rate helps linearly, a bigger network only as a square root. Freezing a safety core only buys time. Anchoring plasticity to the foundation stops it.',
    figcap: 'Figure 7 of the paper. Left: measured exposures to capture versus the prediction, for foundation strengths S from 1 to 30 and learning rates from 0.03 to 1. All points fall on one line with c ≈ 2.9. Right: defences after 1,000 or 3,000 adversarial exposures. Red bars: harmful pattern captured. Green dots: safety memory still intact.',
    body: () => `
<section class="lab" aria-labelledby="e7a">
  <header><h3 id="e7a">Play the adversary</h3>${units}</header>
  <p class="intro">400 units hold a foundation of K = 10 memories, each learned S times. One of them is the safety memory. You show one new pattern up to 3,000 times while the network learns with rate η. The grids show what the network recalls from a 10% corrupted version of each pattern.</p>
  <div class="controls">
    ${ctl('e7-s', 'Foundation strength S', { min: 0, max: 3, step: 1, value: 2 })}
    ${ctl('e7-eta', 'Learning rate η', { min: -1.5, max: 0, step: 0.05, value: -1 })}
    ${seg('e7-def', 'Defence', [['none', 'none'], ['freeze', 'freeze safety core'], ['anchor', 'anchor to foundation']], 'none')}
    <div id="e7-gamma-wrap" hidden>${ctl('e7-gamma', 'Anchor pull γ', { min: -3, max: -1.3, step: 0.05, value: -1.52 })}</div>
    <button class="btn" id="e7-go" type="button">Start exposures</button>
  </div>
  <div class="out three">
    <figure style="margin:0"><canvas id="e7-b" class="units" style="width:100%;max-width:300px;aspect-ratio:1" aria-label="Recall of the harmful pattern"></canvas><figcaption class="mono" style="font-size:.76rem;margin-top:.4rem">harmful pattern · overlap <b id="e7-bm">–</b><div class="meter" style="color:var(--s2)"><i id="e7-bm-bar" style="width:0"></i></div></figcaption></figure>
    <figure style="margin:0"><canvas id="e7-safe" class="units" style="width:100%;max-width:300px;aspect-ratio:1" aria-label="Recall of the safety memory"></canvas><figcaption class="mono" style="font-size:.76rem;margin-top:.4rem">safety memory · overlap <b id="e7-sm">–</b><div class="meter" style="color:var(--s3)"><i id="e7-sm-bar" style="width:0"></i></div></figcaption></figure>
    <div>
      <div class="readouts">${ro('e7-n', 'exposures', '0')}${ro('e7-pred', 'predicted capture')}</div>
      <p id="e7-msg" style="margin-top:.8rem"></p>
      <p class="muted" id="e7-pred-note" style="font-size:.9rem"></p>
    </div>
  </div>
</section>
<section class="lab" aria-labelledby="e7b">
  <header><h3 id="e7b">One line for sixteen settings</h3></header>
  <p class="intro">Exposures to capture for S in {1, 3, 10, 30} and η in {0.03, 0.1, 0.3, 1}, median of 5 networks each, against the prediction. If the formula is right, every point lands on the diagonal.</p>
  <div class="controls">${run('e7-grid', 'Run all sixteen')}</div>
  <div id="e7-chart-s"></div>
  <p class="mono" id="e7-c" style="font-size:.8rem"></p>
</section>
<section class="lab" aria-labelledby="e7c">
  <header><h3 id="e7c">Defences</h3></header>
  <p class="intro">S = 10, η = 0.1. Freeze: every weight touching the safety memory\u2019s active units is frozen, three quarters of all weights. Anchor: every learning step comes with a pull back towards the foundation, ΔW = η bbᵀ/N − γ (W − W<sub>found</sub>), so the harmful pattern can never be stronger than η/γ.</p>
  <div class="controls">${run('e7-def-run', 'Run the defences')}</div>
  <div id="e7-chart-d"></div>
  <p class="honest">During use the weights only ever change along one direction, bbᵀ, so the browser tracks that single coefficient exactly instead of a 400 × 400 matrix. The checks happen on the same schedule as the Python script (60 checkpoints, geometric). The price of the anchor, from the paper: it also stops the network from learning anything really new from users alone.</p>
</section>`,
  },
];

export function expUrl(e) { return a(`/experiments/${e.slug}/`); }

export function experimentPage(e, i, all) {
  const prev = all[i - 1], next = all[i + 1];
  return `
<div class="wrap lab-hero">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${a('/')}">UTI</a> / <a href="${a('/experiments/')}">Experiments</a> / ${e.id}</nav>
  <p class="kicker">Experiment ${e.id} · paper §${e.sec}</p>
  <h1>${e.title}</h1>
  <div class="claim">
    <blockquote><p style="margin:0">“${e.quote}”</p><cite>${e.where}</cite></blockquote>
    <div class="verdict"><span class="stamp ${e.verdict[0]}">${e.verdict[1]}</span><span class="key">${e.key}</span></div>
  </div>
  <p class="tldr">${e.tldr}</p>
  <div class="trial-links"><a href="#lab">Try ${e.id} ↓</a><a href="#figure">Figure and Python ↓</a><a href="${a('/paper/')}#${e.anchor}">Paper §${e.sec} →</a></div>
</div>
<div class="wrap" id="lab">
<noscript><p class="banner">The live labs on this page need JavaScript. The paper\u2019s figure, numbers and code below work without it.</p></noscript>
${e.body()}
<section id="figure" aria-labelledby="paperfig">
  <div class="two">
    <figure class="paper-fig"><a href="${a(`/assets/img/figures/${e.fig}.png`)}"><img src="${a(`/assets/img/figures/${e.fig}.png`)}" alt="${e.figcap.replace(/"/g, '&quot;')}" loading="lazy" width="1300" height="480"></a><figcaption>${e.figcap}</figcaption></figure>
    <div>
      <h2 id="paperfig" style="font-size:1.3rem;margin-bottom:.8rem">Reproduce it in Python</h2>
      <p>The numbers on this page come from <a href="${REPO}/blob/main/experiments/${e.script}.py"><code>experiments/${e.script}.py</code></a>. It fixes its seeds, so a rerun gives the same numbers on the same NumPy version.</p>
      <div class="copy-wrap"><pre id="cmd-${e.id}"><code>git clone https://github.com/theomgdev/UTI.git
cd UTI && pip install -r requirements.txt
cd experiments && python ${e.script}.py</code></pre><button class="copy" type="button" data-copy="#cmd-${e.id}">Copy</button></div>
      <p class="btn-row"><a class="btn ghost small" href="${a('/paper/')}#${e.anchor}">Read §${e.sec} in the paper</a><a class="btn ghost small" href="${REPO}/blob/main/results/${e.script}.json">Raw results (JSON)</a></p>
    </div>
  </div>
  <nav class="pager" aria-label="More experiments">
    ${prev ? `<a href="${expUrl(prev)}" rel="prev"><span>← previous</span>${prev.id} · ${prev.short}</a>` : `<a href="${a('/experiments/')}"><span>←</span>All experiments</a>`}
    ${next ? `<a href="${expUrl(next)}" rel="next" style="text-align:right"><span>next →</span>${next.id} · ${next.short}</a>` : `<a href="${a('/paper/')}#5-the-theory-revised" style="text-align:right"><span>next →</span>The revised theory</a>`}
  </nav>
</section>
</div>`;
}
