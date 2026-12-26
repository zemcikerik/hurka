<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  interface Fact {
    term: string;
    value: string;
    minor?: boolean;
  }

  interface Props extends HTMLAttributes<HTMLDListElement> {
    facts: readonly Fact[];
  }

  let { facts, class: className, ...rest }: Props = $props();
</script>

<dl class={['hk-facts mb-0', className]} {...rest}>
  {#each facts as { term, value, minor } (term)}
    <div class={[minor && 'd-none d-sm-block']}>
      <dt>{term}</dt>
      <dd>{value}</dd>
    </div>
  {/each}
</dl>
