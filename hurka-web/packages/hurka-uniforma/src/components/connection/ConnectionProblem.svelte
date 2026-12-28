<script lang="ts">
  import guard from '../../assets/guard.png';
  import spooler from '../../assets/spooler.png';
  import { isUnauthorized } from '../../lib/api/apiError';
  import { getConnection } from '../../state/connection/connection.svelte';

  interface Props {
    error: unknown;
    onOpenSettings: () => void;
    onRetry: () => void;
  }

  let { error, onOpenSettings, onRetry }: Props = $props();

  const connection = getConnection();
  const { title, detail } = $derived(connection.explainError(error));
  const unauthorized = $derived(isUnauthorized(error));
</script>

<div
  class={[
    'alert d-flex align-items-center gap-3 mb-0',
    unauthorized ? 'alert-warning' : 'alert-danger',
  ]}
>
  <img class="flex-shrink-0" src={unauthorized ? guard : spooler} width="80" height="80" />
  <div>
    <h2 class="alert-heading h6 mb-1">{title}</h2>
    <p class="mb-2 small">{detail}</p>
    <div class="d-flex flex-wrap gap-2">
      {#if connection.configurable}
        <button
          type="button"
          class={['btn btn-sm', unauthorized ? 'btn-primary' : 'btn-outline-secondary']}
          onclick={onOpenSettings}
        >
          {unauthorized ? 'Enter credentials' : 'Connection settings'}
        </button>
      {/if}
      <button type="button" class="btn btn-sm btn-link" onclick={onRetry}>Try again</button>
    </div>
  </div>
</div>
