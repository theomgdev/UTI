# Contributing to UTI

Thanks for taking a look. This is a research repository, so the most useful contributions are not always code.

**Most useful, roughly in order**

1. **A reproduction.** Run `./run_all.sh` and post what you got in [Discussions](https://github.com/theomgdev/UTI/discussions), whether it matches or not.
2. **A correction.** A wrong number, a broken step in a derivation, a reference that does not say what the paper says it does. Open an issue with the "Error in the paper" form.
3. **An experiment the paper could not run.** The open questions, including the ones that need a GPU, are listed in [the paper](PAPER.md). A null result counts.
4. **Code fixes and clearer explanations.** Pull requests are welcome.

**Before a pull request**

- `python -m pytest -q` passes.
- If a change touches an experiment, say which `results/*.json` files changed and why. Figures are regenerated from those files, so commit both.
- Changes that make a claim weaker are as welcome as ones that make it stronger.

**Questions** go to [Discussions](https://github.com/theomgdev/UTI/discussions) rather than issues. Turkish is fine too.

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).
