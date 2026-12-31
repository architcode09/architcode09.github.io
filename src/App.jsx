import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import PaintFilters from './PaintFilters.jsx'
import Embers from './Embers.jsx'
import TiltCard from './TiltCard.jsx'
import { missions, path, quests, spells, stats, trophies } from './data.js'

const Relics = lazy(() => import('./Relics.jsx'))

gsap.registerPlugin(ScrollTrigger)
gsap.ticker.lagSmoothing(0) // on slow devices skip frames instead of delaying the title

function Intro() {
  const [show, setShow] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShow(false), 2200)
    return () => clearTimeout(timer)
  }, [])

  return (
    <AnimatePresence>
      {show && (
        <motion.button className="intro" onClick={() => setShow(false)} exit={{ opacity: 0, scale: 1.2 }}>
          <motion.span className="slash" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.3, duration: 0.25 }} />
          <motion.strong initial={{ opacity: 0, letterSpacing: '1em' }} animate={{ opacity: 1, letterSpacing: '0.1em' }} transition={{ delay: 0.6, duration: 0.8 }}>
            Blade &amp; Grimoire
          </motion.strong>
          <small>tap to skip</small>
        </motion.button>
      )}
    </AnimatePresence>
  )
}

function Title({ kanji, tone = 'water', children }) {
  return (
    <div className={`heading ${tone}`}>
      <span className="ghost" lang="ja" aria-hidden="true">{kanji}</span>
      <h2>{children}</h2>
      <motion.i initial={{ clipPath: 'inset(0 100% 0 0)' }} whileInView={{ clipPath: 'inset(0 0% 0 0)' }} viewport={{ once: true }} transition={{ duration: 0.7, ease: 'easeOut' }} />
    </div>
  )
}

// A small ink landscape with the project's character on the moon.
function InkScene({ kanji }) {
  return (
    <svg className="ink-scene" viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="160" cy="80" r="62" fill="url(#blood-moon)" />
      <text x="160" y="110" textAnchor="middle" lang="ja" filter="url(#brush)">{kanji}</text>
      <path d="M0 132 L40 104 L74 126 L112 98 L150 134 L198 108 L236 130 L276 96 L320 126 L320 170 L0 170Z" fill="#1c2233" opacity=".85" filter="url(#brush)" />
      <path d="M0 152 L60 134 L120 156 L190 138 L250 154 L320 136 L320 170 L0 170Z" fill="#080a12" filter="url(#brush)" />
    </svg>
  )
}

export default function App() {
  const root = useRef(null)
  const { scrollYProgress } = useScroll()

  useEffect(() => {
    const media = gsap.matchMedia(root)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.title-block > *', { y: 50, autoAlpha: 0, stagger: 0.15, delay: 2.4 })
      gsap.to('.title-block', { yPercent: -35, opacity: 0, scrollTrigger: { trigger: '.hero', start: '25% top', end: '85% top', scrub: true } })
    })
    return () => media.revert()
  }, [])

  return (
    <div ref={root}>
      <PaintFilters />
      <Intro />
      <Embers />
      <motion.div className="progress" style={{ scaleX: scrollYProgress }} />
      <nav>
        {['story', 'spells', 'missions', 'quests', 'trophies', 'contact'].map((id) => (
          <a key={id} href={`#${id}`}>{id}</a>
        ))}
      </nav>

      <header className="hero">
        <Suspense fallback={null}><Relics /></Suspense>
        <span className="kanji left" lang="ja" aria-hidden="true">剣</span>
        <span className="kanji right" lang="ja" aria-hidden="true">魔導書</span>
        <div className="title-block">
          <p className="kicker">Chapter I · The Night Coder</p>
          <h1>Archit<br />Surmal</h1>
          <p className="role">Full Stack Developer · Engineering Intern @ Platform9</p>
          <p>I build web apps with AI inside them, and I am now training in cloud infrastructure.</p>
          <a className="btn" href="#quests">Enter the quests</a>
        </div>
      </header>

      <main>
        <section id="story">
          <Title kanji="始">Origin</Title>
          <div className="grid">
            {stats.map(([value, label], i) => (
              <TiltCard key={label} className="stat" delay={i * 0.1}><b>{value}</b><span>{label}</span></TiltCard>
            ))}
          </div>
          <ol className="path">
            {path.map(([year, school, detail]) => (
              <li key={year}><em>{year}</em><strong>{school}</strong> · {detail}</li>
            ))}
          </ol>
        </section>

        <section id="spells">
          <Title kanji="魔" tone="dark">Grimoire of Skills</Title>
          <div className="grid">
            {spells.map(([school, list], i) => (
              <TiltCard key={school} className="page" delay={(i % 3) * 0.1}>
                <h3>{school}</h3>
                <ul className="chips">{list.map((item) => <li key={item}>{item}</li>)}</ul>
              </TiltCard>
            ))}
          </div>
        </section>

        <section id="missions">
          <Title kanji="刃">Night Missions</Title>
          <div className="blade-line">
          {missions.map((mission) => (
            <TiltCard key={mission.title} className="mission">
              <p className="when">{mission.when}</p>
              <h3>{mission.title}</h3>
              <ul>{mission.points.map((point) => <li key={point}>{point}</li>)}</ul>
            </TiltCard>
          ))}
          </div>
        </section>

        <section id="quests">
          <Title kanji="冒険" tone="dark">Quests Cleared</Title>
          <div className="grid">
            {quests.map((quest, i) => (
              <TiltCard key={quest.name} className="quest" delay={i * 0.12}>
                <InkScene kanji={quest.kanji} />
                <h3>{quest.name}</h3>
                <p>{quest.text}</p>
                <ul className="chips">{quest.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
                <a className="btn small" href={quest.link} target="_blank" rel="noopener">Live demo</a>
              </TiltCard>
            ))}
          </div>
        </section>

        <section id="trophies">
          <Title kanji="誉">Hall of Honour</Title>
          <div className="grid">
            {trophies.map(([crest, name, text], i) => (
              <TiltCard key={name} className="trophy" delay={i * 0.1}><span className="crest" lang="ja" aria-hidden="true">{crest}</span><h3>{name}</h3><p>{text}</p></TiltCard>
            ))}
          </div>
        </section>

        <section id="contact" className="contact">
          <Title kanji="絆" tone="dark">Join My Squad</Title>
          <p>Have a mission in mind? Send word.</p>
          <p><a href="mailto:architsingh572@gmail.com">architsingh572@gmail.com</a> · Pune, Maharashtra</p>
          <p>
            <a className="btn" href="mailto:architsingh572@gmail.com">Email</a>
            <a className="btn" href="https://linkedin.com/in/archit-surmal-486641298" target="_blank" rel="noopener">LinkedIn</a>
            <a className="btn" href="https://github.com/architcode09" target="_blank" rel="noopener">GitHub</a>
          </p>
        </section>
      </main>
      <footer>To be continued…</footer>
    </div>
  )
}
