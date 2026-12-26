<script lang="ts">
  import { isCrossOrigin, type UrlCheck } from '../../lib/connection/baseUrl';

  interface Props {
    value: string;
    check: UrlCheck;
    pageOrigin: string;
  }

  let { value = $bindable(), check, pageOrigin }: Props = $props();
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
  <small class="form-text">
    Leave empty to send requests to <code>/api</code> on this page’s origin. For another origin,
    enter its address, for example <code>http://127.0.0.1:8088</code>.
  </small>
  {#if check.ok && isCrossOrigin(check.value, pageOrigin)}
    <div class="alert alert-info mt-2 mb-0 small">
      Cross-origin backend. It must allow requests from <code>{pageOrigin}</code>, and if this page
      has a Content-Security-Policy, its <code>connect-src</code> must allow
      <code>{new URL(check.value).origin}</code>.
    </div>
  {/if}
</div>
