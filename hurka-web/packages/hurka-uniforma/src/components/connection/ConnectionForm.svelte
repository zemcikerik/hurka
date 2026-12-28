<script lang="ts">
  import guard from '../../assets/guard.png';
  import spooler from '../../assets/spooler.png';
  import { validateAuth } from '../../lib/connection/auth';
  import { validateBaseUrl } from '../../lib/connection/baseUrl';
  import { draftAuth, toDraft } from '../../lib/connection/connectionDraft';
  import { insecureCredentialWarning } from '../../lib/connection/credentialWarning';
  import { DEFAULT_SETTINGS } from '../../lib/connection/settings';
  import { getConnection } from '../../state/connection/connection.svelte';
  import { ConnectionTest } from '../../state/connection/connectionTest.svelte';
  import { getNotifications } from '../../state/notifications.svelte';
  import AuthFields from './AuthFields.svelte';
  import BackendUrlField from './BackendUrlField.svelte';
  import ConnectionTestStatus from './ConnectionTestStatus.svelte';
  import CredentialStorage from './CredentialStorage.svelte';

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  const connection = getConnection();
  const notifications = getNotifications();
  const { pageOrigin } = connection;
  const test = new ConnectionTest();

  let draft = $state(toDraft(connection.settings));
  let submitted = $state(false);

  const url = $derived(validateBaseUrl(draft.baseUrl));
  const baseUrl = $derived(url.ok ? url.value : '');
  const auth = $derived(draftAuth(draft));
  const authError = $derived(validateAuth(auth));
  const valid = $derived(url.ok && authError === null);
  const insecureWarning = $derived(insecureCredentialWarning({ baseUrl, auth }, pageOrigin));

  const runTest = () => {
    submitted = true;
    if (valid) {
      void test.run(baseUrl, auth);
    }
  };

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    submitted = true;
    if (!valid) {
      return;
    }
    connection.update({ baseUrl, auth, storage: draft.storage });
    notifications.notify('info', 'Connection settings saved');
    onClose();
  };

  const forget = () => {
    connection.forget();
    draft = toDraft(DEFAULT_SETTINGS);
    test.reset();
    submitted = false;
    notifications.notify('info', 'Saved connection settings removed from this browser');
  };
</script>

<form novalidate class="modal-content" onsubmit={save} oninput={() => test.reset()}>
  <div class="modal-header">
    <img class="me-2 my-n2" src={spooler} width="44" height="44" />
    <div class="modal-title h4">Connection</div>
    <button type="button" class="btn-close" onclick={onClose}></button>
  </div>
  <div class="modal-body">
    <BackendUrlField check={url} {pageOrigin} bind:value={draft.baseUrl} />

    <AuthFields error={submitted ? authError : null} bind:draft />

    {#if draft.authType !== 'none'}
      <CredentialStorage bind:storage={draft.storage} />
    {/if}

    {#if insecureWarning}
      <div class="alert alert-warning small">
        <strong>Not encrypted.</strong>
        {insecureWarning}
      </div>
    {/if}

    <div class="d-flex align-items-center gap-3 p-3 bg-body small">
      <img class="flex-shrink-0" src={guard} width="64" height="64" />
      <div>
        Credentials are stored in this browser
        {draft.storage === 'local' ? 'until you remove them' : 'for this tab'}. Scripts on this
        origin, browser extensions and anyone using this browser profile can read them. Use a
        dedicated token, and HTTPS for Basic or Bearer anywhere except localhost.
      </div>
    </div>

    <div class="mt-4">
      <ConnectionTestStatus result={test.result} />
    </div>
  </div>
  <div class="modal-footer justify-content-between">
    <button type="button" class="btn btn-link text-body-secondary px-0" onclick={forget}>
      Forget saved settings
    </button>
    <div class="d-flex gap-2 ms-auto">
      <button
        type="button"
        class="btn btn-outline-secondary"
        onclick={runTest}
        disabled={test.result.state === 'running'}
      >
        Test connection
      </button>
      <button type="submit" class="btn btn-primary" disabled={submitted && !valid}>Save</button>
    </div>
  </div>
</form>
