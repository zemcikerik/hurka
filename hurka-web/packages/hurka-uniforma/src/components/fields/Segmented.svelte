<script lang="ts" generics="T extends string">
  interface Option {
    value: T;
    label: string;
    disabled?: boolean;
  }

  interface Props {
    label?: string;
    value: T;
    options: readonly Option[];
    size?: 'sm';
  }

  let { label, value = $bindable(), options, size }: Props = $props();
  const name = $props.id();
</script>

<fieldset>
  {#if label}<legend class="form-label float-none">{label}</legend>{/if}
  <div class={['btn-group flex-wrap', size === 'sm' && 'btn-group-sm']}>
    {#each options as option (option.value)}
      <input
        id="{name}-{option.value}"
        type="radio"
        class="btn-check"
        {name}
        value={option.value}
        bind:group={value}
        disabled={option.disabled}
      />
      <label class="btn btn-outline-secondary" for="{name}-{option.value}">
        {option.label}
      </label>
    {/each}
  </div>
</fieldset>
