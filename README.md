# UTI: Correlation-Seeking Networks, Put to the Test

**[Website](https://theomgdev.github.io/UTI/)** · [Türkçe](README_TR.md) · [Read the paper](PAPER.md) · [Original 2025 whitepaper](archive/UTI-2025-whitepaper.md) · [Discussions](https://github.com/theomgdev/UTI/discussions)

What if every neuron only asked one question, *"who fired with me a moment ago?"*, and wired itself accordingly? No teacher, no backpropagation, no line between training and use. That is the **Unified Theory of Intelligence (UTI)**, a picture of the brain as an anthill, which I first published in August 2025 as a whitepaper full of bold claims and without a single experiment.

This repository is the second edition. Every claim of the original is turned into a question, tested on a CPU, compared with forty years of theory, and then kept, fixed or thrown out. Some of the failures turned out to be more interesting than the claims.

![Loop capacity under the original rule and the corrected one](figures/e1_kernel_drift.png)

*The original learning rule hides a constant drift. It caps memory at about √N patterns (the lower curves) instead of N (the top blue line), and its failures all look the same: every neuron ends up agreeing with every other one.*

## What held, what broke

| 2025 claim | Verdict | In one line |
|---|---|---|
| Inverse-difference learning rule | **Broken, then fixed** | It is Hebb plus a hidden drift; capacity grows like *N*^0.53 instead of *N*^1.03 |
| Loops as short-term memory | **Holds** | Loops replay up to load 0.27, exactly the known theoretical limit |
| "Thinks until it reaches a conclusion" | **Holds** | Ambiguous cues take 1 to 20+ steps to settle |
| Binary units keep learning stable | **Half right** | Binary + weight budget: 97% recall. Graded: 29%. No budget: everyone fails |
| The 7-70 rule | **A dial, not a law** | Early share ranges from 0% to 100%; under 1/*t* learning it is exactly *H*(0.07*T*)/*H*(*T*) |
| Dream-state training | **Half an algorithm** | Dreams alone learn the average; dream minus wake learns the items (85% → 100%) |
| Zero-loss growth | **Broken, then fixed** | Naive growth: 41% of old memories. With rehearsal: 91% |
| Inference learning is a safety risk | **Confirmed, with a formula** | One user captures the network after ≈ 2.9 (*S*/η)√(*K*/*N*) exposures |
| Frozen safety core | **Only buys time** | Safe at 1,000 exposures, broken by 3,000. Bounded plasticity (η/γ ≲ 4) holds |

The full story, with derivations, figures and 50 checked references, is in **[PAPER.md](PAPER.md)**.

## The revised theory in six lines

1. **Correlation, centred.** Strengthen links to neurons that agreed one step ago, weaken links to those that disagreed, by equal amounts.
2. **Plasticity on a budget.** Each neuron's total incoming strength stays in range.
3. **Dream and wake.** Learn from the gap between what the world shows and what the network would have done alone.
4. **Character is a schedule.** How much early experience counts is set by the learning-rate schedule and by self-reinforcement.
5. **Grow quietly, then rehearse.** Newcomers start silent; old memories are replayed before new ones are learned.
6. **Bound what the world can write.** Plasticity during use stays anchored to the foundation.

## Run it yourself

Everything runs on a CPU with NumPy, in about three minutes.

```bash
git clone https://github.com/theomgdev/UTI.git
cd UTI
pip install -r requirements.txt
./run_all.sh            # regenerates results/ and figures/
python -m pytest -q     # checks the algebra and the basics
```

No Python at hand? Every experiment also runs in the browser, ported line by line to JavaScript, with the paper's numbers drawn next to yours: **[theomgdev.github.io/UTI/experiments](https://theomgdev.github.io/UTI/experiments/)**.

## Repository layout

```
PAPER.md               the paper (second edition)
uti/core.py            the model: bipolar units, the original rule, centred Hebb
experiments/e1..e7     one script per claim, each writes results/*.json and figures/*.png
results/               raw numbers behind every statement in the paper
figures/               the figures of the paper
tests/                 checks of the algebra (kernel rule = Hebb + drift) and basic recall
archive/               the original 2025 whitepaper, untouched
```

## The vision

The original paper dreamed of a network that learns all the time, from raw bits of any kind, grows when it needs to, and from simple local rules ends up reasoning, creating and maybe even being aware. None of that can be tested with a few hundred units on a laptop, so the paper no longer claims it. I still believe it is worth working towards, and the six principles above are the first steps that survived contact with the data. The questions that need a GPU are listed in section 6 of the paper; pick one up if you like.

## Questions, ideas and reproductions

Ask anything, share an idea, or post your numbers in [Discussions](https://github.com/theomgdev/UTI/discussions). Turkish is welcome too. Bug reports and corrections to the paper go to [issues](https://github.com/theomgdev/UTI/issues); see [CONTRIBUTING.md](CONTRIBUTING.md) for what helps most.

## Citing

If this work is useful to you, please cite it with the metadata in [CITATION.cff](CITATION.cff) (GitHub shows a "Cite this repository" button for it).

## License

MIT, see [LICENSE](LICENSE).
