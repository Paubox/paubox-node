# Changelog

All notable changes to this project will be documented in this file.

## [2.2.0](https://github.com/Paubox/paubox-node/compare/v2.1.0...v2.2.0) (2027-01-01)


### Features

* **forms:** submit to forms that require hCaptcha with the API key ([#82](https://github.com/Paubox/paubox-node/issues/82)) ([d6a4b55](https://github.com/Paubox/paubox-node/commit/d6a4b552fac8618c0829d1c0b451aaef8b794d23))

## [2.1.0](https://github.com/Paubox/paubox-node/compare/v2.0.0...v2.1.0) (2026-12-15)


### Features

* add the Marketing API to emailService and rename to Paubox Email API ([#80](https://github.com/Paubox/paubox-node/issues/80)) ([24aa6f1](https://github.com/Paubox/paubox-node/commit/24aa6f1294a091204c1f2326a07b2f957f627d8e))

## [2.0.0](https://github.com/Paubox/paubox-node/compare/v1.7.1...v2.0.0) (2026-10-14)


### ⚠ BREAKING CHANGES

* move webhook CRUD to the pb_webhooks service ([#77](https://github.com/Paubox/paubox-node/issues/77))

### Features

* move webhook CRUD to the pb_webhooks service ([#77](https://github.com/Paubox/paubox-node/issues/77)) ([9c41923](https://github.com/Paubox/paubox-node/commit/9c419234eedd2a6a9662c8d91da01b2befb3b3d6))

## [1.7.1](https://github.com/Paubox/paubox-node/compare/v1.7.0...v1.7.1) (2026-10-02)


### Bug Fixes

* **receiving:** return attachment bytes and match the UUID-based receiving API ([#74](https://github.com/Paubox/paubox-node/issues/74)) ([b088ce5](https://github.com/Paubox/paubox-node/commit/b088ce5c9201385a3856adf7460d5f14a98eb4ea))

## [1.7.0](https://github.com/Paubox/paubox-node/compare/v1.6.0...v1.7.0) (2026-09-17)


### Features

* webhook endpoint CRUD support ([#72](https://github.com/Paubox/paubox-node/issues/72)) ([8007fa4](https://github.com/Paubox/paubox-node/commit/8007fa418d7ff3792603bddd10688327bf3e9575))

## [1.6.0](https://github.com/Paubox/paubox-node/compare/v1.5.1...v1.6.0) (2026-09-16)


### Features

* add receiving (inbound email) endpoints ([#71](https://github.com/Paubox/paubox-node/issues/71)) ([5ac1aa7](https://github.com/Paubox/paubox-node/commit/5ac1aa7470690d6b37321408afd79d4e73172e08))

## [1.5.1](https://github.com/Paubox/paubox-node/compare/v1.5.0...v1.5.1) (2026-08-25)


### Bug Fixes

* target the documented /v1/email and /v1/forms base URLs ([#65](https://github.com/Paubox/paubox-node/issues/65)) ([aab85bd](https://github.com/Paubox/paubox-node/commit/aab85bd584b19b0f120aa612384572e37867b9c6))

## [1.5.0](https://github.com/Paubox/paubox-node/compare/v1.4.2...v1.5.0) (2026-08-21)

### 🚀 New Features

- Add `formService` for the Paubox Forms API, exported from the package root as `formService(config)` and configurable via `FORMS_API_KEY` / `FORMS_BASE_URL`
  - Public endpoints, no credential attached: `getForm(formId)`, `submitForm(formId, formData, attachments)`
  - Form management with a scoped API key (`forms` scope, sent as `Authorization: Bearer <key>`): `listForms`, `getFormById`, `createForm`, `updateForm`, `archiveForm`, `unarchiveForm`, `copyForm`, `getFormStats`
  - Submissions: `listSubmissions`, `exportSubmissionsCsv`, `exportSubmissionPdf`
- `emailService` no longer requires `apiUsername` — an API key alone authenticates. A legacy `apiUsername` in the config is accepted and ignored, so existing code keeps working

### ⚠️ Behavior Changes

- The Email API host moves from `api.paubox.net` to `api.paubox.com`, and the base URL drops the per-customer username path segment
- The Forms API default base URL moves from `apx.paubox.com/forms` to `api.paubox.com/forms`; the `baseURL` config option and `FORMS_BASE_URL` are unchanged as overrides

### 🔒 Hardening

- Validate and encode every caller-supplied value interpolated into a Forms request path. Authenticated endpoints require a UUID; the public `getForm` and `submitForm` encode the segment instead of rejecting it, so any id they accepted before still works

### 📚 Documentation

- Link Paubox Community discussions
- Update `docs.paubox.com` links to current Mintlify URLs and fix broken `paubox.com` marketing links

## v1.4.2 / 2025-10-10

### 🎉 Enhancements

- Add an automated npm publish workflow triggered on `v*.*.*` tags
- Bump axios from 1.9.0 to 1.12.0 ([#47](https://github.com/Paubox/paubox-node/pull/47))

## v1.4.1 / 2025-08-01

Supersedes 1.4.0, which was bumped in `package.json` about an hour earlier the
same day but was never published to npm and never tagged. 1.4.1 is the release
that actually shipped this work.

### ⚠️ Behavior Changes

- Error handling changed substantially: non-200 responses now bubble up as exceptions from axios instead of being swallowed and returned as `response.data`

### 🎉 Enhancements

- Replace strict type checks that failed under minification with duck typing
- Loosen the `engines` specifier
- Bump form-data from 4.0.3 to 4.0.4 ([#44](https://github.com/Paubox/paubox-node/pull/44))

## v1.3.1 / 2025-07-02

### 🚀 New Features

- Add support for custom headers on outbound messages ([#43](https://github.com/Paubox/paubox-node/pull/43))

### 🎉 Enhancements

- Add tests for `sendMessage`, `sendBulkMessages`, and `sendTemplatedMessage`

## v1.3.0 / 2025-06-24

### 🚀 New Features

- Add dynamic template management to `emailService`: `listDynamicTemplates`, `getDynamicTemplate`, `createDynamicTemplate`, `updateDynamicTemplate`, `deleteDynamicTemplate` ([#37](https://github.com/Paubox/paubox-node/pull/37), [#39](https://github.com/Paubox/paubox-node/pull/39))
- Add `sendTemplatedMessage` and a `templatedMessage` data class ([#40](https://github.com/Paubox/paubox-node/pull/40))
- Add `sendBulkMessages` for sending several messages in one call ([#36](https://github.com/Paubox/paubox-node/pull/36))
- Add message validation with clearer errors for malformed input

### 🐛 Fixes

- Fix incorrectly stringified HTTP POST bodies ([#41](https://github.com/Paubox/paubox-node/pull/41))

### 🎉 Enhancements

- Convert all service methods to `async`
- Add a Babel build step (`src/` compiled to `lib/`), ESLint, and Prettier
- Add a GitHub Actions workflow running the test suite
- Bump axios to 1.9.0 ([#38](https://github.com/Paubox/paubox-node/pull/38)) and upgrade mocha ([#42](https://github.com/Paubox/paubox-node/pull/42))

## v1.2.5 / 2021-04-28

### 🐛 Fixes

- [#24](https://github.com/Paubox/paubox-node/pull/24) Removing security dependencies. Implementing a Changelog. (@niwong)
