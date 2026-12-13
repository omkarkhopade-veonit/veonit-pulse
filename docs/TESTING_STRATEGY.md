# Local verification

Run npm run cf-typegen, npm run typecheck, npm run lint, npm test, npm run build and npm audit. Vitest uses a separate config and exercises shared schemas, workforce summaries, employee tasks, application middleware, validation and private logs. Isolated HTTP fixtures bind ephemeral loopback ports.

In PowerShell set $env:VITE_PULSE_PREVIEW='1' and run npm run dev -- --host 127.0.0.1. Against that printed origin run npm run test:ui -- <origin> --capture with Edge installed. The smoke suite exercises the actual Worker adapter, body limits, health and errors, SPA routing, keyboard navigation, OS theme and mobile layout. Captures go to docs/ui-review/phase-1-step-3.

Separately serve the default build with npm run preview -- --host 127.0.0.1 and run npm run test:ui -- <origin> --production. This verifies direct workspace and local-tool URLs show login even with an injected role query. Preview controls require Vite development mode, explicit opt-in and loopback hostname. Stop both servers afterwards.

December 13 update: signed persisted workflows, local migration restore and production fixture-rejection commands are in LOCAL_MVP.md. QA_HANDOFF.md covers the outstanding manual pass.
