/** What the game is, in plain text (Arabic first, one English version). Used by the first-visit popup, the settings
 *  "about" entry, the loading screen and the screen shown when the automatic guest sign-in fails. */
function AboutContent() {
  return (
    <div className="about">
      <h2 className="about__name" dir="ltr" lang="en">Top Ten</h2>
      <p>«توب تن» لعبة تخمين عربية مجانية: لكل تحدٍّ عشر إجابات مخفية، خمّن أكبرها قبل أن تنفد قلوبك وتنافس على الصدارة.</p>
      <p>تسجيل الدخول اختياري ولحفظ تقدّمك فقط؛ نستخدم اسمك وبريدك لا غير.</p>
      <p className="about__en" dir="ltr" lang="en">
        Top Ten is a free Arabic guessing game: every challenge hides ten answers, so guess as many as you can before your hearts run out. Signing in is optional and only saves your progress; we use just your name and email.
      </p>
    </div>
  )
}

export default AboutContent
