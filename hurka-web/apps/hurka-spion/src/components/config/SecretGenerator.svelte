<script lang="ts">
  import { onDestroy } from 'svelte';
  import { errorMessage } from 'hurka-uniforma/lib/util/errorMessage';
  import { getNotifications } from 'hurka-uniforma/state/notifications';
  import {
    hashSecret,
    passwordProblem,
    randomSecret,
    type SecretKind,
  } from '../../lib/config/secret';

  interface Props {
    kind: SecretKind;
    onHash: (hash: string) => void;
  }

  let { kind, onHash }: Props = $props();
  const id = $props.id();
  const notifications = getNotifications();

  let secret = $state<string | null>(null);
  let hashing = $state(false);
  let used = $state(false);
  let destroyed = false;
  onDestroy(() => (destroyed = true));

  const problem = $derived(
    kind === 'password' && secret !== null ? passwordProblem(secret) : undefined,
  );

  const change = (next: string | null) => {
    secret = next;
    used = false;
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secret ?? '');
      notifications.notify('success', `Copied the ${kind}`);
    } catch {
      notifications.notify('danger', 'Could not copy', `Select the ${kind} and copy it by hand.`);
    }
  };

  const useHash = async () => {
    if (secret === null) {
      return;
    }
    hashing = true;
    try {
      const hash = await hashSecret(kind, secret);
      if (!destroyed) {
        onHash(hash);
        used = true;
      }
    } catch (err) {
      notifications.notify('danger', 'Could not create the hash', errorMessage(err));
    } finally {
      hashing = false;
    }
  };
</script>

{#if secret === null}
  <button
    type="button"
    class="btn btn-sm btn-outline-secondary align-self-start"
    onclick={() => change(randomSecret())}
  >
    Generate {kind}
  </button>
{:else}
  <div class="vstack gap-2 border-start border-3 ps-3">
    <div>
      <label class="form-label" for={id}>New {kind}</label>
      <div class="input-group input-group-sm">
        <input
          {id}
          class={['form-control font-monospace', problem !== undefined && 'is-invalid']}
          autocapitalize="off"
          autocomplete="off"
          spellcheck="false"
          readonly={kind === 'token'}
          disabled={hashing}
          bind:value={() => secret ?? '', change}
        />
        <button
          type="button"
          class="btn btn-outline-secondary"
          disabled={hashing}
          onclick={() => change(randomSecret())}
        >
          Random
        </button>
        <button type="button" class="btn btn-outline-secondary" onclick={copy}>Copy</button>
      </div>
      <div class={[problem ? 'invalid-feedback d-block' : 'form-text']} role="status">
        {#if problem}
          {problem}
        {:else if used}
          The hash is filled in. Copy the {kind} now, as it is not saved anywhere.
        {:else if kind === 'password'}
          Keep the random one, or enter your own. A short or reused one can be guessed from its
          hash.
        {:else}
          Only its hash is added to the configuration.
        {/if}
      </div>
    </div>
    <div class="d-flex gap-2">
      {#if used}
        <button type="button" class="btn btn-sm btn-primary" onclick={() => change(null)}>
          Done
        </button>
      {:else}
        <button
          type="button"
          class="btn btn-sm btn-primary"
          disabled={hashing || problem !== undefined}
          onclick={useHash}
        >
          {hashing ? 'Creating hash…' : `Use this ${kind}`}
        </button>
        <button
          type="button"
          class="btn btn-sm btn-link"
          disabled={hashing}
          onclick={() => change(null)}
        >
          Cancel
        </button>
      {/if}
    </div>
  </div>
{/if}
