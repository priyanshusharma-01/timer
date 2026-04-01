import { useState, useEffect, useRef, useCallback } from 'react'
import { Clock, RotateCcw, Pause, Play, Settings, Trophy, Swords, Timer, ChevronLeft, Zap, Crown } from 'lucide-react'
import './App.css'

// ── Types ──
interface TimeControl {
  name: string
  label: string
  minutes: number
  increment: number
  icon: 'bullet' | 'blitz' | 'rapid' | 'classical'
}

type GamePhase = 'select' | 'names' | 'playing' | 'paused' | 'finished'
type ActivePlayer = 1 | 2

// ── Preset time controls ──
const TIME_CONTROLS: TimeControl[] = [
  { name: 'Bullet', label: '1 min', minutes: 1, increment: 0, icon: 'bullet' },
  { name: 'Bullet', label: '1 | 1', minutes: 1, increment: 1, icon: 'bullet' },
  { name: 'Blitz', label: '3 min', minutes: 3, increment: 0, icon: 'blitz' },
  { name: 'Blitz', label: '3 | 2', minutes: 3, increment: 2, icon: 'blitz' },
  { name: 'Blitz', label: '5 min', minutes: 5, increment: 0, icon: 'blitz' },
  { name: 'Rapid', label: '15 | 1', minutes: 15, increment: 1, icon: 'rapid' },
  { name: 'Rapid', label: '15 | 10', minutes: 15, increment: 10, icon: 'rapid' },
  { name: 'Rapid', label: '30 | 3', minutes: 30, increment: 3, icon: 'rapid' },
  { name: 'Classical', label: '60 min', minutes: 60, increment: 0, icon: 'classical' },
  { name: 'Classical', label: '90 | 30', minutes: 90, increment: 30, icon: 'classical' },
]

// ── Helpers ──
function formatTime(ms: number): string {
  if (ms <= 0) return '0:00'
  const totalSecs = Math.ceil(ms / 1000)
  const mins = Math.floor(totalSecs / 60)
  const secs = totalSecs % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function formatTimeDetailed(ms: number): string {
  if (ms <= 0) return '0:00.0'
  if (ms < 20000) {
    const totalTenths = Math.ceil(ms / 100)
    const secs = Math.floor(totalTenths / 10)
    const tenths = totalTenths % 10
    const mins = Math.floor(secs / 60)
    const remainSecs = secs % 60
    return `${mins}:${remainSecs.toString().padStart(2, '0')}.${tenths}`
  }
  return formatTime(ms)
}

function getCategoryIcon(cat: string) {
  switch (cat) {
    case 'bullet': return <Zap className="w-4 h-4" />
    case 'blitz': return <Timer className="w-4 h-4" />
    case 'rapid': return <Clock className="w-4 h-4" />
    case 'classical': return <Crown className="w-4 h-4" />
    default: return <Clock className="w-4 h-4" />
  }
}

// ── App ──
function App() {
  const [phase, setPhase] = useState<GamePhase>('select')
  const [selectedControl, setSelectedControl] = useState<TimeControl | null>(null)
  const [player1Name, setPlayer1Name] = useState('')
  const [player2Name, setPlayer2Name] = useState('')
  const [player1Time, setPlayer1Time] = useState(0)
  const [player2Time, setPlayer2Time] = useState(0)
  const [activePlayer, setActivePlayer] = useState<ActivePlayer>(1)
  const [player1Moves, setPlayer1Moves] = useState(0)
  const [player2Moves, setPlayer2Moves] = useState(0)
  const [winner, setWinner] = useState<string | null>(null)
  const intervalRef = useRef<number | null>(null)
  const lastTickRef = useRef<number>(0)

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  const startTimer = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    lastTickRef.current = Date.now()
    intervalRef.current = window.setInterval(() => {
      const now = Date.now()
      const delta = now - lastTickRef.current
      lastTickRef.current = now

      if (activePlayer === 1) {
        setPlayer1Time(prev => {
          const next = prev - delta
          if (next <= 0) {
            clearInterval(intervalRef.current!)
            intervalRef.current = null
            setWinner(player2Name || 'Player 2')
            setPhase('finished')
            return 0
          }
          return next
        })
      } else {
        setPlayer2Time(prev => {
          const next = prev - delta
          if (next <= 0) {
            clearInterval(intervalRef.current!)
            intervalRef.current = null
            setWinner(player1Name || 'Player 1')
            setPhase('finished')
            return 0
          }
          return next
        })
      }
    }, 50)
  }, [activePlayer, player1Name, player2Name])

  useEffect(() => {
    if (phase === 'playing') {
      startTimer()
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [phase, startTimer])

  const handleSelectControl = (tc: TimeControl) => {
    setSelectedControl(tc)
    setPhase('names')
  }

  const handleStartGame = () => {
    if (!selectedControl) return
    const ms = selectedControl.minutes * 60 * 1000
    setPlayer1Time(ms)
    setPlayer2Time(ms)
    setPlayer1Moves(0)
    setPlayer2Moves(0)
    setActivePlayer(1)
    setWinner(null)
    setPhase('playing')
  }

  const handlePlayerTap = (player: ActivePlayer) => {
    if (phase !== 'playing') return
    if (activePlayer !== player) return
    const inc = (selectedControl?.increment ?? 0) * 1000
    if (player === 1) {
      setPlayer1Time(prev => prev + inc)
      setPlayer1Moves(prev => prev + 1)
    } else {
      setPlayer2Time(prev => prev + inc)
      setPlayer2Moves(prev => prev + 1)
    }
    setActivePlayer(player === 1 ? 2 : 1)
  }

  const handlePause = () => {
    if (phase === 'playing') setPhase('paused')
    else if (phase === 'paused') setPhase('playing')
  }

  const handleReset = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setPhase('select')
    setSelectedControl(null)
    setPlayer1Name('')
    setPlayer2Name('')
    setPlayer1Time(0)
    setPlayer2Time(0)
    setPlayer1Moves(0)
    setPlayer2Moves(0)
    setActivePlayer(1)
    setWinner(null)
  }

  // ════════════════════════════════════════════
  // SCREEN 1 — Round Selection
  // ════════════════════════════════════════════
  if (phase === 'select') {
    const grouped: Record<string, TimeControl[]> = {}
    TIME_CONTROLS.forEach(tc => {
      if (!grouped[tc.name]) grouped[tc.name] = []
      grouped[tc.name].push(tc)
    })

    return (
      <div className="min-h-dvh bg-dark-950 flex flex-col items-center justify-center px-4 py-10">
        {/* Logo & Title */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-800 flex items-center justify-center shadow-lg shadow-purple-900/50 mb-4">
            <Clock className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Chess Timer</h1>
          <p className="text-purple-400/60 text-sm mt-1">Select a time control to begin</p>
        </div>

        {/* Grid of rounds */}
        <div className="w-full max-w-lg space-y-6">
          {Object.entries(grouped).map(([category, controls]) => {
            const isOdd = controls.length % 2 !== 0
            return (
              <div key={category}>
                {/* Category header */}
                <div className="flex items-center gap-2.5 mb-2.5 pl-1">
                  <span className="text-purple-500 flex items-center">{getCategoryIcon(controls[0].icon)}</span>
                  <h2 className="text-[11px] font-bold text-purple-400 uppercase tracking-[0.2em] leading-none">{category}</h2>
                  <div className="flex-1 h-px bg-purple-800/20 ml-1" />
                </div>

                {/* Cards — 2 columns, last odd card spans full width */}
                <div className="grid grid-cols-2 gap-2.5">
                  {controls.map((tc, i) => {
                    const isLastOdd = isOdd && i === controls.length - 1
                    return (
                      <button
                        key={i}
                        onClick={() => handleSelectControl(tc)}
                        className={`rounded-2xl bg-dark-800 border border-dark-600/50 px-5 py-3.5 text-center transition-all duration-150 hover:border-purple-600/50 hover:bg-dark-700 active:scale-[0.98] cursor-pointer ${isLastOdd ? 'col-span-2' : ''}`}
                      >
                        <div className="text-lg font-bold text-white leading-snug">{tc.label}</div>
                        <div className="text-[10px] text-purple-400/40 mt-0.5">
                          {tc.minutes} min{tc.increment > 0 ? ` + ${tc.increment}s` : ''}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════════
  // SCREEN 2 — Player Names
  // ════════════════════════════════════════════
  if (phase === 'names') {
    return (
      <div className="min-h-dvh bg-dark-950 flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          {/* Back */}
          <button
            onClick={() => setPhase('select')}
            className="inline-flex items-center gap-1.5 text-purple-400 hover:text-purple-300 mb-10 transition-colors cursor-pointer text-sm font-medium"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          {/* Badge showing selected round */}
          <div className="flex flex-col items-center mb-10">
            <div className="inline-flex items-center gap-2 bg-purple-900/30 border border-purple-700/30 rounded-full px-5 py-2 mb-5">
              <span className="text-purple-400">{getCategoryIcon(selectedControl!.icon)}</span>
              <span className="text-purple-300 font-semibold text-sm">{selectedControl!.name}</span>
              <span className="text-purple-600 text-sm">•</span>
              <span className="text-white font-bold text-sm">{selectedControl!.label}</span>
            </div>
            <h2 className="text-2xl font-bold text-white">Enter Player Names</h2>
            <p className="text-purple-400/50 text-sm mt-1">Who's playing today?</p>
          </div>

          {/* Name inputs — clean vertical stack */}
          <div className="flex flex-col gap-4 mb-8">
            {/* Player 1 */}
            <div className="flex items-center gap-3 bg-dark-800 border border-dark-600 rounded-2xl px-4 py-3.5 focus-within:border-purple-600 focus-within:ring-1 focus-within:ring-purple-600/40 transition-all">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-white">W</span>
              </div>
              <input
                type="text"
                placeholder="Player 1 (White)"
                value={player1Name}
                onChange={e => setPlayer1Name(e.target.value)}
                className="flex-1 bg-transparent text-white placeholder-purple-400/35 focus:outline-none text-base"
                autoFocus
              />
            </div>

            {/* Divider */}
            <div className="flex items-center justify-center py-1">
              <Swords className="w-5 h-5 text-purple-600/30" />
            </div>

            {/* Player 2 */}
            <div className="flex items-center gap-3 bg-dark-800 border border-dark-600 rounded-2xl px-4 py-3.5 focus-within:border-purple-600 focus-within:ring-1 focus-within:ring-purple-600/40 transition-all">
              <div className="w-9 h-9 rounded-xl bg-dark-600 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-purple-300">B</span>
              </div>
              <input
                type="text"
                placeholder="Player 2 (Black)"
                value={player2Name}
                onChange={e => setPlayer2Name(e.target.value)}
                className="flex-1 bg-transparent text-white placeholder-purple-400/35 focus:outline-none text-base"
              />
            </div>
          </div>

          {/* Start */}
          <button
            onClick={handleStartGame}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-purple-700 to-purple-600 text-white font-bold text-lg shadow-lg shadow-purple-900/40 hover:from-purple-600 hover:to-purple-500 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5" />
            Start Game
          </button>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════════
  // SCREEN 3 — Timer (playing / paused / finished)
  // ════════════════════════════════════════════
  const p1Name = player1Name || 'Player 1'
  const p2Name = player2Name || 'Player 2'
  const p1Low = player1Time < 30000 && player1Time > 0
  const p2Low = player2Time < 30000 && player2Time > 0
  const isPlaying = phase === 'playing'
  const isFinished = phase === 'finished'

  return (
    <div className="h-dvh bg-dark-950 flex flex-col select-none overflow-hidden">

      {/* ─── Player 2 (top half — rotated 180°) ─── */}
      <button
        id="player2-btn"
        onClick={() => handlePlayerTap(2)}
        disabled={isFinished}
        className={[
          'flex-1 flex flex-col items-center justify-center rotate-180 transition-colors duration-200 cursor-pointer relative',
          activePlayer === 2 && isPlaying ? 'bg-gradient-to-b from-purple-900/50 to-dark-900' : 'bg-dark-900',
          activePlayer === 2 && isPlaying ? 'animate-pulse-glow' : '',
          p2Low && activePlayer === 2 && isPlaying ? 'animate-timer-warning' : '',
          isFinished && winner === p2Name ? 'bg-gradient-to-b from-purple-900/30 to-dark-900' : '',
          isFinished && winner !== p2Name && player2Time <= 0 ? 'opacity-40' : '',
        ].join(' ')}
      >
        {isFinished && winner === p2Name && (
          <div className="flex items-center gap-2 text-yellow-400 mb-3">
            <Trophy className="w-5 h-5" />
            <span className="font-bold text-base">Winner!</span>
          </div>
        )}

        <div className="flex flex-col items-center">
          <span className="text-purple-400/50 text-xs font-semibold tracking-[0.15em] uppercase">{p2Name}</span>
          <span
            className={[
              'timer-digits font-extrabold leading-none mt-2',
              activePlayer === 2 && isPlaying ? 'text-white text-8xl' : 'text-purple-200/70 text-7xl',
              p2Low && activePlayer === 2 && isPlaying ? '!text-red-400' : '',
            ].join(' ')}
          >
            {formatTimeDetailed(player2Time)}
          </span>
          <span className="text-purple-500/40 text-[11px] mt-3 tracking-wide">MOVES: {player2Moves}</span>
        </div>

        {activePlayer === 2 && isPlaying && (
          <span className="absolute bottom-6 left-1/2 -translate-x-1/2 text-purple-400/40 text-[10px] tracking-widest animate-pulse">
            TAP TO END TURN
          </span>
        )}
      </button>

      {/* ─── Center Controls Bar ─── */}
      <div className="flex items-center justify-center gap-3 h-16 shrink-0 bg-dark-800 border-y border-dark-600/80 z-10">
        <button
          onClick={handleReset}
          className="w-11 h-11 rounded-xl bg-dark-700 border border-dark-600 flex items-center justify-center text-purple-400 hover:bg-dark-600 hover:text-purple-300 active:scale-90 transition-all cursor-pointer"
          title="Reset"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {!isFinished ? (
          <button
            onClick={handlePause}
            className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-700 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-purple-800/50 hover:from-purple-600 hover:to-purple-400 active:scale-90 transition-all cursor-pointer"
            title={phase === 'paused' ? 'Resume' : 'Pause'}
          >
            {phase === 'paused' ? <Play className="w-6 h-6" /> : <Pause className="w-6 h-6" />}
          </button>
        ) : (
          <button
            onClick={handleReset}
            className="h-14 px-6 rounded-2xl bg-gradient-to-br from-purple-700 to-purple-500 flex items-center justify-center gap-2 text-white font-bold shadow-lg shadow-purple-800/50 active:scale-90 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            New Game
          </button>
        )}

        <button
          onClick={handleReset}
          className="w-11 h-11 rounded-xl bg-dark-700 border border-dark-600 flex items-center justify-center text-purple-400 hover:bg-dark-600 hover:text-purple-300 active:scale-90 transition-all cursor-pointer"
          title="Back to menu"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* ─── Player 1 (bottom half) ─── */}
      <button
        id="player1-btn"
        onClick={() => handlePlayerTap(1)}
        disabled={isFinished}
        className={[
          'flex-1 flex flex-col items-center justify-center transition-colors duration-200 cursor-pointer relative',
          activePlayer === 1 && isPlaying ? 'bg-gradient-to-t from-purple-900/50 to-dark-900' : 'bg-dark-900',
          activePlayer === 1 && isPlaying ? 'animate-pulse-glow' : '',
          p1Low && activePlayer === 1 && isPlaying ? 'animate-timer-warning' : '',
          isFinished && winner === p1Name ? 'bg-gradient-to-t from-purple-900/30 to-dark-900' : '',
          isFinished && winner !== p1Name && player1Time <= 0 ? 'opacity-40' : '',
        ].join(' ')}
      >
        {isFinished && winner === p1Name && (
          <div className="flex items-center gap-2 text-yellow-400 mb-3">
            <Trophy className="w-5 h-5" />
            <span className="font-bold text-base">Winner!</span>
          </div>
        )}

        <div className="flex flex-col items-center">
          <span className="text-purple-400/50 text-xs font-semibold tracking-[0.15em] uppercase">{p1Name}</span>
          <span
            className={[
              'timer-digits font-extrabold leading-none mt-2',
              activePlayer === 1 && isPlaying ? 'text-white text-8xl' : 'text-purple-200/70 text-7xl',
              p1Low && activePlayer === 1 && isPlaying ? '!text-red-400' : '',
            ].join(' ')}
          >
            {formatTimeDetailed(player1Time)}
          </span>
          <span className="text-purple-500/40 text-[11px] mt-3 tracking-wide">MOVES: {player1Moves}</span>
        </div>

        {activePlayer === 1 && isPlaying && (
          <span className="absolute bottom-6 left-1/2 -translate-x-1/2 text-purple-400/40 text-[10px] tracking-widest animate-pulse">
            TAP TO END TURN
          </span>
        )}
      </button>
    </div>
  )
}

export default App
