<script lang="ts">
  import TextField from 'hurka-uniforma/components/fields/TextField';
  import type { UserField } from '../../lib/config/config';
  import type { ConfigForm } from '../../lib/config/configFile';
  import ListFields from './ListFields.svelte';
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

<ListFields
  field="users"
  title="Users"
  itemLabel="user"
  help="For Basic authentication. With at least one user or token, everyone has to log in."
  items={users}
  {onAdd}
  onRemove={remove}
>
  {#snippet entry(user, i)}
    {#if user}
      <TextField
        label="Name"
        value={user.name}
        error={errorAt(i, 'name')}
        onChange={(value) => onChange(i, 'name', value)}
      />
      <TextField
        label="bcrypt hash of the password"
        value={user.password_bcrypt}
        error={errorAt(i, 'password_bcrypt')}
        onChange={(value) => onChange(i, 'password_bcrypt', value.trim())}
      />
      {#key removals}
        <SecretGenerator kind="password" onHash={(hash) => onChange(i, 'password_bcrypt', hash)} />
      {/key}
    {:else}
      <p class="m-0">Edit this user in the YAML text.</p>
    {/if}
  {/snippet}
</ListFields>
