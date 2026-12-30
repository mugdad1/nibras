## Measuring growth

Big-O describes how running time or memory grows as the input size **n** increases.

- **O(1)** — constant: the same work for any input.
- **O(log n)** — logarithmic: binary search is the classic example.
- **O(n)** — linear: one pass over the input.
- **O(n²)** — quadratic: nested loops over the same input.

:::tip
Ignore constants and lower-order terms: `2n + 5` is O(n).
:::
