import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import GamesHeader from '../games/components/GamesHeader'
import HowToPlayStats from './components/HowToPlayStats'
import InstructionStepCard, { type InstructionExample } from './components/InstructionStepCard'
import './how-to-play.css'

type HowToPlayPageProps = {
  onNavigate: (page: AppPage) => void
}

const steps: Array<{
  number: number
  title: string
  description: string
  example?: InstructionExample
}> = [
  {
    number: 1,
    title: 'اقرأ العنوان',
    description: 'لكل تحدٍّ عنوان يصف المطلوب، وتحته عشر خانات فارغة تنتظر الإجابات.',
    example: 'answer-slots',
  },
  {
    number: 2,
    title: 'اكتب تخمينك',
    description: 'اكتب إجابة واحدة في خانة الكتابة ثم اضغط زر الإرسال.',
    example: 'guess',
  },
  {
    number: 3,
    title: 'صحيح أم خطأ؟',
    description: 'الإجابة الصحيحة تظهر في مكانها مع رقمها. الإجابة الخاطئة تُحسب عليك وتظهر باللون الأحمر تحت خانة الكتابة.',
    example: 'results',
  },
  {
    number: 4,
    title: 'احذر من الأخطاء',
    description: 'عند الوصول إلى ٥ أخطاء تخسر التحدي.',
  },
  {
    number: 5,
    title: 'القلوب',
    description: 'تبدأ كل محاولة بقلب، ويعود إليك إذا فزت. يُضاف قلب جديد كل ساعتين، ويمكنك أيضاً كسب قلب بمشاهدة إعلان.',
  },
  {
    number: 6,
    title: 'الفوز',
    description: 'اعثر على الإجابات العشر لتفوز. تُحتسب نتيجتك في ملفك الشخصي وفي قائمة المتصدرين، وتحدي اليوم يُلعب مرة واحدة فقط كل يوم.',
  },
]

function HowToPlayPage({ onNavigate }: HowToPlayPageProps) {
  return (
    <div className="how-to-play-shell">
    <main className="games-page how-to-play-page" lang="ar" dir="rtl">
      <div className="games-page__content how-to-play-page__content">
        <GamesHeader
          title="كيف ألعب؟"
          subtitle="خطوات بسيطة وتصبح جاهزاً"
          mascotSrc="/assets/games-mascot.png"
        />
        <section className="instruction-steps" aria-label="خطوات اللعب">
          {steps.map((step) => <InstructionStepCard key={step.number} {...step} />)}
        </section>
        <HowToPlayStats />
        <button
          className="pixel-button pixel-button--play how-to-play-start"
          type="button"
          onClick={() => onNavigate('games')}
        >
          ابدأ اللعب
        </button>
      </div>
    </main>
    <BottomNavigation activePage="how-to-play" onNavigate={onNavigate} />
    </div>
  )
}

export default HowToPlayPage
