# Security Policy

## Architecture

MetaExtract is a fully client-side application. All file processing happens in the browser — no files are uploaded to any server. This is by design to ensure user privacy.

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

1. **Do not** open a public issue
2. Email **yashtamhane7@gmail.com** with details of the vulnerability
3. Include steps to reproduce the issue if possible

You can expect an initial response within 72 hours.

## Scope

Since MetaExtract runs entirely in the browser with no backend, the primary security concerns are:

- XSS or injection through crafted metadata fields
- Unexpected data leakage from processed files
- Issues with third-party dependencies
