// These historical public-reading scenarios use the actual policy during the
// campaign. The boundary suites exercise the first paid instant separately.
import { after, mock } from 'node:test';
mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-04T12:00:00+09:00') });
after(() => mock.timers.reset());
