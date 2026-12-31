// Tiny UI translation layer. Arabic is the default; English switches both the
// interface strings and the document direction. Content packs keep their own
// language and direction (pack.dir) independently of the interface language.

export const LANGS = ['ar', 'en']

const STRINGS = {
  ar: {
    'common.home': 'الرئيسية',
    'common.cancel': 'إلغاء',
    'common.confirm': 'تأكيد',
    'common.summary': 'الملخص',
    'common.quiz': 'اختبار',
    'common.resume': 'متابعة',
    'common.all': 'الكل',
    'common.prev': 'السابق',
    'common.next': 'التالي',
    'common.restart': 'إعادة البدء',

    'a11y.skip': 'تخطَّ إلى المحتوى',
    'app.loading': 'جارٍ تجهيز نبراس…',
    'app.noscript': 'نبراس يحتاج إلى JavaScript ليعمل. فعّله ثم أعد تحميل الصفحة.',

    'brand.name': 'نبراس',
    'brand.homeAria': 'نبراس — الصفحة الرئيسية',
    'brand.sub': 'NIBRAS · STUDY ENGINE',

    'count.questionZero': '{count} سؤال',
    'count.questionOne': 'سؤال واحد',
    'count.questionTwo': 'سؤالان',
    'count.questionFew': '{count} أسئلة',
    'count.questionMany': '{count} سؤالًا',

    'nav.main': 'التنقل الرئيسي',
    'nav.subject': 'المادة',
    'nav.chapters': 'الشابترات',
    'nav.train': 'تدريب مخصص',
    'nav.final': 'الاختبار الشامل',
    'nav.settings': 'الإعدادات والبيانات',
    'nav.theme': 'تبديل المظهر',
    'nav.lang': 'تبديل اللغة',
    'nav.pending': 'اختبار غير مكتمل',

    'footer.savedPersistent': 'يُحفظ تقدّمك في هذا المتصفح فقط — بلا حساب وبلا تتبّع.',
    'footer.savedSession': 'الحفظ الدائم غير متاح هنا؛ يستمر تقدّمك ما دامت الصفحة مفتوحة.',
    'footer.settings': 'البيانات والإعدادات',

    'kind.M': 'اختيار من متعدد',
    'kind.S': 'شورت أنسر · اختياري',
    'kind.C': 'إكمال الكود · كتابة',
    'kindShort.M': 'اختيار',
    'kindShort.S': 'شورت',
    'kindShort.C': 'كود',

    'run.exam': 'الاختبار الشامل',
    'run.custom': 'تدريب مخصص',
    'run.wrong': 'مراجعة الأخطاء',
    'run.quiz': 'اختبار',

    'home.resumeMeta': 'أجبت عن {answered} من {total} سؤالًا',
    'home.continueExam': 'متابعة الاختبار',
    'home.filterAll': 'الكل',
    'home.searchPlaceholder': 'ابحث عن موضوع أو كلمة',
    'home.searchAria': 'ابحث عن موضوع أو صفحة',
    'home.groupFilterAria': 'التصنيف',
    'home.bestScore': 'أفضل نتيجة {score}%',
    'home.groupMeta': '{shown} من {total} · {other}',
    'home.blank': 'ما وجدنا موضوعًا مطابقًا. جرّب كلمة أقصر أو غيّر التصنيف.',
    'home.note': 'ابدأ بقراءة ملخص قصير، ثم اختبر نفسك. كل شابتر مستقل ويمكنك العودة لتقدّمك في أي وقت.',
    'home.finalTitle': 'الاختبار الشامل',
    'home.finalDesc': '{count} موزّعة على {topics} شابتر. راجع نتيجتك وشرح كل إجابة بعد التسليم.',
    'home.startFinal': 'ابدأ الاختبار الشامل',
    'home.resumeFinal': 'متابعة الاختبار الشامل',
    'home.quickTitle': 'تدريب سريع',
    'home.quickC': 'إكمال الكود',
    'home.quickS': 'الشورت أنسر',
    'home.quickM': 'الاختيار من متعدد',
    'home.quickCNote': '{count} تحديًا كتابيًا',
    'home.quickSNote': '{count} سؤالًا بالاختيارات',
    'home.quickMNote': '{count} سؤالًا مباشرًا',
    'home.progressTitle': 'تقدّمك في الشابترات',
    'home.progressMeta': '{completed} / {total}',
    'home.progressNote': 'الشابترات التي سلّمت اختبارها',
    'home.continueReading': 'متابعة القراءة · ص {pg}',
    'home.finishSummary': 'أكمل الملخص · ص {pg}',
    'home.chapterQuiz': 'اختبار الشابتر',
    'home.resumeQuiz': 'متابعة الاختبار',

    'reader.chapters': 'الشابترات',
    'reader.backToResult': 'العودة للنتيجة',
    'reader.backToQuiz': 'العودة للاختبار',
    'reader.pageOf': 'الملخص ص {pg} من {total}',
    'reader.prev': 'السابق',
    'reader.next': 'الصفحة التالية',
    'reader.nextChapter': 'الشابتر التالي',
    'reader.navPageOf': 'ص {pg} من {total}',
    'reader.notFound': 'هذه الصفحة غير موجودة في الحزمة.',

    'train.title': 'تدريب مخصص',
    'train.subtitle': 'حدّد التصنيف ونوع السؤال وحجم المحاولة. تقدر تتحقق من الإجابة بعد كل سؤال.',
    'train.content': 'المحتوى',
    'train.questions': 'الأسئلة',
    'train.count': 'عدد الأسئلة',
    'train.allGroups': 'كل التصنيفات',
    'train.mixed': 'مزيج',
    'train.allN': 'الكل ({count})',
    'train.note': 'تكتب فقط الأجزاء الناقصة من الكود. الشورت أنسر له أربعة خيارات ويظهر نموذج الإجابة عند التصحيح.',
    'train.start': 'ابدأ التدريب · {size}',
    'train.lastResult': 'آخر نتيجة',

    'final.title': 'الاختبار الشامل',
    'final.subtitle': 'اختبار موزّع على {topics} شابتر. تظهر النتيجة وشرح كل إجابة بعد التسليم.',
    'final.chapters': '{count} شابتر',
    'final.descM': 'أسئلة مفاهيم وقراءة كود مباشرة',
    'final.descS': 'اختر الجملة الأدق لكل سؤال',
    'final.descC': 'أكمل فراغات الكود كتابةً',
    'final.rules': 'لكل سؤال نقطة واحدة. أكمل كل فراغات الكود لتحصل على نقطته. تقدر ترجع للسابق وتغيّر إجاباتك قبل التسليم أو تعيد المحاولة في أي وقت.',
    'final.note': 'يتكوّن الاختبار تلقائيًا من الأسئلة المتاحة في الحزمة؛ لا توجد أعداد ثابتة مكتوبة في الكود.',
    'final.start': 'ابدأ الاختبار',
    'final.resume': 'متابعة الاختبار',
    'final.lastResult': 'النتيجة السابقة',
    'final.restart': 'إعادة الاختبار',

    'settings.title': 'البيانات والإعدادات',
    'settings.subtitle': 'كل شيء محلي في هذا المتصفح. صدّر تقدّمك كملف JSON إذا أردت نقله أو الاحتفاظ بنسخة.',
    'settings.appearance': 'المظهر',
    'settings.language': 'اللغة',
    'theme.dark': 'Gruvbox داكن',
    'theme.darkNote': 'مريح للعين في الإضاءة المنخفضة',
    'theme.light': 'Gruvbox فاتح',
    'theme.lightNote': 'واضح للاستخدام النهاري',
    'lang.arLabel': 'العربية',
    'lang.arNote': 'الواجهة عربية بالكامل مع اتجاه من اليمين لليسار',
    'lang.enLabel': 'English',
    'lang.enNote': 'English interface with left-to-right layout',
    'settings.progress': 'تقدّمك',
    'settings.attempts': 'محاولات محفوظة',
    'settings.pagesRead': 'صفحات مقروءة',
    'settings.tracked': 'أسئلة متتبَّعة',
    'settings.completed': 'شابترات مكتملة',
    'settings.storageOn': 'الحفظ المحلي مفعّل في هذا المتصفح.',
    'settings.storageOff': 'الحفظ الدائم غير متاح؛ التقدّم مؤقت في هذه الجلسة.',
    'settings.export': 'تصدير التقدّم',
    'settings.import': 'استيراد التقدّم',
    'settings.clear': 'مسح التقدّم',
    'settings.pack': 'الحزمة الحالية',
    'settings.subjects': 'المواد المتاحة',
    'settings.packLoads': 'تُحمَّل المواد من مجلد <code dir="ltr">packs/{id}/</code>.',
    'settings.packStats': '{topics} شابتر · {pages} صفحة · {questions}',

    'quiz.notFoundRun': 'لم نجد هذه المحاولة. ابدأ اختبارًا جديدًا من الصفحة الرئيسية.',
    'quiz.noQuestions': 'لا توجد أسئلة في هذه المحاولة.',
    'quiz.questionMissing': 'السؤال غير موجود في الحزمة الحالية.',
    'quiz.options': 'الخيارات',
    'quiz.questions': 'الأسئلة',
    'quiz.questionMap': 'خريطة الأسئلة',
    'quiz.reviewFilterAria': 'تصفية المراجعة',
    'quiz.questionN': 'سؤال {index}',
    'quiz.blankN': 'فراغ {index}',
    'quiz.ciHint': 'لا يهمّ حجم الأحرف في الإجابة.',
    'quiz.check': 'تحقّق من الإجابة',
    'quiz.finishPractice': 'إنهاء وعرض النتيجة',
    'quiz.submitExam': 'تسليم الاختبار',
    'quiz.backToResult': 'العودة للنتيجة',
    'quiz.correct': 'إجابة صحيحة',
    'quiz.wrong': 'إجابة غير صحيحة',
    'quiz.correctAnswer': 'الإجابة الصحيحة:',
    'quiz.yourAnswer': 'إجابتك:',
    'quiz.shortHint': 'الشورت أنسر يُصحَّح آليًا بمطابقة الخيار الصحيح.',
    'quiz.legendCorrect': 'صحيح',
    'quiz.legendWrong': 'خطأ',
    'quiz.legendPartial': 'جزئي',
    'quiz.lessonBadge': 'الدرس · ص {pg}',
    'quiz.summaryBadge': 'الملخص · ص {pg}',
    'quiz.meta': 'أجبت عن {answered} من {total} · {points} صحيحة · {wrong} خاطئة',
    'quiz.retryWrong': 'تدرّب على الأخطاء ({count})',
    'quiz.tryAgain': 'إعادة المحاولة',
    'quiz.reviewAll': 'كل الأسئلة ({count})',
    'quiz.reviewWrong': 'الأخطاء ({count})',
    'quiz.noMistakes': 'لا توجد أخطاء في هذه المحاولة — عمل ممتاز!',
    'quiz.badgeCorrect': 'صحيحة',
    'quiz.badgeWrong': 'خاطئة',
    'quiz.blankValue': 'فراغ {index}: {value}',

    'dialog.restart.title': 'إعادة البدء؟',
    'dialog.restart.text': 'ستُستبدل المحاولة الحالية بمحاولة جديدة من أول سؤال.',
    'dialog.restart.ok': 'إعادة البدء',
    'dialog.finishExam.title': 'تسليم الاختبار؟',
    'dialog.finishExam.text': 'أجبت عن {answered} من {total}. بعد التسليم تظهر النتيجة وشرح كل إجابة.',
    'dialog.submit': 'تسليم',
    'dialog.finishPractice.title': 'إنهاء المحاولة؟',
    'dialog.finishPractice.text': 'أجبت عن {answered} من {total}. ستظهر النتيجة الآن ويمكنك مراجعة الأخطاء.',
    'dialog.finish': 'إنهاء',
    'dialog.reset.title': 'مسح كل التقدّم؟',
    'dialog.reset.text': 'ستُحذف كل المحاولات والنتائج وعلامات القراءة من هذا المتصفح. لا يمكن التراجع.',
    'dialog.reset.ok': 'مسح التقدّم',

    'app.toastExported': 'تم تصدير ملف التقدّم.',
    'app.toastImported': 'تم استيراد التقدّم بنجاح.',
    'app.toastImportPackMissing': 'تم استيراد التقدّم، لكن المادة المطلوبة غير متاحة؛ تم الإبقاء على المادة الحالية.',
    'app.toastCleared': 'تم مسح التقدّم.',
    'app.toastImportFailed': 'تعذّر استيراد الملف.',
    'app.toastNoExamQuestions': 'لا توجد أسئلة كافية للاختبار الشامل.',
    'app.toastNoCustom': 'لا توجد أسئلة مطابقة لهذا الاختيار.',
    'app.toastNoWrong': 'لا توجد أخطاء لمراجعتها.',
    'app.toastPackFailed': 'تعذّر تحميل هذه المادة.',
    'app.pageTitle': '{title} — نبراس',
    'app.defaultTitle': 'نبراس — مذاكرة أذكى، خطوة بخطوة',
    'app.notFoundPage': 'الصفحة غير موجودة.',
    'app.notFoundReader': 'هذه الصفحة غير موجودة في الحزمة.',
    'app.packErrorTitle': 'تعذّر تحميل الحزمة',
    'app.packErrorBody': 'تأكد أنك تشغّل الموقع عبر خادم محلي (وليس <code dir="ltr">file://</code>) وأن مجلد <code dir="ltr">packs/</code> موجود.',
    'app.packNotFound': 'ملف المادة غير موجود: {url}',
    'app.packFetchFailed': 'فشل جلب ملف المادة: {url} (HTTP {status})',
    'app.packBadJson': 'ملف JSON غير صالح في المادة: {url}',
    'app.packInvalid': 'بنية المادة غير صالحة. راجع docs/PACK_FORMAT.md.',
    'app.unknownError': 'خطأ غير معروف',
    'app.retry': 'إعادة المحاولة',
    'app.useDefaultPack': 'استخدم المادة الافتراضية',

    'store.badJson': 'صيغة الملف ليست JSON صالحًا.',
    'store.incompatible': 'ملف التقدّم غير متوافق مع نبراس.',
  },

  en: {
    'common.home': 'Home',
    'common.cancel': 'Cancel',
    'common.confirm': 'Confirm',
    'common.summary': 'Summary',
    'common.quiz': 'Quiz',
    'common.resume': 'Resume',
    'common.all': 'All',
    'common.prev': 'Previous',
    'common.next': 'Next',
    'common.restart': 'Restart',

    'a11y.skip': 'Skip to content',
    'app.loading': 'Preparing Nibras…',
    'app.noscript': 'Nibras needs JavaScript to run. Enable it and reload the page.',

    'brand.name': 'Nibras',
    'brand.homeAria': 'Nibras — home',
    'brand.sub': 'NIBRAS · STUDY ENGINE',

    'count.questionZero': '{count} questions',
    'count.questionOne': '{count} question',
    'count.questionTwo': '{count} questions',
    'count.questionFew': '{count} questions',
    'count.questionMany': '{count} questions',

    'nav.main': 'Main navigation',
    'nav.subject': 'Subject',
    'nav.chapters': 'Chapters',
    'nav.train': 'Custom practice',
    'nav.final': 'Final exam',
    'nav.settings': 'Settings & data',
    'nav.theme': 'Toggle theme',
    'nav.lang': 'Switch language',
    'nav.pending': 'Unfinished quiz',

    'footer.savedPersistent': 'Your progress is saved in this browser only — no account, no tracking.',
    'footer.savedSession': 'Persistent saving is unavailable here; progress lasts while this page stays open.',
    'footer.settings': 'Data & settings',

    'kind.M': 'Multiple choice',
    'kind.S': 'Short answer · options',
    'kind.C': 'Code completion · typing',
    'kindShort.M': 'MCQ',
    'kindShort.S': 'Short',
    'kindShort.C': 'Code',

    'run.exam': 'Final Exam',
    'run.custom': 'Custom Practice',
    'run.wrong': 'Mistake Review',
    'run.quiz': 'Quiz',

    'home.resumeMeta': 'Answered {answered} of {total} questions',
    'home.continueExam': 'Resume exam',
    'home.filterAll': 'All',
    'home.searchPlaceholder': 'Search topics or keywords',
    'home.searchAria': 'Search for a topic or page',
    'home.groupFilterAria': 'Filter by group',
    'home.bestScore': 'Best score {score}%',
    'home.groupMeta': '{shown} of {total} · {other}',
    'home.blank': 'No matching topics. Try a shorter word or another filter.',
    'home.note': 'Start with a short summary, then test yourself. Each chapter is independent and you can resume anytime.',
    'home.finalTitle': 'Final Exam',
    'home.finalDesc': '{count} across {topics} chapters. Review your score and every answer after submitting.',
    'home.startFinal': 'Start final exam',
    'home.resumeFinal': 'Resume final exam',
    'home.quickTitle': 'Quick practice',
    'home.quickC': 'Code completion',
    'home.quickS': 'Short answer',
    'home.quickM': 'Multiple choice',
    'home.quickCNote': '{count} coding challenges',
    'home.quickSNote': '{count} short-answer questions',
    'home.quickMNote': '{count} direct questions',
    'home.progressTitle': 'Chapter progress',
    'home.progressMeta': '{completed} / {total}',
    'home.progressNote': 'Chapters you have submitted',
    'home.continueReading': 'Continue reading · p. {pg}',
    'home.finishSummary': 'Finish summary · p. {pg}',
    'home.chapterQuiz': 'Chapter quiz',
    'home.resumeQuiz': 'Resume quiz',

    'reader.chapters': 'Chapters',
    'reader.backToResult': 'Back to result',
    'reader.backToQuiz': 'Back to quiz',
    'reader.pageOf': 'Summary p. {pg} of {total}',
    'reader.prev': 'Previous',
    'reader.next': 'Next page',
    'reader.nextChapter': 'Next chapter',
    'reader.navPageOf': 'p. {pg} of {total}',
    'reader.notFound': 'This page is not in the pack.',

    'train.title': 'Custom practice',
    'train.subtitle': 'Pick a group, question type and run size. You can check each answer as you go.',
    'train.content': 'Content',
    'train.questions': 'Questions',
    'train.count': 'Number of questions',
    'train.allGroups': 'All groups',
    'train.mixed': 'Mixed',
    'train.allN': 'All ({count})',
    'train.note': 'Type only the missing parts of the code. Short-answer questions show the model answer when checked.',
    'train.start': 'Start practice · {size}',
    'train.lastResult': 'Last result',

    'final.title': 'Final Exam',
    'final.subtitle': 'An exam across {topics} chapters. Your score and an explanation for every answer appear after submitting.',
    'final.chapters': '{count} chapters',
    'final.descM': 'Concept questions and direct code reading',
    'final.descS': 'Pick the most accurate option for each question',
    'final.descC': 'Complete the missing code blanks by typing',
    'final.rules': 'Each question is worth one point. Every code blank must be correct to earn the point. Go back and change answers before submitting, or retry anytime.',
    'final.note': 'The exam is built automatically from the questions in the pack; no counts are hardcoded.',
    'final.start': 'Start exam',
    'final.resume': 'Resume exam',
    'final.lastResult': 'Previous result',
    'final.restart': 'Restart exam',

    'settings.title': 'Data & settings',
    'settings.subtitle': 'Everything lives locally in this browser. Export your progress as JSON to move it or keep a backup.',
    'settings.appearance': 'Appearance',
    'settings.language': 'Language',
    'theme.dark': 'Gruvbox Dark',
    'theme.darkNote': 'Easy on the eyes in low light',
    'theme.light': 'Gruvbox Light',
    'theme.lightNote': 'Clear for daytime use',
    'lang.arLabel': 'العربية',
    'lang.arNote': 'Arabic interface with right-to-left layout',
    'lang.enLabel': 'English',
    'lang.enNote': 'English interface with left-to-right layout',
    'settings.progress': 'Your progress',
    'settings.attempts': 'Saved attempts',
    'settings.pagesRead': 'Pages read',
    'settings.tracked': 'Questions tracked',
    'settings.completed': 'Chapters completed',
    'settings.storageOn': 'Local saving is enabled in this browser.',
    'settings.storageOff': 'Persistent saving is unavailable; progress is session-only.',
    'settings.export': 'Export progress',
    'settings.import': 'Import progress',
    'settings.clear': 'Clear progress',
    'settings.pack': 'Current pack',
    'settings.subjects': 'Available subjects',
    'settings.packLoads': 'Subjects load from <code dir="ltr">packs/{id}/</code>.',
    'settings.packStats': '{topics} chapters · {pages} pages · {questions}',

    'quiz.notFoundRun': 'We could not find this run. Start a new quiz from the home page.',
    'quiz.noQuestions': 'There are no questions in this run.',
    'quiz.questionMissing': 'This question is not in the current pack.',
    'quiz.options': 'Options',
    'quiz.questions': 'Questions',
    'quiz.questionMap': 'Question map',
    'quiz.reviewFilterAria': 'Filter review',
    'quiz.questionN': 'Question {index}',
    'quiz.blankN': 'Blank {index}',
    'quiz.ciHint': 'Case does not matter.',
    'quiz.check': 'Check answer',
    'quiz.finishPractice': 'Finish & see result',
    'quiz.submitExam': 'Submit exam',
    'quiz.backToResult': 'Back to result',
    'quiz.correct': 'Correct answer',
    'quiz.wrong': 'Incorrect answer',
    'quiz.correctAnswer': 'Correct answer:',
    'quiz.yourAnswer': 'Your answer:',
    'quiz.shortHint': 'Short-answer questions are graded automatically against the correct option.',
    'quiz.legendCorrect': 'Correct',
    'quiz.legendWrong': 'Wrong',
    'quiz.legendPartial': 'Partial',
    'quiz.lessonBadge': 'Lesson · p. {pg}',
    'quiz.summaryBadge': 'Summary · p. {pg}',
    'quiz.meta': 'Answered {answered} of {total} · {points} correct · {wrong} wrong',
    'quiz.retryWrong': 'Practice mistakes ({count})',
    'quiz.tryAgain': 'Try again',
    'quiz.reviewAll': 'All questions ({count})',
    'quiz.reviewWrong': 'Mistakes ({count})',
    'quiz.noMistakes': 'No mistakes in this run — well done!',
    'quiz.badgeCorrect': 'Correct',
    'quiz.badgeWrong': 'Wrong',
    'quiz.blankValue': 'Blank {index}: {value}',

    'dialog.restart.title': 'Restart?',
    'dialog.restart.text': 'The current run will be replaced by a fresh attempt from the first question.',
    'dialog.restart.ok': 'Restart',
    'dialog.finishExam.title': 'Submit exam?',
    'dialog.finishExam.text': 'You answered {answered} of {total}. After submitting you will see the score and an explanation for every answer.',
    'dialog.submit': 'Submit',
    'dialog.finishPractice.title': 'Finish this run?',
    'dialog.finishPractice.text': 'You answered {answered} of {total}. The result appears now and you can review your mistakes.',
    'dialog.finish': 'Finish',
    'dialog.reset.title': 'Clear all progress?',
    'dialog.reset.text': 'All attempts, results and reading marks in this browser will be deleted. This cannot be undone.',
    'dialog.reset.ok': 'Clear progress',

    'app.toastExported': 'Progress file exported.',
    'app.toastImported': 'Progress imported successfully.',
    'app.toastImportPackMissing': 'Progress imported, but the selected subject is unavailable; the current subject was kept.',
    'app.toastCleared': 'Progress cleared.',
    'app.toastImportFailed': 'Could not import this file.',
    'app.toastNoExamQuestions': 'Not enough questions for the final exam.',
    'app.toastNoCustom': 'No questions match this selection.',
    'app.toastNoWrong': 'There are no mistakes to review.',
    'app.toastPackFailed': 'Could not load this subject.',
    'app.pageTitle': '{title} — Nibras',
    'app.defaultTitle': 'Nibras — smarter studying, step by step',
    'app.notFoundPage': 'Page not found.',
    'app.notFoundReader': 'This page is not in the pack.',
    'app.packErrorTitle': 'Could not load the pack',
    'app.packErrorBody': 'Make sure you are serving the site from a local server (not <code dir="ltr">file://</code>) and that the <code dir="ltr">packs/</code> folder exists.',
    'app.packNotFound': 'Subject file not found: {url}',
    'app.packFetchFailed': 'Could not fetch subject file: {url} (HTTP {status})',
    'app.packBadJson': 'Invalid JSON in subject file: {url}',
    'app.packInvalid': 'The subject pack is malformed. See docs/PACK_FORMAT.md.',
    'app.unknownError': 'Unknown error',
    'app.retry': 'Try again',
    'app.useDefaultPack': 'Use the default subject',

    'store.badJson': 'The file is not valid JSON.',
    'store.incompatible': 'This progress file is not compatible with Nibras.',
  },
}

export function normalizeLang(lang) {
  return LANGS.includes(lang) ? lang : 'ar'
}

export function translate(lang, key, vars = {}) {
  const code = normalizeLang(lang)
  const table = STRINGS[code]
  const fallback = STRINGS.ar
  const template = table[key] ?? fallback[key] ?? key
  return String(template).replace(/\{(\w+)\}/g, (_, name) => {
    const value = vars[name]
    return value === undefined || value === null ? '' : String(value)
  })
}

export function t(lang, key, vars = {}) {
  return translate(lang, key, vars)
}

export function applyLanguage(lang) {
  const next = normalizeLang(lang)
  if (typeof document !== 'undefined') {
    const root = document.documentElement
    root.lang = next
    root.dir = next === 'ar' ? 'rtl' : 'ltr'
  }
  return next
}

export function kindLabel(lang, kind, short = false) {
  return translate(lang, `${short ? 'kindShort' : 'kind'}.${kind}`)
}

export function questionCount(lang, count) {
  const code = normalizeLang(lang)
  const n = Number(count) || 0
  if (code === 'en') return translate(code, n === 1 ? 'count.questionOne' : 'count.questionMany', { count: n })
  if (n === 0) return translate(code, 'count.questionZero', { count: n })
  if (n === 1) return translate(code, 'count.questionOne', { count: n })
  if (n === 2) return translate(code, 'count.questionTwo', { count: n })
  if (n <= 10) return translate(code, 'count.questionFew', { count: n })
  return translate(code, 'count.questionMany', { count: n })
}

export function localized(obj, lang) {
  if (!obj || typeof obj !== 'object') return String(obj ?? '')
  const code = normalizeLang(lang)
  return obj[code] || obj.ar || obj.en || ''
}

export function alternate(obj, lang) {
  if (!obj || typeof obj !== 'object') return ''
  return normalizeLang(lang) === 'ar' ? (obj.en || '') : (obj.ar || '')
}

export function runTitle(pack, run, lang) {
  if (!run) return translate(lang, 'run.quiz')
  if (run.scope === 'topic') {
    const packTopics = pack?.topics || []
    const topic = pack?.topicsById?.get(run.topicId)
      || packTopics.find((entry) => entry.ar === run.title || entry.en === run.title)
    if (topic) return localized(topic, lang)
  }
  if (run.scope === 'exam') return translate(lang, 'run.exam')
  if (run.scope === 'custom') return translate(lang, 'run.custom')
  if (run.scope === 'wrong') return translate(lang, 'run.wrong')
  return run.title || translate(lang, 'run.quiz')
}
