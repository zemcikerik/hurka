<script lang="ts">
  import { plural } from 'hurka-uniforma/lib/util/format';
  import type { Problem } from '../../lib/yaml/problem';

  interface Props {
    problems: Problem[];
    onShowLine: (line: number) => void;
  }

  let { problems, onShowLine }: Props = $props();
</script>

<section class="hk-panel sp-problems">
  <p
    class={['fw-bold m-0', problems.length > 0 ? 'text-danger-emphasis' : 'text-success-emphasis']}
  >
    {problems.length > 0
      ? `Tlačič would not start: ${plural(problems.length, 'problem', 'problems')}.`
      : 'Tlačič accepts this configuration.'}
  </p>
  {#if problems.length > 0}
    <ul class="list-unstyled small mt-2 mb-0">
      {#each problems as { line, message }}
        <li>
          {#if line !== null}
            <button
              type="button"
              class="btn btn-sm btn-link p-0 align-baseline"
              onclick={() => onShowLine(line)}
            >
              Line {line}
            </button>
          {/if}
          {message}
        </li>
      {/each}
    </ul>
  {/if}
</section>
