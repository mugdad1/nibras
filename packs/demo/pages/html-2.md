## الروابط والقوائم

الرابط `<a>` يحتاج إلى السمة `href` لتحديد الوجهة. أما القوائم فإمّا غير مرتّبة `<ul>` أو مرتّبة `<ol>`، وداخل كل منها عناصر `<li>`.

```html
<a href="https://example.com" target="_blank" rel="noopener">زيارة الموقع</a>

<ul>
  <li>العنصر الأول</li>
  <li>العنصر الثاني</li>
</ul>
```

## النماذج (Forms)

النموذج `<form>` يجمع حقول الإدخال ويرسلها إلى الخادم. لكل حقل `name` يُستخدم كمفتاح عند الإرسال، و`label` مرتبط به عبر `for` ليساعد قارئات الشاشة.

```html
<form action="/search" method="get">
  <label for="q">ابحث:</label>
  <input id="q" name="q" type="search">
  <button type="submit">إرسال</button>
</form>
```

:::tip
استخدم `type="email"` أو `type="number"` بدل `type="text"` حيث يناسب ذلك؛ يحصل المستخدم على تحقّق مجاني من المتصفح ولوحة مفاتيح مناسبة على الهاتف.
:::
