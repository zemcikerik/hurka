# Húrka Uniforma

<img src="../../../hurka.png" alt="Húrkova uniforma" width="80">

Húrka Uniforma contains common parts for the [Húrka web apps](../../README.md). This includes the design system, the [Húrka Tlačič](../../../hurka-tlacic/README.md) API client and connection handling.

## Quick start

Add the package to the `dependencies` of an app:

```json
"hurka-uniforma": "*"
```

Import the styles in `src/styles/main.scss`:

```scss
@use 'hurka-uniforma/styles/uniforma';
```

Mount the app in `src/main.ts`. The page needs an element with the id `root`:

```ts
import { mountApp } from 'hurka-uniforma/mount';
import './styles/main.scss';
import App from './App.svelte';

mountApp('hurka-spion', App);
```

`mountApp` loads the fonts, applies the theme and provides the connection and notifications to the app. The name is the prefix of the app's keys in browser storage, so it must be unique among apps on the same origin. Only the connection settings have no prefix, as these apps share them.

For the [preset connection](../../README.md#preset-connection), the `index.html` of the app needs this tag, written exactly like this:

```html
<meta name="hurka-connection" content="custom" />
```

## Exports

| Import                        | Source                    | Content                          |
| ----------------------------- | ------------------------- | -------------------------------- |
| `hurka-uniforma/mount`        | `src/mount.ts`            | `mountApp`                       |
| `hurka-uniforma/lib/*`        | `src/lib/*.ts`            | Plain TypeScript, without Svelte |
| `hurka-uniforma/state/*`      | `src/state/*.svelte.ts`   | Reactive state                   |
| `hurka-uniforma/components/*` | `src/components/*.svelte` | Components                       |
| `hurka-uniforma/styles/*`     | `src/styles/*`            | SCSS                             |

Imports are written without the file extension, such as `hurka-uniforma/state/spooler/spooler`.

### Library

| Folder           | Content                                                 |
| ---------------- | ------------------------------------------------------- |
| `lib/api`        | API client, its errors and their descriptions for users |
| `lib/connection` | Backend URL, authentication and their storage           |
| `lib/spooler`    | Printer and job schemas, status labels, paper sizes     |
| `lib/prefs`      | Theme and other preferences in local storage            |
| `lib/util`       | Formatting, Base64 and error messages                   |

In the API client, `submitText`, `submitRaw`, `feed` and `openDrawer` accept an [`idempotencyKey`](../../../hurka-tlacic/README.md#idempotency) option.

### State

| Import                        | Description                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------- |
| `state/connection/connection` | `getConnection()` returns the connection settings and an API client using them.     |
| `state/notifications`         | `getNotifications()` returns the toasts, shown by `components/feedback/ToastStack`. |
| `state/spooler/spooler`       | `Spooler` keeps printers and jobs up to date.                                       |
| `state/spooler/jobCanceller`  | `JobCanceller` cancels jobs and reports the result.                                 |
| `state/polling/polling`       | `Polling` repeats any request while the page is visible.                            |

`Spooler` follows the event stream of Tlačič and polls every 30 seconds, or every 3 seconds without the stream. Both stop while the page is hidden.

These use Svelte context or effects, so create them while a component is being initialized:

```svelte
<script lang="ts">
  import { getConnection } from 'hurka-uniforma/state/connection/connection';
  import { Spooler } from 'hurka-uniforma/state/spooler/spooler';

  const connection = getConnection();
  const { printers } = new Spooler();
</script>

{#each printers.data ?? [] as { id } (id)}
  <button onclick={() => connection.api.feed(id)}>Feed {id}</button>
{/each}
```

### Components

| Folder                  | Content                                            |
| ----------------------- | -------------------------------------------------- |
| `components/layout`     | App header, tabs, facts and the paper of a receipt |
| `components/fields`     | Form fields                                        |
| `components/connection` | Connection dialog and connection problems          |
| `components/spooler`    | Jobs table and printer status                      |
| `components/feedback`   | Toasts and spinner                                 |

### Styles

The design is a [Bootstrap](https://getbootstrap.com) theme with light and dark variants. Bootstrap classes can be used directly, and the theme's own ones start with `hk-`.

`styles/uniforma` outputs all the CSS. To use Bootstrap variables and mixins in an app's own styles, add `styles/theme`:

```scss
@use 'hurka-uniforma/styles/uniforma';
@use 'hurka-uniforma/styles/theme';

.example {
  @include theme.media-breakpoint-up(lg) {
    display: grid;
  }
}
```
