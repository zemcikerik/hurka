<script lang="ts">
  import type { ConnectionTestResult } from '../../state/connection/connectionTest.svelte';
  import Spinner from '../feedback/Spinner.svelte';

  let { result }: { result: ConnectionTestResult } = $props();
</script>

{#if result.state === 'running'}
  <div class="d-flex align-items-center gap-2 text-body-secondary">
    <Spinner /> Testing connection…
  </div>
{:else if result.state === 'ok'}
  <div class="alert alert-success mb-0">
    {result.message}
  </div>
{:else if result.state === 'fail'}
  <div class="alert alert-danger mb-0">
    <strong>{result.title}.</strong>
    {result.detail}
  </div>
{/if}
