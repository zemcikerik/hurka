<script lang="ts">
  import SelectField from 'hurka-uniforma/components/fields/SelectField';
  import { ERROR_CORRECTIONS } from '../../lib/code/qrCode';
  import type { QrCodeJob } from '../../state/content/qrCodeJob.svelte';
  import CodeLayoutControls from './CodeLayoutControls.svelte';

  let { job }: { job: QrCodeJob } = $props();
  const id = $props.id();

  const { state: qrCode } = $derived(job);
</script>

<div class="vstack gap-3">
  <div>
    <label class="form-label" for={id}>Text or link</label>
    <textarea
      {id}
      class="form-control font-monospace"
      rows="5"
      spellcheck="false"
      bind:value={qrCode.content}
    ></textarea>
  </div>
  <SelectField
    label="Error correction"
    options={ERROR_CORRECTIONS}
    help="How much of the code can be damaged. Higher makes the code larger."
    bind:value={qrCode.errorCorrection}
  />
  <CodeLayoutControls {job} widthLabel="Module size" />
</div>
