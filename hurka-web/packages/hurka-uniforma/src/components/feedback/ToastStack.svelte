<script lang="ts">
  import { getNotifications } from '../../state/notifications.svelte';

  const notifications = getNotifications();
</script>

<div class="toast-container position-fixed bottom-0 end-0 p-3">
  {#each notifications.toasts as { id, tone, title, body } (id)}
    <div class="toast show">
      <div class="toast-header text-body-emphasis">
        <span class="hk-dot text-{tone}-emphasis"></span>
        <strong class="me-auto">{title}</strong>
        <button type="button" class="btn-close" onclick={() => notifications.dismiss(id)}></button>
      </div>
      {#if body}<div class="toast-body pt-0">{body}</div>{/if}
    </div>
  {/each}
</div>
