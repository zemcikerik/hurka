<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  interface Fact {
    term: string;
    value: string;
  }

  interface Props extends HTMLAttributes<HTMLDListElement> {
    facts: readonly Fact[];
  }

  let { facts, class: className, ...rest }: Props = $props();
</script>

<dl class={['hk-facts mb-0', className]} {...rest}>
  {#each facts as { term, value } (term)}
    <div>
      <dt>{term}</dt>
      <dd>{value}</dd>
    </div>
  {/each}
</dl>
