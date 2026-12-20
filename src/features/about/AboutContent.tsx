/** What the game is, in plain text (Arabic first, one English version). Used by the first-visit popup, the settings
 *  "about" entry and the screen shown when the automatic guest sign-in fails. */
function AboutContent() {
  return (
    <div className="about">
      <h2 className="about__name" dir="ltr" lang="en">Top Ten</h2>
      <p>«توب تن» لعبة تخمين عربية مجانية: في كل تحدٍّ عشر إجابات مخفية، خمّن أكبر عدد منها قبل أن تخسر قلوبك، وتنافس على قائمة المتصدرين.</p>
      <p>يمكنك اللعب كضيف دون حساب. تسجيل الدخول (بالبريد الإلكتروني أو بحساب Google) يُستخدم فقط لإنشاء حسابك وحفظ نتائجك وتقدّمك، ولا نحصل من Google إلا على اسمك وبريدك الإلكتروني.</p>
      <p className="about__en" dir="ltr" lang="en">
        Top Ten is a free Arabic guessing game. Every challenge hides ten answers: guess as many as you can before you run out of hearts, and climb the leaderboard. You can play as a guest. Signing in (email or Google) is used only to create your account and save your progress; from Google we only receive your name and email address.
      </p>
      <p className="about__links">
        <a href="/privacy.html" rel="noopener" target="_blank">سياسة الخصوصية</a>
        <a href="/terms.html" rel="noopener" target="_blank">شروط الاستخدام</a>
      </p>
    </div>
  )
}

export default AboutContent
