<script lang="ts">
  interface Props {
    html: string;
    dots: number;
    element?: HTMLElement | null;
  }

  let { html, dots, element = $bindable() }: Props = $props();

  const WIDE_DOTS = 512;
</script>

<div bind:this={element} class={['receipt-md', dots >= WIDE_DOTS && 'is-wide']} style:--dots={dots}>
  {@html html}
</div>
