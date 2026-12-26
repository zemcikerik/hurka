<script lang="ts">
  interface Props {
    label: string;
    checked: boolean;
    help?: string;
    error?: string;
  }

  let { label, checked = $bindable(), help, error }: Props = $props();
  const id = $props.id();
</script>

<div>
  <div class="form-check form-switch">
    <input
      {id}
      type="checkbox"
      class={['form-check-input', error !== undefined && 'is-invalid']}
      bind:checked
    />
    <label class="form-check-label" for={id}>{label}</label>
  </div>
  {#if error ?? help}
    <div class={[error ? 'invalid-feedback d-block' : 'form-text']}>{error ?? help}</div>
  {/if}
</div>
