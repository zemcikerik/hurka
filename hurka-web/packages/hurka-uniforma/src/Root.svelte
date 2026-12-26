<script lang="ts">
  import type { Component } from 'svelte';
  import { setLucideProps } from '@lucide/svelte/context';
  import { Connection, setConnection } from './state/connection/connection.svelte';
  import { Notifications, setNotifications } from './state/notifications.svelte';

  let { App }: { App: Component } = $props();

  setLucideProps({ size: 18, strokeWidth: 1.8 });
  setConnection(new Connection());
  setNotifications(new Notifications());
</script>

<App />
