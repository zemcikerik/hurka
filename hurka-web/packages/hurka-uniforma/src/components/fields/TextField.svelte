<script lang="ts">
  interface Props {
    label: string;
    value: string;
    error?: string;
    help?: string;
    numeric?: boolean;
    suggestions?: readonly string[];
    onChange: (value: string) => void;
  }

  let { label, value, error, help, numeric = false, suggestions, onChange }: Props = $props();
  const id = $props.id();
</script>

<div>
  <label class="form-label" for={id}>{label}</label>
  <input
    {id}
    class={['form-control form-control-sm', error !== undefined && 'is-invalid']}
    inputmode={numeric ? 'numeric' : 'text'}
    autocapitalize="off"
    autocomplete="off"
    spellcheck="false"
    list={suggestions && `${id}-list`}
    bind:value={() => value, onChange}
  />
  {#if suggestions}
    <datalist id="{id}-list">
      {#each suggestions as suggestion (suggestion)}<option value={suggestion}></option>{/each}
    </datalist>
  {/if}
  <div class={[error ? 'invalid-feedback d-block' : 'form-text']}>
    {error ?? help}
  </div>
</div>
