<script lang="ts" generics="T extends string | number">
  interface Props {
    label: string;
    value: T;
    options: readonly { value: T; label: string }[];
    help?: string;
    error?: string;
  }

  let { label, value = $bindable(), options, help, error }: Props = $props();
  const id = $props.id();
</script>

<div>
  <label class="form-label" for={id}>{label}</label>
  <select {id} class={['form-select', error !== undefined && 'is-invalid']} bind:value>
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
  {#if error ?? help}
    <div class={[error ? 'invalid-feedback d-block' : 'form-text']}>{error ?? help}</div>
  {/if}
</div>
