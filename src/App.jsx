import { useCallback, useEffect, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import { Music2, Volume2, VolumeX, Sparkles, Heart, Stars, Download, RotateCcw, ArrowLeft, PawPrint } from 'lucide-react'
import './App.css'

const quips = [
  'اوه! انگار این گزینه خیلی خجالتیه! 😂',
  'مطمئنی؟ یه بار دیگه فکر کن!',
  'این دکمه امروز همکاری نمی‌کنه! 🙃',
  'فکر کنم مسیرت رو اشتباه اومدی!',
  'یه سورپرایز کوچولو منتظرته ها!',
  'نزدیک بود! ولی نه! ✨',
  'این یکی انگار قایم‌باشک بلده!',
  'گربه کوچولو هم می‌گه یه فرصت دیگه بده 🐈'
]

const companionLines = {
  welcome: ['سلام مهسا! من راهنمای کوچولوی این بازی‌ام ✨', 'یه ماجرای خیلی کوتاه و بامزه داریم!'],
  question: ['فقط یه سؤال کوچولو…', 'من جای تو بودم کنجکاو می‌شدم! 😸'],
  success: ['یوهوو! انتخاب قشنگی بود! 🎉', 'بریم ببینیم سورپرایز چیه؟'],
  invite: ['این کارت دعوت مخصوص توئه 💌', 'امیدوارم یه خاطره شیرین بسازیم!'],
  ending: ['مأموریت با موفقیت تموم شد!', 'حالا لبخند یادت نره 🌷']
}

function Companion({ stage, lineIndex, onNextLine }) {
  const lines = companionLines[stage] || companionLines.welcome
  return <aside className="companion" aria-live="polite">
    <div className="companion-art">
      <img src="/mahsa-companion.jpg" alt="همراه کارتونی کوچولو" />
      <span className="companion-spark">✦</span>
      <span className="companion-heart">♡</span>
    </div>
    <button className="speech" onClick={onNextLine} title="پیام بعدی همراه">
      {lines[lineIndex % lines.length]} <span className="speech-next">↻</span>
    </button>
  </aside>
}

function App() {
  const [stage, setStage] = useState('welcome')
  const [quip, setQuip] = useState(quips[0])
  const [evades, setEvades] = useState(0)
  const [noPosition, setNoPosition] = useState({ x: 0, y: 0 })
  const [lineIndex, setLineIndex] = useState(0)
  const [musicOn, setMusicOn] = useState(false)
  const [volume, setVolume] = useState(0.28)
  const [showVolume, setShowVolume] = useState(false)
  const [inviteNote, setInviteNote] = useState('مهسا جان، قراره یه دورهمی کوچولو با دوستای خوبمون داشته باشیم. امیدوارم بهت خوش بگذره و یه خاطره قشنگ بسازیم.')
  const audioRef = useRef(null)
  const noRef = useRef(null)
  const arenaRef = useRef(null)
  const cardRef = useRef(null)
  const lastMoveRef = useRef(0)

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume])

  const toggleMusic = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (musicOn) {
      audio.pause()
      setMusicOn(false)
    } else {
      try {
        await audio.play()
        setMusicOn(true)
      } catch {
        setMusicOn(false)
      }
    }
  }

  const startGame = async () => {
    setStage('question')
    setLineIndex(0)
    if (audioRef.current && !musicOn) {
      try { await audioRef.current.play(); setMusicOn(true) } catch { /* browser may require a fresh tap */ }
    }
  }

  const moveNoButton = useCallback((pointerX, pointerY, force=false) => {
    const arena = arenaRef.current
    const button = noRef.current
    if (!arena || !button) return
    const now = Date.now()
    if (!force && now - lastMoveRef.current < 180) return
    lastMoveRef.current = now
    const bounds = arena.getBoundingClientRect()
    const b = button.getBoundingClientRect()
    const maxX = Math.max(0, bounds.width - b.width - 12)
    const maxY = Math.max(0, bounds.height - b.height - 12)
    let nextX, nextY
    // Choose a safe, distant point; bias away from pointer when coordinates exist.
    for (let attempt=0; attempt<18; attempt++) {
      nextX = 6 + Math.random() * maxX
      nextY = 6 + Math.random() * maxY
      const candidateX = bounds.left + nextX + b.width/2
      const candidateY = bounds.top + nextY + b.height/2
      const pointerDistance = Math.hypot(candidateX-pointerX, candidateY-pointerY)
      const yes = arena.querySelector('.yes-button')?.getBoundingClientRect()
      const overlapsYes = yes && candidateX > yes.left-24 && candidateX < yes.right+24 && candidateY > yes.top-24 && candidateY < yes.bottom+24
      if ((force || pointerDistance > 115) && !overlapsYes) break
    }
    setNoPosition({x: nextX, y: nextY})
    setEvades(count => count + 1)
    setQuip(quips[Math.floor(Math.random()*quips.length)])
  }, [])

  const handleArenaPointerMove = (event) => {
    if (stage !== 'question' || !noRef.current) return
    const b = noRef.current.getBoundingClientRect()
    const centerX = b.left + b.width/2
    const centerY = b.top + b.height/2
    if (Math.hypot(event.clientX-centerX, event.clientY-centerY) < 105) {
      moveNoButton(event.clientX, event.clientY)
    }
  }

  const evadeOnTouch = (event) => {
    event.preventDefault()
    const touch = event.changedTouches?.[0]
    moveNoButton(touch?.clientX ?? 0, touch?.clientY ?? 0, true)
  }

  const downloadInvite = async () => {
    if (!cardRef.current) return
    const canvas = await html2canvas(cardRef.current, {
      backgroundColor: null, scale: 2, useCORS: true, logging: false
    })
    const link = document.createElement('a')
    link.download = 'mahsa-javadi-invitation.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const restart = () => {
    setStage('welcome')
    setEvades(0)
    setNoPosition({x:0,y:0})
    setLineIndex(0)
    setQuip(quips[0])
  }

  return <main className="app-shell">
    <audio ref={audioRef} src="/soft-dream-loop.wav" loop preload="auto" />
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <div className="starscape" aria-hidden="true">
      {Array.from({length:24}, (_,i)=><span key={i} style={{'--i':i}} className="star">✦</span>)}
    </div>
    <header className="topbar">
      <div className="brand"><span className="brand-icon"><Stars size={17}/></span><span>Little Quest</span></div>
      <div className="top-controls">
        <button className={`icon-button ${musicOn?'active':''}`} onClick={toggleMusic} aria-label={musicOn?'توقف موسیقی':'پخش موسیقی'}>
          {musicOn?<Music2 size={18}/>:<VolumeX size={18}/>}
        </button>
        <button className="icon-button" onClick={()=>setShowVolume(v=>!v)} aria-label="تنظیم صدا"><Volume2 size={18}/></button>
        {showVolume && <div className="volume-popover"><label>صدای موسیقی</label><input type="range" min="0" max="1" step=".01" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></div>}
      </div>
    </header>

    <section className="game-layout">
      <div className="main-panel">
        <div className="progress-row">
          <span className="tiny-label">یک ماجرای کوچولو</span>
          <div className="progress-track"><span style={{width:stage==='welcome'?'12%':stage==='question'?'35%':stage==='success'?'58%':stage==='invite'?'82%':'100%'}}/></div>
          <span className="progress-star">✦</span>
        </div>

        {stage==='welcome' && <section className="screen welcome-screen">
          <div className="hero-illustration"><div className="moon">☾</div><div className="hero-orbit orbit-a"/><div className="hero-orbit orbit-b"/>
            <img className="hero-mascot" src="/mahsa-companion.jpg" alt="شخصیت همراه بازی"/>
            <span className="float-heart heart-a">♡</span><span className="float-heart heart-b">✦</span><span className="float-heart heart-c">✧</span>
          </div>
          <div className="eyebrow"><Sparkles size={14}/> یه سورپرایز کوچولو</div>
          <h1>مهسا جوادی،<br/><em>آماده‌ای؟</em></h1>
          <p className="lead">یه بازی کوچیک و یه لحظه متفاوت برات داریم…</p>
          <button className="primary-button" onClick={startGame}>بزن بریم <Sparkles size={17}/></button>
          <p className="microcopy">با آرامش پیش برو؛ هر وقت خواستی می‌تونی خارج بشی.</p>
        </section>}

        {stage==='question' && <section className="screen question-screen">
          <div className="question-badge">مرحله ۱ <span>·</span> یه انتخاب کوچولو</div>
          <div className="question-art"><img src="/mahsa-companion.jpg" alt="همراه کوچولو"/> <span className="question-bubble">یه سؤال کوچولو دارم…</span></div>
          <h1>مهسا، حاضری یه سورپرایز کوچیک رو تجربه کنی؟</h1>
          <p className="lead">قول می‌دیم ماجرا خیلی کوتاه و بامزه باشه ✨</p>
          <div className="button-arena" ref={arenaRef} onPointerMove={handleArenaPointerMove}>
            <button className="primary-button yes-button" onClick={()=>{setStage('success');setLineIndex(0)}}>آره، بزن بریم! <Heart size={17} fill="currentColor"/></button>
            <button ref={noRef} className="no-button" style={{transform:`translate(${noPosition.x}px, ${noPosition.y}px)`}} onPointerEnter={e=>moveNoButton(e.clientX,e.clientY)} onTouchStart={evadeOnTouch} onClick={e=>{e.preventDefault();moveNoButton(e.clientX||0,e.clientY||0,true)}}>نه 🙃</button>
          </div>
          <div className="quip" key={evades}><span>✧</span>{quip}</div>
          <button className="quiet-exit" onClick={()=>setStage('invite')}>ترجیح می‌دم مستقیم دعوت رو ببینم</button>
        </section>}

        {stage==='success' && <section className="screen success-screen">
          <div className="celebration"><span>✦</span><span>♡</span><span>✧</span><span>✦</span><div className="celebration-core">🎉</div></div>
          <div className="eyebrow">مرحله ۲ · عالی شد!</div>
          <h1>می‌دونستم <em>کنجکاوی!</em> 😄</h1>
          <p className="lead">خب، حالا بریم سراغ سورپرایز اصلی…</p>
          <button className="primary-button" onClick={()=>{setStage('invite');setLineIndex(0)}}>ادامه بده <ArrowLeft size={17}/></button>
        </section>}

        {stage==='invite' && <section className="screen invite-screen">
          <div className="eyebrow"><Heart size={14}/> مرحله ۳ · کارت دعوت</div>
          <h1>یه قرار برای <em>خاطره‌سازی</em></h1>
          <p className="lead">این کارت کوچولو رو برای تو آماده کردیم.</p>
          <article className="invite-card" ref={cardRef}>
            <div className="card-glow"/>
            <div className="card-top"><span>یک دعوت دوستانه</span><span className="card-stamp">♡</span></div>
            <div className="card-ornament">✦　❀　✦</div>
            <h2>مهسا جوادی</h2>
            <div className="card-divider"><span>♡</span></div>
            <p className="invite-date">سه‌شنبه، ۱۷ آذر ۱۴۰۵</p>
            <p className="invite-body">{inviteNote}</p>
            <div className="card-bottom">با آرزوی یه روز پر از حال خوب <span>🌷</span></div>
            <div className="card-footnote">A little moment, a lovely memory</div>
          </article>
          <div className="invite-actions">
            <button className="primary-button" onClick={downloadInvite}><Download size={17}/> دانلود کارت دعوت</button>
            <button className="secondary-button" onClick={()=>setStage('ending')}>چه جالب! <Sparkles size={16}/></button>
          </div>
          <p className="microcopy">کارت دعوت رو می‌تونی به‌صورت تصویر ذخیره کنی.</p>
        </section>}

        {stage==='ending' && <section className="screen ending-screen">
          <div className="ending-art"><span className="ending-moon">☾</span><img src="/mahsa-companion.jpg" alt="همراه بازی"/><span className="ending-stars">✦ ✧ ♡ ✦</span></div>
          <div className="eyebrow">پایان مأموریت</div>
          <h1>بعضی آدم‌ها،<br/><em>بی‌خبر از خودشون،</em></h1>
          <p className="ending-message">به لحظه‌های معمولی یه حس قشنگ اضافه می‌کنن.</p>
          <p className="lead">امیدوارم این روز برات یه خاطره خوب بشه. 🌷</p>
          <div className="signature">مهسا جوادی <span>♡</span></div>
          <button className="secondary-button restart-button" onClick={restart}><RotateCcw size={16}/> دوباره بازی کنیم</button>
          <p className="microcopy">Made with a little bit of creativity ✨</p>
        </section>}
      </div>

      <Companion stage={stage} lineIndex={lineIndex} onNextLine={()=>setLineIndex(i=>i+1)}/>
    </section>
    <footer className="footer"><span>✦</span> یک تجربه کوچولو برای ساختن یک خاطره خوب <span>✦</span></footer>
  </main>
}

export default App
