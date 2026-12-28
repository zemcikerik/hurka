# Húrka Skrinka

<img src="skrinka.png" alt="Húrkova skrinka" width="120">

Húrka Skrinka is the shared tooling setup of the [Húrka web packages](../../README.md): Oxlint, TypeScript, Svelte and Vite.

## Quick start

Add the package to the `devDependencies` of an app:

```json
"hurka-skrinka": "*"
```

Then create these files in its folder:

`vite.config.ts`

```ts
import { hurkaApp } from 'hurka-skrinka/vite';

export default hurkaApp({ port: 5175 });
```

`tsconfig.json`

```json
{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }]
}
```

`tsconfig.app.json`

```json
{ "extends": "hurka-skrinka/tsconfig.app.json" }
```

`tsconfig.node.json`

```json
{
  "extends": "hurka-skrinka/tsconfig.node.json",
  "include": ["vite.config.ts"]
}
```

## Exports

| Import                             | Description                                                            |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `hurka-skrinka/vite`               | `hurkaApp({ port })`: Vite configuration of an app                     |
| `hurka-skrinka/lint`               | `hurkaLint`: Oxlint rules, used by `vite.config.ts` in the root folder |
| `hurka-skrinka/svelte`             | Svelte configuration, already included in `hurkaApp`                   |
| `hurka-skrinka/tsconfig.app.json`  | TypeScript configuration for browser code in `src`                     |
| `hurka-skrinka/tsconfig.node.json` | TypeScript configuration for Node.js code, such as configuration files |

### Vite

`port` is the port of the development server. `/api` is passed on to `HURKA_API_TARGET`, by default `http://127.0.0.1:8088`, both in development and in `preview`. The development server also supports the [preset connection](../../README.md#preset-connection).

Builds use relative paths, so an app can be served from any folder.
