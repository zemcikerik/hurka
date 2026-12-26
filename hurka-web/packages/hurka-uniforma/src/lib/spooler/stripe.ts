const STRIPES = ['yellow', 'blue', 'magenta', 'violet', 'green', 'red'] as const;

export const stripeOf = (index: number) => `var(--hk-${STRIPES.at(index % STRIPES.length)})`;
