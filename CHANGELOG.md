# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [1.4.1](https://github.com/Flupster/mtv-ui/compare/v1.4.0...v1.4.1) (2026-12-06)

## [1.4.0](https://github.com/Flupster/mtv-ui/compare/v1.3.1...v1.4.0) (2026-12-06)

### Features

* **ui:** new neon countdown dial favicon and app icons ([a719a45](https://github.com/Flupster/mtv-ui/commit/a719a4566c8d8329030850c0be542ff0ad9aae42))

## [1.3.1](https://github.com/Flupster/mtv-ui/compare/v1.3.0...v1.3.1) (2026-12-06)

### Bug Fixes

* **suggestions:** give genres their own line on phones ([77ebbb8](https://github.com/Flupster/mtv-ui/commit/77ebbb882f32d0f2d6111f2be4e3d612c38034c6))
* **suggestions:** show the whole poster on phones with the details right under it ([ce47eb7](https://github.com/Flupster/mtv-ui/commit/ce47eb7a3a720e26dde28417114826f651b08bbe))

## [1.3.0](https://github.com/Flupster/mtv-ui/compare/v1.2.1...v1.3.0) (2026-12-06)

### Features

* **suggestions:** full-screen backdrop redesign with crossfades, up next queue and countdown ([9ff6058](https://github.com/Flupster/mtv-ui/commit/9ff60587c793d5c4f3a766cc6ca7275d0e72db93))
* **suggestions:** work on phones: poster background when upright, swipe and step buttons ([9ef72aa](https://github.com/Flupster/mtv-ui/commit/9ef72aadee249e3213231ecd465f3dc981f50752))

### Bug Fixes

* **suggestions:** keep the up next posters steady and evenly sized ([56de8cf](https://github.com/Flupster/mtv-ui/commit/56de8cf43c427ce94afe3ea2142ebef28670ab7e))
* **ui:** fit the control bar on phones and size to the visible viewport ([273f429](https://github.com/Flupster/mtv-ui/commit/273f429a869314d120a749998af2e4bf244e6e8f))

### Refactoring

* **suggestions:** drop the header label ([53d5174](https://github.com/Flupster/mtv-ui/commit/53d5174d706617d99011c800729275a987b09108))

## [1.2.1](https://github.com/Flupster/mtv-ui/compare/v1.2.0...v1.2.1) (2026-12-06)

### Bug Fixes

* **analytics:** don't count the stall while a stream first buffers ([818d173](https://github.com/Flupster/mtv-ui/commit/818d1735748364984750f26458973e5cd12adfaf))

### Performance

* load smaller TMDB images and woff2 fonts ([5321d01](https://github.com/Flupster/mtv-ui/commit/5321d011314d11ac404f714dd5632c4ed25fd581))

### Refactoring

* **auth:** log sign-in state through the shared logger ([505602e](https://github.com/Flupster/mtv-ui/commit/505602ef1c936a075cf667983178048fc194c360))
* log through one console logger with a badge per area ([cf728bb](https://github.com/Flupster/mtv-ui/commit/cf728bb642fc11f095bfddff6b2138ccbe25fa2c))

## [1.2.0](https://github.com/Flupster/mtv-ui/compare/v1.1.0...v1.2.0) (2026-12-06)

### Features

* **analytics:** group the analytics table into fewer, stacked columns ([42b6462](https://github.com/Flupster/mtv-ui/commit/42b6462e26be89ea45684b705264d8495ea2ee25))
* **analytics:** report each viewer's app version and show it in the table ([2fde68e](https://github.com/Flupster/mtv-ui/commit/2fde68ec101366f92390b2402d73f456abc9d1bb))
* **analytics:** show muted, background tab, stalls, dropped frames and browser ([c3c9073](https://github.com/Flupster/mtv-ui/commit/c3c90734cad57b670c3c7eda33e80def315ff1e9))

### Bug Fixes

* **analytics:** show a dash for desync readings a minute or more off ([2a5907f](https://github.com/Flupster/mtv-ui/commit/2a5907f23477d6252ad508a5c63c72c0bd774ead))

## [1.1.0](https://github.com/Flupster/mtv-ui/compare/v1.0.0...v1.1.0) (2026-12-06)

### Features

* **player:** auto fit zoom to the picture by detecting black bars ([348f8c9](https://github.com/Flupster/mtv-ui/commit/348f8c9a1498218e36de58ec26a4d583dc35da3c))
* **player:** swap auto fit to 7 and the 21:9 zoom to 3 ([7c7911c](https://github.com/Flupster/mtv-ui/commit/7c7911cc19290716e477d3123f94f73a6a764ee2))
* **ui:** style toasts to match the app's popups ([ab26876](https://github.com/Flupster/mtv-ui/commit/ab26876c20f8784886ea47e1bdcbbd37532716e0))

### Performance

* **player:** apply auto fit from the first frame and refine it while sampling ([185f67e](https://github.com/Flupster/mtv-ui/commit/185f67ed4dd49b76911c0280e900264fe805de61))

### Build

* skip the generated changelog when checking formatting ([5491d50](https://github.com/Flupster/mtv-ui/commit/5491d5010cbc31d032f6014ea5fee39dbda9a168))

## 1.0.0 (2026-12-06)

### Features

* **help:** show the mtv version in the help popup ([b03f3e5](https://github.com/Flupster/mtv-ui/commit/b03f3e501c41977caa8dd9af566632fc5af1f5a8))

### Bug Fixes

* **subtitles:** render cue text without raw HTML ([0497757](https://github.com/Flupster/mtv-ui/commit/04977577aef97554bd7c9fd973c7c6a52fccdfab))

### Refactoring

* call the backend on /api instead of /api2 ([6b48765](https://github.com/Flupster/mtv-ui/commit/6b48765a0fa68fb1dfa9be9550738237bd1c4344))
* move srt and analytics formatting helpers into modules ([2a0771c](https://github.com/Flupster/mtv-ui/commit/2a0771c1521b81c9fb5c6363982b65f8841fac6b))

### Build

* add a release script that versions, tags and deploys ([7b4b83a](https://github.com/Flupster/mtv-ui/commit/7b4b83a9669f5ebb7cc3674bc30efa676484451f))
* **ci:** run checks, tests and build on push and pull requests ([037fc5e](https://github.com/Flupster/mtv-ui/commit/037fc5ef3a20f0b5939f527fefd36cc338bfefd6))
* **deps:** drop typescript 6 ([34fb9e2](https://github.com/Flupster/mtv-ui/commit/34fb9e2fa9f50831d8f3f2b9bccfdbece6694847))
* proxy /api to minusten.tv in dev ([d03e6f9](https://github.com/Flupster/mtv-ui/commit/d03e6f9c69e46891e5902ca7d98cf4df946ece4d))
* replace eslint and prettier with oxlint and oxfmt ([dd313da](https://github.com/Flupster/mtv-ui/commit/dd313da9312aa85bd525fde9c8381fbce5d9386c))
* split tsconfig into app and node configs ([ccbdb4c](https://github.com/Flupster/mtv-ui/commit/ccbdb4ca41f868cac43099ef778ba63208605b47))
* support node and npm alongside bun ([add3705](https://github.com/Flupster/mtv-ui/commit/add3705593dbd4cb6cfced5be9296ac42248cced))
* **test:** set up vitest and testing library ([4d017a0](https://github.com/Flupster/mtv-ui/commit/4d017a09b1d2f9e43d98d5db8a994ce03e585be1))
