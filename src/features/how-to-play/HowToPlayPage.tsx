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
  example: InstructionExample
}> = [
  {
    number: 1,
    title: 'اقرأ العنوان',
    description: 'لكل تحدي عنوان وتحته عشر خانات فاضية.',
    example: 'answer-slots',
  },
  {
    number: 2,
    title: 'اكتب تخمينك',
    description: 'اكتب اسم واحد بخانة الكتابة وخمّن صح.',
    example: 'guess',
  },
  {
    number: 3,
    title: 'صح أو غلط',
    description: 'الصح يدخل مكانه بالقائمة مع رقمه، والغلط بيحسب عليك.',
    example: 'results',
  },
]

function HowToPlayPage({ onNavigate }: HowToPlayPageProps) {
  return (
    <main className="games-page how-to-play-page" lang="ar" dir="rtl">
      <div className="games-page__content how-to-play-page__content">
        <GamesHeader
          title="كيف ألعب؟"
          subtitle="3 خطوات وتصبح جاهز"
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
      <BottomNavigation activePage="how-to-play" layout="page" onNavigate={onNavigate} />
    </main>
  )
}

export default HowToPlayPage
