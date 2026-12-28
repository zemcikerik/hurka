<script lang="ts">
  import type { UrlCheck } from '../../lib/connection/baseUrl';

  interface Props {
    value: string;
    check: UrlCheck;
  }

  let { value = $bindable(), check }: Props = $props();
  const id = $props.id();
</script>

<div class="mb-4">
  <label class="form-label" for={id}>Backend URL</label>
  <input
    {id}
    type="url"
    class={['form-control', !check.ok && 'is-invalid']}
    inputmode="url"
    autocomplete="url"
    spellcheck="false"
    placeholder="Same origin as this page"
    bind:value
  />
  <div class="invalid-feedback">{check.ok ? '' : check.error}</div>
</div>
