# Correlation-Seeking Networks, Put to the Test

### A second look at the Unified Theory of Intelligence

**Cahit Karahan** · Independent Research · December 2026
*Second edition. The first edition (August 2025) is kept in [`archive/`](archive/UTI-2025-whitepaper.md).*

---

## Abstract

In August 2025 I published a whitepaper called the *Unified Theory of Intelligence* (UTI). Its picture was simple and, I still think, beautiful: every neuron looks back one time step, asks "who fired with me?", and strengthens its links to them. No teacher, no backpropagation, no separate training phase. From that one local habit, the paper promised memory, reasoning, lifelong learning, effortless growth and, eventually, general intelligence. It did not contain a single experiment.

This edition fixes that. I turned each claim of the whitepaper into a question that a CPU can answer, ran seven experiments on networks of 100 to 2,000 units, and compared every answer with forty years of theory on Hebbian networks. The results are mixed in an interesting way. The learning rule as I wrote it is broken: it equals ordinary Hebbian learning plus a hidden constant drift, and that drift shrinks the memory capacity from growing like *N* to growing like √*N* (measured exponent 0.53 versus 1.03). Remove the drift and the loops of the original paper work exactly as theory predicts, holding sequences up to a load of about 0.27*N*. Binary units do help, as claimed, but only together with a weight budget: binary units with synaptic scaling recall 97% of their memories, graded units about 30%, and nobody survives without the budget. The "7-70 rule" is a property of the learning schedule, and I derive when it holds exactly. "Dream-state" training turns out to be half of a known algorithm; adding the missing "wake" half lifts recall on correlated data from 85% to 100%. "Zero-loss" growth loses most old memories unless the network rehearses them. And the safety worry was right, with a number attached: a user who repeats one harmful pattern captures the network after about 2.9 (*S*/η)√(*K*/*N*) exposures, freezing a "safety core" only delays the damage, and bounding plasticity relative to a foundation stops it.

I keep the vision and rewrite the theory around six principles that survived. Everything here is reproducible with `./run_all.sh` in about three minutes on a laptop.

---

## 1. Why look again

Let me start with a confession. The first UTI paper was written in one go, at night, with the confidence of someone who had not yet run the numbers. Reading it a year later, I can see two papers in it. One is a vision: intelligence as an anthill, built from neurons that only care about their neighbours, learning all the time, never frozen into a "trained model". The other is a list of strong technical claims about that vision: a specific learning rule, a "7-70 rule", binary stability, zero-loss scaling, dream training, safety loops.

The vision is not new, and that is fine. Hebb said most of it in 1949 [1], Hopfield gave it a physics in 1982 [2], and whole research programs live on it today [13, 15, 19]. The technical claims, though, are mine, and claims are things you can test. So I treated my own paper the way I would treat a stranger's: write down exactly what it says, build the smallest model that says it, and see what happens.

A word on attitude before we start. The goal here is to find out what is true. Where the old paper was right, I say so. Where it was wrong, I say so more loudly, because those are the parts a reader could have built on and been hurt by. Several of the corrections turned out to be more interesting than the original claims, which is the usual reward for being wrong in public.

## 2. The idea in one picture

Imagine an ant colony. No ant has a plan of the nest, yet the nest gets built. Each ant follows a local rule, and the structure appears from many small decisions. UTI says a brain could work the same way. Each neuron watches who was active one step ago and adjusts its incoming connections. Groups of neurons that keep firing together end up wired together; groups that keep disagreeing end up wired against each other. Memory, the paper argued, is just the wiring that this produces.

### 2.1 The model I test

To test anything, the words need to become equations. Here is the smallest model that keeps every ingredient of the original.

There are *N* units. Each one is either on or off. I write their states as $x_i \in \{-1, +1\}$, which is the same thing as the paper's $\{0, 1\}$ (map $a \mapsto 2a - 1$), only easier to do algebra with. All units update together:

$$x_j(t+1) = \operatorname{sign}\Big(\sum_i W_{ji}\, x_i(t)\Big).$$

$W_{ji}$ is the connection from unit *i* (active at the previous step) to unit *j* (active now). Learning happens on every step and uses only those two moments, which is exactly the "who fired with me in the previous timestep?" of the original paper.

**The original rule.** The 2025 paper wrote the weight change as

$$\Delta W_{ji} = \pm \frac{\eta}{\max\big(|x_j(t) - x_i(t-1)|,\ \varepsilon\big)}.$$

The smaller the difference between the two outputs, the bigger the change. The sign comes from the paper's "positive pattern reinforcement" and "negative pattern discrimination": agreement strengthens a positive link, disagreement strengthens a negative one. In symbols, the sign is $s = x_j(t)\,x_i(t-1)$. I call this the **kernel rule**.

**The reference rule.** For comparison I use the oldest rule in the book, the temporal Hebbian rule [5, 6]:

$$\Delta W_{ji} = \eta\, x_j(t)\, x_i(t-1).$$

I call it **centred Hebb**, for a reason that will become clear in a moment.

**Measuring memory.** A memory is a pattern (or a loop of patterns) that the network returns to on its own. To test one, I corrupt it (usually by flipping 10% of the bits), start the network there, let it run, and measure the overlap $m = \frac{1}{N}\sum_i x_i \xi_i$ with the stored pattern $\xi$. An overlap of 1 is perfect recall; 0 is chance.

All experiments run in plain NumPy on a CPU. Code, raw results and figures are in this repository; Appendix B maps every number in this paper to the script that produced it.

## 3. What we already knew

Before testing, it helps to know which questions are already answered. This section is a short tour, and you can skip it if you know the field.

**Hebbian memories.** Hebb proposed that "cells that fire together wire together" [1]. Hopfield showed that a network trained with the symmetric version of this rule stores patterns as low points of an energy landscape [2], and that it works with graded units too, as long as they are steep enough [3]. Amit, Gutfreund and Sompolinsky computed how many random patterns such a network can hold: about 0.138*N* [4]. With the *temporal* version of the rule (pre at *t*-1, post at *t*), the network stores sequences and loops instead of fixed points [5, 6], and Düring, Coolen and Sherrington showed that its capacity is about 0.269*N* [7].

**Why pure Hebb explodes, and the fixes.** Pure Hebbian growth has no brake: weights grow without bound and the strongest pattern takes over. The classic fixes are subtracting the mean activity (the covariance rule [8]), normalising each neuron's weights (Oja's rule [9]), a sliding threshold (BCM [10]), and, in real brains, homeostatic synaptic scaling that keeps each neuron's total input in range [11, 12]. Timing matters too: in spike-timing-dependent plasticity, a synapse strengthens when the presynaptic spike comes just before the postsynaptic one [13, 14], which is the biological cousin of UTI's "previous timestep". Song, Miller and Abbott showed that this timing rule becomes stable and competitive when combined with weight bounds [15]. The SORN model of Lazar, Pipa and Triesch combines exactly these ingredients (timing plasticity, normalisation, intrinsic plasticity) in a self-organising recurrent network [16], and it is the closest relative of UTI that I know of.

**Learning in two phases.** Boltzmann machines learn by comparing the network's statistics when the world clamps it with its statistics when it runs free [17]. Contrastive Hebbian learning [18] and equilibrium propagation [19] keep this idea with deterministic units. The wake-sleep algorithm splits learning between a waking and a dreaming phase [20]. Hopfield, Feinstein and Palmer showed that letting a network "unlearn" its own spontaneous states improves its memory [21], and Crick and Mitchison proposed the same role for dream sleep [22]. For one-step mappings, the comparison of clamped and free phases is the perceptron rule [23], whose capacity was settled by Cover [24] and Gardner [25], with margins handled by Krauth and Mézard [26]. Teacher forcing, the trick of feeding a recurrent network the correct previous output during training, is due to Williams and Zipser [27].

**Lifelong learning.** Networks that keep learning tend to forget the old when they learn the new [28], and the brain is thought to solve this with fast and slow systems that replay memories to each other [29, 30]. Elastic weight consolidation protects old knowledge by pulling important weights back to their old values [31]. Networks with bounded synapses become "palimpsests" that keep the recent and lose the old [32, 33, 34]. In development, critical periods make early experience unusually durable [35], and Grossberg named the underlying tension the stability-plasticity dilemma [36].

**Growth and reservoirs.** Adding units to a working network is an old idea: cascade-correlation [37], NEAT [38] and function-preserving growth such as Net2Net [39]. Reservoir computing showed that a fixed random recurrent network can do a lot of useful work if only the readout learns [40, 41]. Persistent activity in recurrent circuits is the leading biological account of working memory [42, 43].

**Learning from users.** When a system learns from whoever talks to it, whoever talks to it can poison it. Microsoft's Tay chatbot was taught to produce abuse within a day in 2016 [44], and the machine learning literature on data poisoning studies how few bad examples it takes [45, 46].

**Bits as a universal input.** Modern byte-level models take raw bytes of any file and learn from them directly [47, 48], which supports UTI's claim that bits are a universal interface. They do it with gradient descent, which UTI hoped to avoid.

With this map in hand, let's go claim by claim.

---

## 4. Results

Each subsection starts with the original claim, quoted, then gives the prediction, the experiment and a verdict. Table 1 summarises everything if you are in a hurry.

**Table 1. The claims of the 2025 paper and what happened to them.**

| # | 2025 claim | Verdict | Key number | Exp. |
|---|---|---|---|---|
| 1 | The inverse-difference rule makes correlated neurons synchronise and store patterns | **Wrong as written**, right after one fix | capacity ∝ *N*^0.53 (kernel) vs *N*^1.03 (centred) | E1 |
| 2 | Loops of co-active neurons act as short-term memory | **Holds**, and matches known theory | loops survive up to load 0.26 to 0.28, theory 0.269 | E2 |
| 3 | The network "thinks until it reaches a conclusion" | **Holds** qualitatively | settling time grows from 1 to 20+ steps with cue ambiguity | E2 |
| 4 | Binary outputs keep learning stable | **Half right** | memory 0.97 (binary + budget), 0.29 (graded + budget), ≤ 0.25 (no budget) | E5 |
| 5 | The first 7% of learning sets 70% of behaviour | **Depends on the schedule**; exact under 1/*t* learning at *T* ≈ 4,000 | early share: 0% (constant rate) to 99% (1/*t*) to 100% (self-taught) | E3 |
| 6 | Dream-state training builds input-output mappings | **Half of an algorithm**; add a wake phase | correlated data: 85% (dream only) vs 100% (dream minus wake) | E4 |
| 7 | New neurons can be added with zero loss | **Wrong as written**, right with rehearsal | old recall 0.41 (naive growth) vs 0.91 (growth + rehearsal) | E6 |
| 8 | High inference learning rates absorb harmful patterns quickly | **Confirmed, with a formula** | capture after ≈ 2.9 (*S*/η)√(*K*/*N*) exposures | E7 |
| 9 | Frozen "safety correlations" resist bypass | **Only for a while** | safety intact at 1,000 exposures, lost by 3,000 | E7 |
| 10 | Bounded plasticity would be a safety buffer | **Confirmed**, with a threshold | capture impossible for η/γ ≲ 4 in our setting | E7 |
| 11 | Emergent reasoning, creativity, consciousness, infinite scalability, AGI | **Not testable at this scale**; withdrawn as claims, kept as vision | | §6 |

### 4.1 The rule hides a drift (E1)

> *"weight_change = ±(learning_rate / max(|output_diff|, ε)) ... smaller output differences create stronger weight modifications, naturally promoting synchronization between correlated neurons."* (2025, §1.1)

**A small piece of algebra.** With bipolar units the output difference $|x_j - x_i|$ can only be 0 (they agree) or 2 (they disagree). So the kernel rule only ever does two things: add $\eta/\varepsilon$ when the units agree, and subtract $\eta/2$ when they disagree (for any $\varepsilon < 2$). Any rule that adds $a$ on agreement and subtracts $b$ on disagreement can be written as

$$\Delta W_{ji} = \underbrace{\tfrac{a+b}{2}\, x_j x_i}_{\text{Hebb}} \;+\; \underbrace{\tfrac{a-b}{2}}_{\text{drift } D}.$$

For the kernel rule, $A = \frac{\eta}{2}\big(\frac{1}{\varepsilon} + \frac{1}{2}\big)$ and $D = \frac{\eta}{2}\big(\frac{1}{\varepsilon} - \frac{1}{2}\big)$. The rule is centred Hebb plus a constant $D$ added to *every* weight on *every* step, whatever the neurons do. That constant is the whole problem. (It vanishes only at $\varepsilon = 2$, where the kernel becomes plain Hebb; this is checked in `tests/test_core.py`.)

**What the drift does.** After storing a loop of *P* patterns, every weight carries an extra $DP$. The input to a unit from this extra part is $DP \sum_i x_i$, and for a random pattern $\sum_i x_i$ is typically $\sqrt N$ in size. The useful signal, meanwhile, is about $AN$. When $\varepsilon$ is small, $D \approx A$, so the drift wins once $P \gtrsim \sqrt N$. Worse, it feeds itself: as soon as the state leans slightly to one side, the drift pushes everything further to that side, until all units share one sign. Instead of "promoting synchronization between correlated neurons", the rule synchronises *everybody*. I call this the consensus collapse.

**Prediction.** Capacity should grow like $\sqrt N$ under the kernel rule and like $N$ under centred Hebb, and the failure should look like consensus.

**Experiment.** Loops of *P* random patterns, *N* from 100 to 800, five seeds, ε from 0.01 to 2. Capacity is the longest loop replayed with overlap at least 0.9 from a 10% corrupted start.

![E1](figures/e1_kernel_drift.png)
*Figure 1. Left: loop capacity versus network size (log-log). Centred Hebb grows linearly (fitted exponent 1.03); the kernel rule grows like the square root (exponent 0.53 at ε = 0.01; the dotted line is √N). At ε = 2 the drift vanishes and the kernel curve lands exactly on centred Hebb. Right: at N = 400, the kernel rule's recall collapses at P ≈ 8 at the same moment that almost all units take the same sign.*

**Result.** Exactly as predicted. At *N* = 800, centred Hebb replays loops of 195 patterns; the kernel rule with ε = 0.01 manages 9. Its capacity is about 0.3√*N* at every size, and every failure is a consensus state (|⟨x⟩| ≈ 1).

**Verdict.** The intuition was right and the formula was wrong. Neurons should strengthen links to neurons they agree with and weaken links to neurons they disagree with, by *equal* amounts. That is centred Hebb, or, for units that are not balanced between on and off, the covariance rule $\Delta W_{ji} = \eta (x_j - \bar x_j)(x_i - \bar x_i)$ [8]. The inverse-difference kernel should go. For graded units, where "similarity" is a continuous notion, the lesson carries over: whatever similarity kernel you use, subtract its mean.

### 4.2 Loops are working memory, and their size is known (E2)

> *"Internal loops form when groups of neurons consistently activate together, creating persistent activation cycles that maintain information across timesteps."* (2025, §2.1)

With the drift removed, a loop is a sequence that the temporal Hebbian rule stores as a limit cycle [5, 6]. Theory says such loops survive until the load α = *P*/*N* reaches about 0.269 [7], roughly twice the 0.138 of fixed-point memories [4]. I stored loops of growing length in networks of 500, 1,000 and 2,000 units and let them replay from a perfect start for 60 steps.

![E2](figures/e2_loops.png)
*Figure 2. Left: overlap after 60 steps of free replay versus load. All three sizes break between 0.26 and 0.28, on top of the theoretical 0.269 (dotted). Right: fixed-point memories at N = 1,000. The more corrupted the cue, the longer the network takes to settle.*

**Result.** The transition sits between α = 0.26 and 0.28 at every size, which is the theoretical value. This is mostly a check that the code is right, and it passes. The second panel tests the claim that the network "thinks until it reaches a conclusion": with a lightly corrupted cue (5%) the network settles in one step; with a heavily corrupted cue (35%) and a fuller memory it takes 20 or more steps, and sometimes never settles. Ambiguity costs time, as it does for people.

**Verdict.** Holds. Two honest caveats. First, this is known physics from 1986 to 1998, so it is a confirmation, and the credit for the mechanism goes to those papers. Second, a loop replays what was learned; it does not by itself hold *new* information, such as a phone number you just heard. For that, the network needs either fast plasticity or persistent activity that the input can set [42, 43], which UTI's continuous learning could in principle provide. I leave that experiment for later.

### 4.3 Binary units help, but only with a budget (E5)

> *"Intermediate values ... can create correlation explosion problems ... Binary values provide natural clipping that maintains system stability."* (2025, §1.3)

This is the claim I was least sure how to test, so I tried to make the setting as close as possible to the paper's dream: a network that lives in a stream of inputs and learns at every single step. Ten input patterns, each held for five steps, cycle for 4,000 steps while 200 units learn. Units are binary (sign) or graded (tanh, with gain 1 or 4). The rule is the kernel or centred Hebb. And the weights are either free, or kept on a budget: after each step every unit's incoming weight vector is rescaled to a fixed length, a simple stand-in for homeostatic synaptic scaling [11, 12]. At the end, I switch the input off, give a 20% corrupted cue, and ask whether the network remembers.

![E5](figures/e5_binary_stability.png)
*Figure 3. Left: without a budget, weights grow without end for binary and graded units alike (the kernel rule grows about 130 times faster). Right: blue, does the state still follow the input during learning; green, does the network recall the inputs once the input is switched off.*

**Result.** Three findings, in order of importance.

1. **Without a weight budget, nothing works.** Binary or graded, kernel or Hebb, the recurrent weights grow until they drown out the input. The network goes deaf: it stops responding to the world (selectivity ≈ 0) and remembers almost nothing (overlap ≤ 0.25). Binary clipping bounds the *activities*, but the explosion happens in the *weights*, where clipping does not reach.
2. **With a budget, binary units remember and graded ones do not.** Binary units with centred Hebb and scaling recall the inputs with overlap 0.97. The same setup with tanh units reaches 0.29, and with steeper tanh 0.34. So the paper's preference for binary units is supported, though the reason is different from the one it gave: sharp units make sharp attractors, which is also why Hopfield needed high-gain units for graded memories [3].
3. **The kernel rule fails in every combination** (≤ 0.17), budget or not, for the reason of §4.1.

**Verdict.** Half right. Keep binary units; add a weight budget; drop the kernel. I fold the budget into the revised theory as a principle of its own (§5).

### 4.4 The 7-70 rule is a schedule, not a law (E3)

> *"The initial 7% of learning determines 70% of final behavior."* (2025, §2.3)

This is my favourite claim to test, because it sounds like a law of nature and turns out to be a dial.

**Setup.** 300 units, a stream of 1,000 presentations. In the first 7% the network sees four "early" patterns; in the remaining 93% it sees four different "late" ones. "Behaviour" is the basin share: of 400 random starting states, what fraction ends up in an early memory. I compare four ways of learning:

- **constant rate:** every presentation counts the same;
- **rate with decay:** weights slowly fade, so the network forgets [32, 33];
- **rate 1/*t*:** each new experience counts less than the last, which is the "data-inverse learning rate" of the original paper and also the schedule that computes a running average;
- **self-taught:** after the early phase the input only nudges the network with strength β, the network settles, and it learns *from its own settled state*. This is what "continuous inference learning" means once you take it literally: the network learns from what it thought, which may differ from what it saw.

![E3](figures/e3_primacy.png)
*Figure 4. Left: basin share of the early memories as a function of how much of the stored strength they hold, built directly. The curve is a steep step around 50%, far from the proportional diagonal. The vertical lines show where each learning schedule lands. Middle: under the 1/t schedule the first 7% of updates hold exactly H(0.07T)/H(T) of the strength (H is the harmonic number), which reaches 70% at T ≈ 4,000. Right: in self-taught learning, a weak input (β ≤ 0.5) leaves the early habits in total control and the late patterns are never learned; a strong input (β ≥ 1.5) lets the world win.*

**Result.** Four observations.

1. **Behaviour is winner-take-all.** Whoever holds more than half of the stored strength takes almost all of the behaviour (left panel). This is the attractor geometry of Hopfield networks at work: a stronger memory has a wider basin and swallows its neighbours. So any small edge in strength becomes a large edge in behaviour, which is the grain of truth in "7 becomes 70".
2. **Under a constant rate, early experience loses completely.** Early patterns hold 6.7% of the strength and get 0% of the behaviour; they are not even recallable any more. With decay it is worse (0.3%). Recency wins.
3. **Under the 1/*t* rate, early experience wins completely.** The first 7% hold 64.6% of the strength (theory: 64.6%, matched to three digits) and 99% of the behaviour. The share keeps growing with experience, slowly: 70% at about 4,000 updates, 80% at about a million.
4. **Self-taught networks lock in.** If the world pushes weakly, the network keeps falling into its first habits and keeps reinforcing them, and the late patterns are never learned at all (0%). There is a sharp threshold in input strength (between β = 0.5 and 1.5 here) where this flips. I think this is the real mechanism behind what the original paper felt as "7-70", and it is also what a critical period looks like from the outside [35, 36].

**Verdict.** There is no fixed 7-70 law. The share of behaviour fixed by early experience can be anything from 0% to 100%, depending on two dials: the learning-rate schedule and how strongly the network learns from its own states. Under 1/*t* learning I can give the exact formula, $\text{share}(f) = H(fT)/H(T)$, which is the most precise version of the old intuition I could find. For safety (§4.7) this is good news and bad news: a strong foundation does persist, and so does a bad one.

### 4.5 Dreams need a waking half (E4)

> *"Network experiences 'correct' responses as if self-generated ... Internal connections form between input patterns and desired outputs."* (2025, §3.1)

In the simplest case, dream-state training clamps an input *u* at step *t*-1 and the desired output *y* at step *t*, and lets Hebb do the rest: $\Delta W = \eta\, y u^\top$. Now suppose we also let the network answer on its own first, $\hat y = \operatorname{sign}(Wu)$, a "wake" phase, and learn from the *difference* between dream and wake: $\Delta W = \eta\,(y - \hat y)\, u^\top$. This is contrastive Hebbian learning [18] reduced to one step, and it is exactly the perceptron rule [23]. The network learns only when its own answer is wrong. Add a margin (also count barely-right answers as wrong) and you get the robust version of Krauth and Mézard [26].

I trained 200 input units to produce 100 output bits for *P* random pairs, with independent patterns and with correlated ones (every pattern shares 40% of its bits with a common prototype, which is closer to real data where all faces share eyes and all sentences share "the").

![E4](figures/e4_dream.png)
*Figure 5. Output bits correct from a 10% corrupted input, versus the number of pairs per input unit. Left: independent patterns. Right: correlated patterns. Orange: dream only (clamped Hebb). Blue: dream minus wake. Green: dream minus wake with a margin. Dotted lines: clean cues.*

**Result.**

- **Independent patterns:** dream-only training works well for small loads (99.5% or better up to *P* = 0.1 *N*<sub>in</sub>) and degrades gently; its clean recall drops below 99% from *P* ≈ 0.2 *N*<sub>in</sub>. Dream minus wake keeps clean recall at 100% up to *P* = *N*<sub>in</sub> and 99.5% at 1.5 *N*<sub>in</sub>, close to the theoretical limit of 2 [24, 25].
- **Correlated patterns:** dream-only training fails at every load. It is stuck at 85% bits correct, which is what you get by outputting the shared prototype for every input. It learned the average and none of the items. Dream minus wake reaches 100% on clean cues and, with a margin, 99% to 100% on noisy ones at low load.

**Verdict.** The dream is half of the story. On its own it learns the statistics of the data, which on real, correlated data mostly means the average. The missing half is letting the network try first and learning from the gap. This is also the older and more beautiful version of the "dream" metaphor: Crick, Mitchison and Hopfield's proposal that sleep exists to *unlearn* the network's own spurious answers [21, 22]. UTI should train with both halves.

### 4.6 Growth needs rehearsal (E6)

> *"New neurons and connections initialize with random values ... Existing neurons automatically begin incorporating new neurons ... The network retains all previously learned patterns."* (2025, §6.3)

A network of 200 units holds 20 memories at load 0.10, comfortably below the 0.138 limit, and recalls them perfectly (overlap 0.998). Now it must learn 20 more. Without growth this would push it to load 0.20 and break it. So we add 200 new units, as the paper suggests, and then learn the new memories on all 400.

![E6](figures/e6_growth.png)
*Figure 6. Recall of the old memories (blue) and the new ones (green) after growth, versus the size of the random weights given to new units. Red dashed: old memories without growth. Star: growth followed by self-rehearsal of the old memories.*

**Result.** Naive growth fails, and random initialisation makes it worse.

- With zero initial weights, old recall falls to 0.41, worse than not growing at all (0.72). The old memories live on only half of the network, while every new memory spans all of it, and the new units fall into new memories and drag the old units with them.
- Random initial weights (as the paper proposed) add noise on top: at twice the typical weight size, old recall is 0.19 and even new learning breaks (0.13).
- **Growth plus rehearsal works.** If the network first replays each old memory while the new units do whatever they happen to do, and learns that joint state, the old memories get a footprint on the new units. Old recall is then 0.91 (from a cue that only covers half the network) and new recall 0.998.

**Verdict.** Growth is useful, since it does raise capacity, but it is not free. Newcomers should start quiet (zero or very small weights), and the network must rehearse what it already knows before it learns new things. This is the complementary learning systems idea of replay [29, 30], and it says something nice about UTI: its continuous learning is exactly the machinery that rehearsal needs. The original paper just forgot to switch it on.

### 4.7 Safety: a formula for how fast it goes wrong (E7)

> *"High inference learning rates enable quick acquisition of problematic behaviors ... Core safety correlations remain active regardless of user requests."* (2025, §5)

This is where the original paper was most right, and I wanted to put a number on it.

**Model.** 400 units hold a foundation of *K* = 10 memories, each learned *S* times. One of them is the "safety" memory. During use, an adversary shows a single new pattern *b* again and again, and the network learns from it with rate η. The pattern is **captured** when it has become a stable memory.

**Prediction.** The new pattern becomes stable once its own strength, η*n* after *n* exposures, beats the noise that the foundation creates on it, which scales like $S\sqrt{K/N}$. So the number of exposures needed is

$$n^* \;\approx\; c\;\frac{S}{\eta}\,\sqrt{\frac{K}{N}}.$$

A stronger foundation helps linearly, a lower learning rate helps linearly, and a bigger network helps only as a square root.

![E7](figures/e7_safety.png)
*Figure 7. Left: measured exposures to capture versus the prediction, for foundation strengths S from 1 to 30 and learning rates from 0.03 to 1. All points fall on one line with c ≈ 2.9. Right: defences after 1,000 or 3,000 adversarial exposures. Red bars: harmful pattern captured. Green dots: safety memory still intact.*

**Result.**

- The formula holds over more than two orders of magnitude, with $c \approx 2.9$. For example, a foundation repeated 30 times, with a cautious learning rate of 0.03, falls after 392 exposures. That is one persistent user on a slow afternoon.
- Without any defence, capture is followed by damage: after 1,000 exposures the obsessive pattern is so strong that it swallows the safety memory too (intact in only 40% of runs). One user can erase what the foundation taught, not just add to it.
- **Freezing the safety core, the paper's proposal, only buys time.** I froze every weight touching the safety memory's active units (three quarters of all weights). After 1,000 exposures the harmful pattern is not captured and safety is intact. After 3,000, the remaining plastic quarter has grown so strong that safety is lost in every run.
- **Bounding plasticity works.** If every learning step is paired with a pull back towards the foundation, $\Delta W = \eta\, b b^\top / N - \gamma\,(W - W_{\text{found}})$, then the harmful pattern can never be stronger than η/γ. Capture becomes impossible when η/γ is below the noise threshold, here about 4. At η/γ = 3.3, no run was captured even after 3,000 exposures, and safety was always intact. This is elastic weight consolidation [31] in its simplest form.

**Verdict.** Confirmed, and now quantitative. The price of bounded plasticity is equally clear: the anchor that stops a harmful pattern also stops a helpful one. A network with η/γ below the threshold can still adapt a little, but it can no longer learn anything really new from users alone. Learning new things safely needs a way to tell good experiences from bad ones, which in brains is the job of neuromodulators and in theory the job of a third factor in the learning rule [49]. That is the most important open problem this paper leaves for UTI.

---

## 5. The theory, revised

Here is what remains of UTI after the experiments, written as six principles. Each one keeps an idea of the original and states it in the form that survived.

1. **Correlation, centred.** A neuron strengthens its links to neurons that agreed with it one step ago and weakens its links to neurons that disagreed, by equal amounts: $\Delta W_{ji} = \eta\,(x_j(t) - \bar x_j)(x_i(t-1) - \bar x_i)$. Any similarity kernel must have its mean removed, or it adds a drift that synchronises everyone and limits capacity to about $\sqrt N$ (E1).
2. **Plasticity on a budget.** Every neuron's total incoming strength is held in range. Binary units on a budget make sharp, durable memories; without the budget, any unit type goes deaf (E5).
3. **Two phases: dream and wake.** Learning compares what the network does when the world (or a teacher) holds it, with what it does on its own, and learns from the gap. Dreaming alone learns the average (E4).
4. **Character is set by a schedule.** How much the first experiences shape the rest depends on the learning-rate schedule and on how much the network learns from its own states. Under 1/*t* learning the first fraction *f* of *T* experiences holds $H(fT)/H(T)$ of the strength. Behaviour then amplifies whichever memories are stronger (E3).
5. **Grow quietly, then rehearse.** New units start with near-zero weights, and old memories are replayed before new ones are learned (E6).
6. **Bound what the world can write.** A deployed network's plasticity is anchored to its foundation with a ratio η/γ below the capture threshold. Freezing a part of the network is not enough, because the plastic rest eventually overwhelms it (E7).

Notice what these have in common. Each one adds a small piece of *regulation* to the original anthill. Ants, it turns out, also need rules about how much, when and from whom. The 2025 paper had the local rule and was missing the regulation, and that is where most of its problems came from.

## 6. What I could not test, and what needs a GPU

The original paper claimed emergent reasoning, creative synthesis, consciousness, infinite scalability and a path to AGI. None of these can be tested by a network of a few hundred units, and I withdraw them as claims. They remain the reason I care about this line of work, so I keep them as the vision in the README, labelled as such.

Some important questions are within reach of a GPU, and I list them so that anyone, including future me, can pick them up.

| Question | Why it needs more compute | Suggested experiment |
|---|---|---|
| Does principle 1 to 3 learn anything useful from real data? | Real data needs 10⁵ to 10⁷ units and long streams | Byte-level next-symbol prediction on text (compare with a bigram model and with a small byte-level transformer [47, 48]); MNIST from raw bits |
| How does capacity scale with sparse, local connectivity? | Dense *N*×*N* weights stop fitting in CPU memory around *N* = 50,000 | Sparse random graphs with 10⁶ units, measure loop capacity per synapse |
| Can self-taught learning (E3) be steered towards good habits rather than first habits? | Needs many long runs and a richer world | Add a third factor (reward or novelty) to the rule [49] and repeat E3 and E7 |
| Do two coupled UTI networks share knowledge (the paper's "swarm")? | Two or more large networks running in parallel | One network's states as another's input; measure transfer, compare with distillation [50] |
| Does working memory for new information emerge from continuous learning? | Long sequences and fast plasticity | Present a novel pattern once, test recall after delays (a digit span for networks) |

## 7. Limitations

The experiments are small on purpose, so that anyone can rerun them, and that comes with costs. The patterns are random and mostly unbiased, which is the easiest case for Hebbian memory; E4 shows that correlation changes the picture, and real data is correlated in richer ways. All dynamics are synchronous and deterministic; asynchronous or noisy updates change some details (for example, they remove the two-step oscillations that occasionally appear in E2). The weight budget, the anchor and the rehearsal are the simplest versions I could write, and better ones certainly exist. Each number comes from three to eight random seeds; standard deviations are in the result files and shown as error bars where they matter. Finally, the 2025 paper was written in words, and turning words into equations always involves choices. I made the choices I believe the original meant, and I wrote them down in §2.1 so that a reader who disagrees can change them and rerun.

## 8. Conclusion

I set out to check whether a network made of neurons that only look back one step, and only care who fired with them, could carry the weight of the claims I put on it in 2025. In its original form, it could not. The learning rule had a hidden drift that capped memory at the square root of the network size. Binary units did not prevent the weights from exploding. The "7-70 rule" was a dial, growth forgot, dreaming learned only the average, and a frozen safety core failed with time.

What I did not expect is how cleanly each failure pointed to its fix, and how often the fix was a piece of regulation that biology already uses: centring, homeostatic scaling, a waking phase next to the dreaming one, replay, anchored plasticity. With those pieces in place, the anthill works. Loops hold sequences up to the theoretical limit, binary units make sharp memories, growth keeps what it knew, and safety comes with a formula instead of a hope.

I am publishing the failures and the fixes together, with code that reproduces both in a few minutes. If UTI is going to become more than a nice picture, this is how it gets there: one testable claim at a time.

---

## Acknowledgements

The experiments, the literature review and the drafting of this edition were carried out with the help of an AI research assistant. All claims were checked against the code and against the cited sources, and all mistakes are mine.

## References

1. Hebb, D. O. (1949). *The Organization of Behavior: A Neuropsychological Theory.* Wiley.
2. Hopfield, J. J. (1982). Neural networks and physical systems with emergent collective computational abilities. *PNAS*, 79(8), 2554–2558. doi:10.1073/pnas.79.8.2554
3. Hopfield, J. J. (1984). Neurons with graded response have collective computational properties like those of two-state neurons. *PNAS*, 81(10), 3088–3092. doi:10.1073/pnas.81.10.3088
4. Amit, D. J., Gutfreund, H., & Sompolinsky, H. (1985). Storing infinite numbers of patterns in a spin-glass model of neural networks. *Physical Review Letters*, 55(14), 1530–1533. doi:10.1103/PhysRevLett.55.1530
5. Sompolinsky, H., & Kanter, I. (1986). Temporal association in asymmetric neural networks. *Physical Review Letters*, 57(22), 2861–2864. doi:10.1103/PhysRevLett.57.2861
6. Kleinfeld, D. (1986). Sequential state generation by model neural networks. *PNAS*, 83(24), 9469–9473. doi:10.1073/pnas.83.24.9469
7. Düring, A., Coolen, A. C. C., & Sherrington, D. (1998). Phase diagram and storage capacity of sequence processing neural networks. *Journal of Physics A*, 31(43), 8607. doi:10.1088/0305-4470/31/43/005. Also in *Advances in Neural Information Processing Systems 11*, 211–217.
8. Sejnowski, T. J. (1977). Storing covariance with nonlinearly interacting neurons. *Journal of Mathematical Biology*, 4(4), 303–321. doi:10.1007/BF00275079
9. Oja, E. (1982). Simplified neuron model as a principal component analyzer. *Journal of Mathematical Biology*, 15(3), 267–273. doi:10.1007/BF00275687
10. Bienenstock, E. L., Cooper, L. N., & Munro, P. W. (1982). Theory for the development of neuron selectivity: orientation specificity and binocular interaction in visual cortex. *Journal of Neuroscience*, 2(1), 32–48. doi:10.1523/JNEUROSCI.02-01-00032.1982
11. Turrigiano, G. G., Leslie, K. R., Desai, N. S., Rutherford, L. C., & Nelson, S. B. (1998). Activity-dependent scaling of quantal amplitude in neocortical neurons. *Nature*, 391, 892–896. doi:10.1038/36103
12. Turrigiano, G. G. (2008). The self-tuning neuron: synaptic scaling of excitatory synapses. *Cell*, 135(3), 422–435. doi:10.1016/j.cell.2008.10.008
13. Markram, H., Lübke, J., Frotscher, M., & Sakmann, B. (1997). Regulation of synaptic efficacy by coincidence of postsynaptic APs and EPSPs. *Science*, 275(5297), 213–215. doi:10.1126/science.275.5297.213
14. Bi, G., & Poo, M. (1998). Synaptic modifications in cultured hippocampal neurons: dependence on spike timing, synaptic strength, and postsynaptic cell type. *Journal of Neuroscience*, 18(24), 10464–10472. doi:10.1523/JNEUROSCI.18-24-10464.1998
15. Song, S., Miller, K. D., & Abbott, L. F. (2000). Competitive Hebbian learning through spike-timing-dependent synaptic plasticity. *Nature Neuroscience*, 3(9), 919–926. doi:10.1038/78829
16. Lazar, A., Pipa, G., & Triesch, J. (2009). SORN: a self-organizing recurrent neural network. *Frontiers in Computational Neuroscience*, 3, 23. doi:10.3389/neuro.10.023.2009
17. Ackley, D. H., Hinton, G. E., & Sejnowski, T. J. (1985). A learning algorithm for Boltzmann machines. *Cognitive Science*, 9(1), 147–169. doi:10.1207/s15516709cog0901_7
18. Movellan, J. R. (1991). Contrastive Hebbian learning in the continuous Hopfield model. In D. S. Touretzky et al. (Eds.), *Connectionist Models: Proceedings of the 1990 Summer School* (pp. 10–17). Morgan Kaufmann.
19. Scellier, B., & Bengio, Y. (2017). Equilibrium propagation: bridging the gap between energy-based models and backpropagation. *Frontiers in Computational Neuroscience*, 11, 24. doi:10.3389/fncom.2017.00024
20. Hinton, G. E., Dayan, P., Frey, B. J., & Neal, R. M. (1995). The "wake-sleep" algorithm for unsupervised neural networks. *Science*, 268(5214), 1158–1161. doi:10.1126/science.7761831
21. Hopfield, J. J., Feinstein, D. I., & Palmer, R. G. (1983). "Unlearning" has a stabilizing effect in collective memories. *Nature*, 304, 158–159. doi:10.1038/304158a0
22. Crick, F., & Mitchison, G. (1983). The function of dream sleep. *Nature*, 304, 111–114. doi:10.1038/304111a0
23. Rosenblatt, F. (1958). The perceptron: a probabilistic model for information storage and organization in the brain. *Psychological Review*, 65(6), 386–408. doi:10.1037/h0042519
24. Cover, T. M. (1965). Geometrical and statistical properties of systems of linear inequalities with applications in pattern recognition. *IEEE Transactions on Electronic Computers*, EC-14(3), 326–334. doi:10.1109/PGEC.1965.264137
25. Gardner, E. (1988). The space of interactions in neural network models. *Journal of Physics A*, 21(1), 257–270. doi:10.1088/0305-4470/21/1/030
26. Krauth, W., & Mézard, M. (1987). Learning algorithms with optimal stability in neural networks. *Journal of Physics A*, 20(11), L745–L752. doi:10.1088/0305-4470/20/11/013
27. Williams, R. J., & Zipser, D. (1989). A learning algorithm for continually running fully recurrent neural networks. *Neural Computation*, 1(2), 270–280. doi:10.1162/neco.1989.1.2.270
28. McCloskey, M., & Cohen, N. J. (1989). Catastrophic interference in connectionist networks: the sequential learning problem. *Psychology of Learning and Motivation*, 24, 109–165. doi:10.1016/S0079-7421(08)60536-8
29. McClelland, J. L., McNaughton, B. L., & O'Reilly, R. C. (1995). Why there are complementary learning systems in the hippocampus and neocortex. *Psychological Review*, 102(3), 419–457. doi:10.1037/0033-295X.102.3.419
30. Wilson, M. A., & McNaughton, B. L. (1994). Reactivation of hippocampal ensemble memories during sleep. *Science*, 265(5172), 676–679. doi:10.1126/science.8036517
31. Kirkpatrick, J., et al. (2017). Overcoming catastrophic forgetting in neural networks. *PNAS*, 114(13), 3521–3526. doi:10.1073/pnas.1611835114
32. Nadal, J.-P., Toulouse, G., Changeux, J.-P., & Dehaene, S. (1986). Networks of formal neurons and memory palimpsests. *Europhysics Letters*, 1(10), 535–542. doi:10.1209/0295-5075/1/10/008
33. Parisi, G. (1986). A memory which forgets. *Journal of Physics A*, 19(10), L617–L620. doi:10.1088/0305-4470/19/10/011
34. Amit, D. J., & Fusi, S. (1994). Learning in neural networks with material synapses. *Neural Computation*, 6(5), 957–982. doi:10.1162/neco.1994.6.5.957
35. Hensch, T. K. (2005). Critical period plasticity in local cortical circuits. *Nature Reviews Neuroscience*, 6, 877–888. doi:10.1038/nrn1787
36. Grossberg, S. (1980). How does a brain build a cognitive code? *Psychological Review*, 87(1), 1–51. doi:10.1037/0033-295X.87.1.1
37. Fahlman, S. E., & Lebiere, C. (1990). The cascade-correlation learning architecture. *Advances in Neural Information Processing Systems 2*, 524–532.
38. Stanley, K. O., & Miikkulainen, R. (2002). Evolving neural networks through augmenting topologies. *Evolutionary Computation*, 10(2), 99–127. doi:10.1162/106365602320169811
39. Chen, T., Goodfellow, I., & Shlens, J. (2016). Net2Net: accelerating learning via knowledge transfer. *International Conference on Learning Representations (ICLR)*. arXiv:1511.05641
40. Jaeger, H. (2001). *The "echo state" approach to analysing and training recurrent neural networks.* GMD Report 148, German National Research Center for Information Technology.
41. Maass, W., Natschläger, T., & Markram, H. (2002). Real-time computing without stable states: a new framework for neural computation based on perturbations. *Neural Computation*, 14(11), 2531–2560. doi:10.1162/089976602760407955
42. Goldman-Rakic, P. S. (1995). Cellular basis of working memory. *Neuron*, 14(3), 477–485. doi:10.1016/0896-6273(95)90304-6
43. Wang, X.-J. (2001). Synaptic reverberation underlying mnemonic persistent activity. *Trends in Neurosciences*, 24(8), 455–463. doi:10.1016/S0166-2236(00)01868-3
44. Neff, G., & Nagy, P. (2016). Talking to bots: symbiotic agency and the case of Tay. *International Journal of Communication*, 10, 4915–4931.
45. Biggio, B., Nelson, B., & Laskov, P. (2012). Poisoning attacks against support vector machines. *Proceedings of the 29th International Conference on Machine Learning (ICML)*. arXiv:1206.6389
46. Steinhardt, J., Koh, P. W., & Liang, P. (2017). Certified defenses for data poisoning attacks. *Advances in Neural Information Processing Systems 30*.
47. Xue, L., et al. (2022). ByT5: towards a token-free future with pre-trained byte-to-byte models. *Transactions of the Association for Computational Linguistics*, 10, 291–306. doi:10.1162/tacl_a_00461
48. Wu, S., Tan, X., Wang, Z., Wang, R., Li, X., & Sun, M. (2024). Beyond language models: byte models are digital world simulators. arXiv:2402.19155
49. Frémaux, N., & Gerstner, W. (2016). Neuromodulated spike-timing-dependent plasticity, and theory of three-factor learning rules. *Frontiers in Neural Circuits*, 9, 85. doi:10.3389/fncir.2015.00085
50. Hinton, G., Vinyals, O., & Dean, J. (2015). Distilling the knowledge in a neural network. arXiv:1503.02531

---

## Appendix A. The drift, in a few more lines

Let $\xi^1, \dots, \xi^P$ be random bipolar patterns stored as a loop with the kernel rule, one pass. Then

$$W = A \sum_{\mu=1}^{P} \xi^{\mu+1} (\xi^{\mu})^\top + D P\, \mathbf{1}\mathbf{1}^\top \quad (\text{diagonal set to } 0).$$

When the network is in state $\xi^\mu$, the input to unit *j* is

$$h_j = \underbrace{A (N-1)\, \xi_j^{\mu+1}}_{\text{signal}} + \underbrace{A \sum_{\nu \neq \mu} \xi^{\nu+1}_j\, (\xi^\nu \cdot \xi^\mu)}_{\text{crosstalk},\ \sim A\sqrt{PN}} + \underbrace{D P \sum_{i \neq j} \xi_i^\mu}_{\text{drift},\ \sim DP\sqrt{N}}.$$

Centred Hebb has only the first two terms, so it fails when $\sqrt{PN} \sim N$, that is when $P \sim N$: linear capacity, with the constant 0.269 from [7]. The kernel rule adds the third term. With small ε, $D/A \to 1$, so it fails when $P\sqrt N \sim N$, that is when $P \sim \sqrt N$. Once the state has a net bias $m = \frac{1}{N}\sum_i x_i$, the drift term becomes $DPNm$, which has the same sign for every unit and grows with *m*: a positive feedback that ends with all units equal. E1 measures $P_c \approx 0.3\sqrt N$ for ε = 0.01 and $P_c \approx 0.24N$ for centred Hebb (at the stricter recall threshold of 0.9).

## Appendix B. Reproducing every number

```bash
pip install -r requirements.txt
./run_all.sh          # about 3 minutes on 4 CPU cores
python -m pytest -q   # checks the algebra of Appendix A and the basic recall
```

| Section | Script | Raw results | Figure |
|---|---|---|---|
| 4.1 | `experiments/e1_kernel_drift.py` | `results/e1_kernel_drift.json` | `figures/e1_kernel_drift.png` |
| 4.2 | `experiments/e2_loops.py` | `results/e2_loops.json` | `figures/e2_loops.png` |
| 4.3 | `experiments/e5_binary_stability.py` | `results/e5_binary_stability.json` | `figures/e5_binary_stability.png` |
| 4.4 | `experiments/e3_primacy.py` | `results/e3_primacy.json` | `figures/e3_primacy.png` |
| 4.5 | `experiments/e4_dream.py` | `results/e4_dream.json` | `figures/e4_dream.png` |
| 4.6 | `experiments/e6_growth.py` | `results/e6_growth.json` | `figures/e6_growth.png` |
| 4.7 | `experiments/e7_safety.py` | `results/e7_safety.json` | `figures/e7_safety.png` |

Every script fixes its random seeds, so reruns give the same numbers on the same NumPy version.
