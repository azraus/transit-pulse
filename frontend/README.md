# TransitPulse — Frontend

React + TypeScript + Vite frontend for TransitPulse.

## Scripts

```bash
npm install
npm run dev        # local dev server (http://localhost:5173)
npm run build      # type-check + production build
npm run lint       # oxlint
npm test           # vitest (unit + component tests)
```

## Structure

```
src/
  components/<feature>/    # one folder per feature (e.g. route-form/, congestion/)
  types/                   # shared TypeScript types, one file per feature
  styles/tokens.css        # colour / font tokens
  test/setup.ts            # Vitest + Testing Library setup
  App.tsx                  # shared app shell
  main.tsx                 # entry point
```

## Working together

- Each feature lives in its own folder under `src/components/<feature>/` with its own types in `src/types/`.
- Shared files — `App.tsx`, `main.tsx`, `index.css`, `styles/tokens.css`, `package.json`, `package-lock.json`, `vite.config.ts` — are changed only in small, separate pull requests after telling the team.
- Talk to the team before adding a new npm package (`package-lock.json` conflicts easily).
- Run `npm run lint`, `npm test` and `npm run build` before opening a pull request.
