/**
 * 音效：WebAudio 现场合成，不加载任何音频文件。
 * 浏览器禁止无手势自动播放时，AudioContext 会保持 suspended 并在下次手势时恢复；
 * 环境不支持 WebAudio（如单测）时全部调用安全空转。
 */

let audio: AudioContext | null = null
let enabled = true

function getAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audio) {
    const legacyWindow = window as Window & { webkitAudioContext?: typeof AudioContext }
    const AudioCtor = window.AudioContext ?? legacyWindow.webkitAudioContext
    if (!AudioCtor) return null
    try {
      audio = new AudioCtor()
    } catch {
      return null
    }
  }
  if (audio.state === 'suspended') {
    void audio.resume().catch(() => undefined)
  }
  return audio
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = 'sine',
  vol = 0.05,
  slideTo?: number,
  delay = 0,
): void {
  if (!enabled) return
  const ctx = getAudio()
  if (!ctx) return

  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + dur)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(start)
  osc.stop(start + dur + 0.03)
}

export const sfx = {
  setOn(value: boolean): void {
    enabled = Boolean(value)
  },
  isOn(): boolean {
    return enabled
  },
  click(): void {
    tone(620, 0.05, 'triangle', 0.018, 760)
  },
  select(): void {
    tone(520, 0.06, 'triangle', 0.028, 700)
  },
  hit(): void {
    tone(240, 0.16, 'triangle', 0.07, 80)
    tone(900, 0.09, 'sine', 0.03, 1320, 0.02)
  },
  miss(): void {
    tone(170, 0.28, 'sawtooth', 0.04, 62)
  },
  stamp(): void {
    tone(120, 0.24, 'sine', 0.09, 52)
  },
  win(): void {
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, index) => {
      tone(freq, 0.24, 'triangle', 0.05, freq, index * 0.09)
    })
  },
  levelup(): void {
    const notes = [392, 523, 659, 784, 1047]
    notes.forEach((freq, index) => {
      tone(freq, 0.5, 'sine', 0.05, freq, index * 0.11)
    })
  },
}
