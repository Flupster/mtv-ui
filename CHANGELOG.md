# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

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
