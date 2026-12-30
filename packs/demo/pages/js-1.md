## المتغيّرات والثوابت

في JavaScript الحديثة نستخدم `const` للقيم التي لا تُعاد نسبتها، و`let` للقيم المتغيّرة. أما `var` فبقيت للتوافق مع الكود القديم فقط ولها قواعد نطاق مربكة.

```js
const appName = "نبراس";
let attempts = 0;
attempts += 1;
```

## الدوال

الدالة تأخذ مدخلات وتعيد مخرجات. السهمية `=>` صيغة مختصرة للدوال، و`return` تُنهي تنفيذ الدالة وتعيد القيمة.

```js
function add(a, b) {
  return a + b;
}

const square = (n) => n * n;
```

:::tip
اجعل كل دالة مسؤولة عن مهمة واحدة صغيرة. يسهل عليك اختبارها في Node وإعادة استخدامها في الواجهة.
:::

:::en
JavaScript is dynamically typed: a variable can hold a number in one line and a string in the next. Prefer clear names over short ones.
:::
