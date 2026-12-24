// The steps of the home screen tour. `target` is the value of a data-tour attribute on the element to highlight;
// a step without a target is shown in the middle of the screen. If a target is not on the page, the step is skipped.
export type TourStep = {
  id: string
  target?: string
  title: string
  text: string
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'أهلاً بك في توب تن',
    text: 'لكل تحدٍّ عنوان وعشر إجابات مخفية، وعليك أن تخمّن أكبرها قبل أن تنفد فرصك. جولة سريعة تعرّفك على أهم الأماكن.',
  },
  {
    id: 'play',
    target: 'play',
    title: 'ابدأ اللعب',
    text: 'من هنا تفتح قائمة التحديات وتختار ما يعجبك.',
  },
  {
    id: 'rules',
    title: 'كيف يُلعب التحدي؟',
    text: 'اقرأ العنوان ثم اكتب إجابة واحدة في كل مرة. الإجابة الصحيحة تظهر في مكانها، والخاطئة تُحسب عليك، وعند الوصول إلى ٥ أخطاء تخسر. اعثر على الإجابات العشر لتفوز، وإن علقت يكشف لك التلميح إجابة واحدة.',
  },
  {
    id: 'hearts',
    target: 'hearts',
    title: 'القلوب',
    text: 'تبدأ كل محاولة بقلب، ويعود إليك إذا فزت. يُضاف قلب جديد كل ساعتين، ويمكنك أيضاً كسب قلب بمشاهدة إعلان.',
  },
  {
    id: 'daily',
    target: 'daily',
    title: 'تحدي اليوم',
    text: 'تحدٍّ جديد كل يوم، ويُلعب مرة واحدة فقط، فاختر تخميناتك بعناية.',
  },
  {
    id: 'leaders',
    target: 'leaderboard',
    title: 'المتصدرون',
    text: 'هنا أفضل اللاعبين هذا الأسبوع. اضغط على العنوان لترى القائمة كاملة.',
  },
  {
    id: 'games',
    target: 'nav-games',
    title: 'الألعاب',
    text: 'تصفّح كل التحديات حسب الفئة، وتابع ما فزت به وما خسرته.',
  },
  {
    id: 'suggestions',
    target: 'nav-suggestions',
    title: 'الاقتراحات',
    text: 'اقترح تحدياً أو فئة جديدة، وصوّت على اقتراحات اللاعبين الآخرين. الاقتراح يحتاج إلى حساب.',
  },
  {
    id: 'profile',
    target: 'profile',
    title: 'ملفك الشخصي',
    text: 'اضغط على بطاقتك لترى إحصاءاتك وتغيّر صورتك. تسجيل الدخول اختياري، لكنه يحفظ تقدّمك على أي جهاز.',
  },
  {
    id: 'help',
    target: 'help',
    title: 'هل تحتاج مساعدة؟',
    text: 'اضغط على علامة الاستفهام في أي وقت لتعيد هذه الجولة من البداية.',
  },
]
