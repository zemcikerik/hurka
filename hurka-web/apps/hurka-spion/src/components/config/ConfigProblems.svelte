<script lang="ts">
  import { plural } from 'hurka-uniforma/lib/util/format';
  import type { Problem } from '../../lib/yaml/problem';

  interface Props {
    problems: Problem[];
    warnings: Problem[];
    onShowLine: (line: number) => void;
  }

  let { problems, warnings, onShowLine }: Props = $props();

  const summary = $derived.by(() => {
    if (problems.length > 0) {
      return {
        text: `Tlačič would not start: ${plural(problems.length, 'problem', 'problems')}.`,
        color: 'text-danger-emphasis',
      };
    }
    if (warnings.length > 0) {
      return {
        text: `Tlačič may not start: ${plural(warnings.length, 'warning', 'warnings')}.`,
        color: 'text-warning-emphasis',
      };
    }
    return { text: 'Tlačič accepts this configuration.', color: 'text-success-emphasis' };
  });
  const listed = $derived([...problems, ...warnings]);
</script>

<section class="hk-panel sp-problems">
  <p class={['fw-bold m-0', summary.color]}>{summary.text}</p>
  {#if listed.length > 0}
    <ul class="list-unstyled small mt-2 mb-0">
      {#each listed as { line, message }}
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
