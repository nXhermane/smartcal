# Changelog

All notable changes to SmartCal will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0](https://github.com/nXhermane/smartcal/compare/v1.2.0...v2.0.0) (2026-12-09)


### ⚠ BREAKING CHANGES

* make language semantics fully pluggable ([#56](https://github.com/nXhermane/smartcal/issues/56))

### Features

* **core:** introduce modular plugin architecture and engine lifecycle ([#34](https://github.com/nXhermane/smartcal/issues/34)) ([1af750b](https://github.com/nXhermane/smartcal/commit/1af750b1d1c40a97ab9702d075ed1538c4ec85e4))
* make language semantics fully pluggable ([#56](https://github.com/nXhermane/smartcal/issues/56)) ([c8b86ee](https://github.com/nXhermane/smartcal/commit/c8b86eeb01cffdcdf3dc06caf90834291810471f))


### Performance Improvements

* optimize engine and benchmark methodology ([#54](https://github.com/nXhermane/smartcal/issues/54)) ([0f55eab](https://github.com/nXhermane/smartcal/commit/0f55eab31167c304729e9144f5038b3effbb8005))

## [1.2.0](https://github.com/nXhermane/smartcal/compare/v1.1.1...v1.2.0) (2026-09-23)


### Features

* add strict mode and extractVariables function ([#32](https://github.com/nXhermane/smartcal/issues/32)) ([e607fcc](https://github.com/nXhermane/smartcal/commit/e607fccf9fa08aacf9b7ee50725f4bdc2ecfff5e))
* resolve compiled sub-formulas under arbitrary data keys, without requiring the `f_` prefix

## [1.1.1](https://github.com/nXhermane/smartcal/compare/v1.1.0...v1.1.1) (2026-09-19)


### Bug Fixes

* **compiler:** inject FunctionRegistry into JIT evaluation closure ([#26](https://github.com/nXhermane/smartcal/issues/26)) ([8f96275](https://github.com/nXhermane/smartcal/commit/8f962759b83152641e9f6e07ebe2c749b48cc025))

## [1.1.0](https://github.com/nXhermane/smartcal/compare/v1.0.14...v1.1.0) (2026-08-30)


### Features

* engine rewrite with modernized tooling (v1.1) ([991d8a6](https://github.com/nXhermane/smartcal/commit/991d8a6684b188c9db89e676df155a1be254f529))


### Bug Fixes

* set VitePress base path to /smartcal/ ([20ba7c7](https://github.com/nXhermane/smartcal/commit/20ba7c7719aac72b839d0fde003e57206621ada5))

## [1.0.11] - 2025-10-15

### Added
- **Modern Documentation**: Complete overhaul of documentation with modern README.md
- **JSDoc Comments**: Comprehensive JSDoc documentation for all public APIs
- **Advanced Examples**: Enhanced example file with 16 detailed usage examples
- **Generated Documentation**: HTML and Markdown documentation generated using documentation.js
- **Troubleshooting Guide**: Common issues and solutions section
- **FAQ Section**: Frequently asked questions with detailed answers
- **Operator Precedence Table**: Clear documentation of operator precedence rules
- **Unicode Support Documentation**: Examples of Unicode string handling
- **Formula Variables Guide**: Detailed explanation of nested formula variables

### Enhanced
- **README.md**: Modern design with table of contents, badges, and comprehensive sections
- **API Reference**: Detailed TypeScript interfaces and function signatures
- **Package.json**: Updated keywords and metadata for better discoverability
- **Build Scripts**: Added documentation generation scripts

### Fixed
- **Type Definitions**: Improved JSDoc comments with proper TypeScript types
- **Example Code**: Fixed TypeScript errors in example file

### Documentation
- Added comprehensive API documentation
- Created examples for all major features
- Added troubleshooting and FAQ sections
- Generated HTML documentation in `docs/` directory

## [1.0.0] - Initial Release

### Added
- Core expression evaluation functionality
- Support for arithmetic, comparison, and logical operators
- Variable binding and data context
- Formula compilation for performance
- Unicode string support
- TypeScript type definitions
- Basic test suite

### Features
- Mathematical expression parsing and evaluation
- Dynamic variable resolution
- Ternary operator support
- Parentheses for expression precedence
- Error handling for invalid expressions
