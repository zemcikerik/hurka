<script lang="ts">
  import type { LucideIcon } from '@lucide/svelte';
  import Contrast from '@lucide/svelte/icons/contrast';
  import Moon from '@lucide/svelte/icons/moon';
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
  import Sun from '@lucide/svelte/icons/sun';
  import { on } from 'svelte/events';
  import type { ConnectionStatus } from '../../lib/connection/connectionStatus';
  import { writePref } from '../../lib/prefs/prefs';
  import { applyTheme, readTheme, type ThemePreference } from '../../lib/prefs/theme';

  interface Props {
    title: string;
    picture: string;
    connection: ConnectionStatus;
    onOpenSettings: () => void;
  }

  let { title, picture, connection, onOpenSettings }: Props = $props();

  const THEMES: Record<
    ThemePreference,
    { label: string; icon: LucideIcon; next: ThemePreference }
  > = {
    auto: { label: 'Theme: follow system', icon: Contrast, next: 'light' },
    light: { label: 'Theme: light', icon: Sun, next: 'dark' },
    dark: { label: 'Theme: dark', icon: Moon, next: 'auto' },
  };

  const STATE_COLORS: Record<ConnectionStatus['state'], string> = {
    connecting: 'text-secondary-emphasis',
    online: 'text-success-emphasis',
    partial: 'text-warning-emphasis',
    auth: 'text-warning-emphasis',
    offline: 'text-danger-emphasis',
  };

  let preference = $state(readTheme());
  const theme = $derived(THEMES[preference]);

  $effect(() => {
    applyTheme(preference);
    if (preference !== 'auto') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    return on(media, 'change', () => applyTheme('auto'));
  });

  const switchTheme = () => {
    preference = theme.next;
    writePref('theme', preference);
  };
</script>

<header class="hk-header mb-4" data-bs-theme="dark">
  <div class="container-xxl px-3 px-md-4 d-flex align-items-center gap-2">
    <img class="align-self-end" src={picture} />
    <h1 class="hk-wordmark m-0 me-auto">{title}</h1>
    <div class="d-flex align-items-stretch gap-2">
      <button
        type="button"
        class="btn btn-dark d-inline-flex align-items-center justify-content-center"
        onclick={onOpenSettings}
        title="Connection settings"
      >
        <span class="hk-dot m-0 {STATE_COLORS[connection.state]}"></span>
        <span class="d-none d-sm-inline ms-2">{connection.label}</span>
      </button>
      <button type="button" class="btn btn-dark px-2" onclick={switchTheme} title={theme.label}>
        <theme.icon />
      </button>
      <button
        type="button"
        class="btn btn-dark px-2 d-none d-sm-inline-flex"
        onclick={onOpenSettings}
        title="Connection settings"
      >
        <SlidersHorizontal />
      </button>
    </div>
  </div>
</header>
