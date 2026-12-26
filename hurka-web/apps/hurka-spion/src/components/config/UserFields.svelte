<script lang="ts">
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import type { UserField } from '../../lib/config/config';
  import type { ConfigForm } from '../../lib/config/configFile';
  import SecretGenerator from './SecretGenerator.svelte';

  interface Props {
    users: ConfigForm['users'];
    errorAt: (index: number, field: UserField) => string | undefined;
    onChange: (index: number, field: UserField, value: string) => void;
    onAdd: () => void;
    onRemove: (index: number) => void;
  }

  let { users, errorAt, onChange, onAdd, onRemove }: Props = $props();
  let removals = $state(0);

  const remove = (index: number) => {
    removals++;
    onRemove(index);
  };
</script>

<div class="vstack gap-2">
  <div>
    <h4 class="h6 mb-1">Users</h4>
    <div class="form-text m-0">
      For Basic authentication. With at least one user or token, everyone has to log in.
    </div>
  </div>
  {#if users}
    {#each users as user, i}
      <div class="vstack gap-2 p-3 bg-body">
        {#if user}
          <TextField
            label="Name"
            value={user.name}
            error={errorAt(i, 'name')}
            onChange={(value) => onChange(i, 'name', value)}
          />
          <TextField
            label="bcrypt hash of the password"
            help="Generate it below, or enter the part after the colon from: htpasswd -nBC 10 USER"
            value={user.password_bcrypt}
            error={errorAt(i, 'password_bcrypt')}
            onChange={(value) => onChange(i, 'password_bcrypt', value.trim())}
          />
          {#key removals}
            <SecretGenerator
              kind="password"
              onHash={(hash) => onChange(i, 'password_bcrypt', hash)}
            />
          {/key}
        {:else}
          <p class="m-0">Edit this user in the YAML text.</p>
        {/if}
        <button
          type="button"
          class="btn btn-sm btn-outline-danger align-self-start"
          aria-label="Remove user {i + 1}"
          onclick={() => remove(i)}
        >
          Remove
        </button>
      </div>
    {/each}
    <button type="button" class="btn btn-sm btn-outline-secondary align-self-start" onclick={onAdd}>
      Add user
    </button>
  {:else}
    <p class="m-0">Make <code>users</code> a list in the YAML text to edit it here.</p>
  {/if}
</div>
