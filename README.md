[中文](./README.zh-CN.md) | English

# Print Service Bridge

Print Service Bridge is a desktop PDF printing toolkit that includes:

- a Chrome extension
- a local Native Messaging host
- a static landing page

It lets users choose a local PDF file in Chrome and send the print job to printers already installed on the current computer.

## Features

- Upload local PDF files
- Read the list of printers already installed on the current computer
- Support `normal / odd / even` print modes
- Support `asc / desc` print order
- Automatically append one blank page when the PDF has an odd number of pages and the mode is `odd` or `even`
- Return job status, failure reason, and duration
- Provide host connection checks, diagnostics output, and error logs

## Project Structure

```text
src/
  extension/      Chrome extension source
  landing/        Static landing page source
  native_host/    Native Messaging host
  shared/         Shared types, protocol, and validation
tests/
  extension/      Extension tests
  native_host/    Native host tests
  shared/         Shared logic tests
assets/
  extension/      Extension manifest and icons
  store/          Store assets and screenshots
scripts/
  *.mjs           Build, packaging, and registration scripts
docs/
  *.md            Architecture, store, privacy, and usage docs
```

## Install and Commands

Install dependencies:

```bash
npm install
```

Local development:

```bash
make run
make test
make lint
make fmt
```

Common commands:

```bash
npm run build
npm run build:landing
npm run host:dev
npm run host:manifest
npm run package:extension
npm run prepare:store
npm run typecheck
```

Register the local host:

```bash
node scripts/register-native-host.mjs --extension-id=<your-extension-id>
```

Build outputs:

- `dist/extension`
- `dist/native-host`
- `dist/landing`
- `dist/packages/print-service-extension-chrome-store.zip`
