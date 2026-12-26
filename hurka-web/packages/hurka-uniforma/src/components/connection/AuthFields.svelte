<script lang="ts">
  import type { AuthType, ConnectionDraft } from '../../lib/connection/connectionDraft';
  import Segmented from '../fields/Segmented.svelte';

  interface Props {
    draft: ConnectionDraft;
    error: string | null;
  }

  let { draft = $bindable(), error }: Props = $props();
  const id = $props.id();

  const AUTH_TYPES: { value: AuthType; label: string }[] = [
    { value: 'none', label: 'None' },
    { value: 'basic', label: 'Basic' },
    { value: 'bearer', label: 'Bearer token' },
  ];
</script>

<div class="mb-4">
  <Segmented label="Authentication" options={AUTH_TYPES} bind:value={draft.authType} />

  {#if draft.authType === 'basic'}
    <div class="row g-3 mt-1">
      <div class="col-sm-6">
        <label class="form-label" for="{id}-user">Username</label>
        <input
          id="{id}-user"
          class={['form-control', error !== null && draft.username === '' && 'is-invalid']}
          autocomplete="username"
          spellcheck="false"
          bind:value={draft.username}
        />
      </div>
      <div class="col-sm-6">
        <label class="form-label" for="{id}-pass">Password</label>
        <input
          id="{id}-pass"
          type="password"
          class="form-control"
          autocomplete="current-password"
          bind:value={draft.password}
        />
      </div>
    </div>
  {:else if draft.authType === 'bearer'}
    <div class="mt-3">
      <label class="form-label" for="{id}-token">Token</label>
      <input
        id="{id}-token"
        type="password"
        class="form-control"
        autocomplete="off"
        spellcheck="false"
        bind:value={draft.token}
      />
      <small class="form-text">Sent as <code>Authorization: Bearer …</code></small>
    </div>
  {/if}
  {#if error}
    <div class="invalid-feedback d-block">{error}</div>
  {/if}
</div>
