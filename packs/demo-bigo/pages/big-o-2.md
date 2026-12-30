## Reading code for Big-O

Look at how many times the work repeats as `n` grows.

```js
function sum(nums) {
  let total = 0
  for (const value of nums) total += value
  return total
}
```

The loop touches every element once, so `sum` is O(n).

:::en
Binary search on a sorted array is O(log n) because each step halves the remaining range.
:::

:::ar
ملاحظة عربية قصيرة: اتجاه هذه الصفحة إنجليزي (LTR) بينما تبقى واجهة نبراس مستقلة.
:::
