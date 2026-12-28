<script lang="ts">
  import type { Snippet } from 'svelte';
  import Barcode from '@lucide/svelte/icons/barcode';
  import FileText from '@lucide/svelte/icons/file-text';
  import ImageIcon from '@lucide/svelte/icons/image';
  import QrCode from '@lucide/svelte/icons/qr-code';
  import TextAlignStart from '@lucide/svelte/icons/text-align-start';
  import Tabs from 'hurka-uniforma/components/layout/Tabs';
  import type { ContentKind } from '../../lib/contentKind';

  interface Props {
    kind: ContentKind;
    onChange: (kind: ContentKind) => void;
    children: Snippet;
  }

  let { kind, onChange, children }: Props = $props();

  const TABS = [
    { value: 'text', label: 'Text', icon: TextAlignStart },
    { value: 'image', label: 'Image', icon: ImageIcon },
    { value: 'markdown', label: 'Markdown', icon: FileText },
    { value: 'barcode', label: 'Barcode', icon: Barcode },
    { value: 'qrcode', label: 'QR code', icon: QrCode },
  ] as const;
</script>

<Tabs options={TABS} bind:value={() => kind, onChange} />
<div class="hk-panel vstack gap-4">
  {@render children()}
</div>
