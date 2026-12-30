## نموذج الصندوق

كل عنصر في CSS صندوق يتكوّن من أربع طبقات من الداخل إلى الخارج:

- المحتوى `content`
- الحشوة `padding`
- الإطار `border`
- الهامش `margin`

افتراضيًا يُحسب عرض العنصر بالجمع: `content + padding + border`. استخدام `box-sizing: border-box` يجعل العرض المحدّد يشمل الحشوة والإطار، وهو الأسهل للتخطيط.

```css
* {
  box-sizing: border-box;
}

.box {
  inline-size: 320px;
  padding-inline: 20px;
  border: 1px solid #504945;
}
```

## التخطيط بالـ Flexbox وGrid

`display: flex` يرتّب الأبناء في صف أو عمود ويتيح المحاذاة والتوزيع. `display: grid` يبني شبكة بصفوف وأعمدة محدّدة.

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}
```

:::tip
`auto-fit` مع `minmax` يجعل الشبكة متجاوبة تلقائيًا: كلما ضاقت الشاشة قلّ عدد الأعمدة دون كتابة استعلامات وسائط.
:::
