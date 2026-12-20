# UTI website (branch `web`)

This branch is the GitHub Pages site for [UTI](https://github.com/theomgdev/UTI): **https://theomgdev.github.io/UTI/**

The paper, code and results live on `main`. This branch only holds the static site built from them.

- `assets/js/compute/` : the experiments of `experiments/*.py`, ported to JavaScript (they run in a Web Worker in the browser)
- `assets/js/labs/` : the interactive pages, one per experiment
- `_build/` : the generator: `cd _build && npm install && node build.mjs <path to a checkout of main>`; `node og.mjs` redraws the social preview images with locally installed Chrome

No framework, no bundler, no tracking.
