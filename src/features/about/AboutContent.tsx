/** What the game is, in plain text (Arabic first, one English version). Used by the first-visit popup, the settings
 *  "about" entry and the screen shown when the automatic guest sign-in fails. */
function AboutContent() {
  return (
    <div className="about">
      <h2 className="about__name" dir="ltr" lang="en">Top Ten</h2>
      <p>«توب تن» لعبة تخمين عربية مجانية: لكل تحدٍّ عشر إجابات مخفية، خمّن أكبر عدد منها قبل أن تخسر قلوبك، وتنافس على المتصدرين.</p>
      <p>يمكنك اللعب كضيف. تسجيل الدخول (بالبريد أو Google) لحفظ تقدّمك فقط، ولا نأخذ من Google إلا اسمك وبريدك.</p>
      <p className="about__en" dir="ltr" lang="en">
        Top Ten is a free Arabic guessing game: every challenge hides ten answers, so guess as many as you can before your hearts run out. Play as a guest, or sign in (email or Google) only to save your progress; from Google we get just your name and email.
      </p>
      <p className="about__links">
        <a href="/privacy" rel="noopener" target="_blank">سياسة الخصوصية</a>
        <a href="/terms" rel="noopener" target="_blank">شروط الاستخدام</a>
      </p>
    </div>
  )
}

export default AboutContent
