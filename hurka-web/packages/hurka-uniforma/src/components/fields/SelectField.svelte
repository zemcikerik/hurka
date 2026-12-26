<script lang="ts" generics="T extends string | number">
  interface Props {
    label: string;
    value: T;
    options: readonly { value: T; label: string }[];
    help?: string;
  }

  let { label, value = $bindable(), options, help }: Props = $props();
  const id = $props.id();
</script>

<div>
  <label class="form-label" for={id}>{label}</label>
  <select {id} class="form-select" bind:value>
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
  {#if help}<div class="form-text">{help}</div>{/if}
</div>
