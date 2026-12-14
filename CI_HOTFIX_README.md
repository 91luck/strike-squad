# Integrated CI hotfix

This full source snapshot includes the Soul Next-Level visual changes and the corrected versions of all three validation scripts. No deployment workflow, backend, dependency lockfile or game runtime was changed by this hotfix.

## Merge into your existing repository

Extract the contents of `strike-squad-enhance/` into the existing repository root (do not create a nested repository). Keep your existing `.git` directory and local environment configuration. From the repository root, run:

```sh
npm ci
npm run format
npm run lint
npm run typecheck
npm test
npm run build
```

Commit and push only after the checks pass. Formatting must run locally because the pinned Prettier package was unavailable in the offline environment used to assemble this archive. Do not disable lint or bypass a failed test. Check the newest GitHub Actions run for the new commit, rather than re-running an older failed commit.

## Verification performed here

- Node syntax check of the three validation scripts: passed.
- Dependency-free release preflight: 23/23 passed.
- Dependency-free asset audit: 72/72 passed.
- JS/TS syntax parser: 160 files, no syntax diagnostics (not a full semantic typecheck).
- Full npm install: blocked by missing cached ws package. Full ESLint, Prettier, typecheck, tests and production build are not verified here.
