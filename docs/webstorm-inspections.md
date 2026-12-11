# WebStorm code inspections

WebStorm 2026.3.1's command-line inspector (`bin/inspect.bat`) was run over the whole project with the project's own profile (`.idea/inspectionProfiles/Project_Default.xml`):

```
inspect.bat <project> .idea\inspectionProfiles\Project_Default.xml <out-dir> -v2 -format json
```

## First run: 18 findings in 6 inspections

| Inspection | Count | What it found | Action |
| --- | --- | --- | --- |
| JSCheckFunctionSignatures | 4 | `createSession({...})` callers passed callbacks that return a rank, while the defaults (`() => {}`) made WebStorm infer a `void` return | **Fixed**: added a JSDoc `SessionOptions` typedef and made the default `onFinish` return `null` |
| JSUnusedGlobalSymbols | 3 | `PHASES` export, `rng.sign()`, and `removeItem` in the test storage stub were never used | **Fixed**: removed all three |
| JSUnresolvedReference | 5 | `process` in `server.mjs` (no Node type definitions in a zero-dependency project), and the `webkitAudioContext` fallback | Kept: both are correct at runtime |
| CssUnusedSymbol | 2 | `.fresh` and `.open` in `board.html` | Kept: these classes are added from JavaScript |
| HttpUrlsUsage | 2 | `http://` in the server's start-up message | Kept: the booth server only listens on localhost |
| GrazieStyle | 2 | "summarise", "normalise" (British spelling) | Kept: style choice |

## Second run, after the fixes: 11 findings

JSCheckFunctionSignatures and JSUnusedGlobalSymbols are now clean. The remaining 11 are the ones listed as kept above. All 18 `node --test` tests still pass.

## Third run, after adding the demo recorder: 17 findings, then 7

The recorder files (`tools/cdp.mjs`, `tools/record.mjs`) added new warnings: unresolved `process` and `Buffer`, and two spelling findings in the write-up. I fixed them by importing both explicitly (`import process from "node:process"`, `import { Buffer } from "node:buffer"`) in every Node script, including `server.mjs`, and by correcting the spelling.

The next run left **7 findings**: the 2 CSS, 2 HTTP and 2 style items explained above, plus the `webkitAudioContext` fallback for older Safari. All of them are intentional.

## Note

After the first headless run, WebStorm crashed on shutdown ("Shutdown tracker" exception) and left a stale `.port` socket file in `%LOCALAPPDATA%\JetBrains\WebStorm2026.3`. That file blocked later runs and couldn't be deleted (Windows error 1920). Renaming that cache folder fixed it. The same thing happened after every headless run on this PC, so each run was preceded by renaming the folder.
