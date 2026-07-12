import Avatar from './avatar/Avatar'
import { SettingsForm } from './SettingsPanel'
import { useSettings } from '../state/settingsStore'

export default function Onboarding() {
  const update = useSettings((s) => s.update)

  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-center gap-2 overflow-y-auto bg-[radial-gradient(1000px_700px_at_50%_20%,#1e1b4b,#070b16_75%)] px-4 py-8"
      data-testid="onboarding"
    >
      <div className="h-52 shrink-0">
        <Avatar />
      </div>
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl backdrop-blur">
        <h1 className="text-xl font-bold text-slate-100">Interactive AI</h1>
        <p className="mb-5 mt-1 text-sm text-slate-400">
          Talk to an AI that doesn't just answer — it <em>performs</em>: gestures, expressions and
          mood, in sync with every word.
        </p>
        <SettingsForm submitLabel="Start chatting" />
        <div className="mt-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs text-slate-500">or</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>
        <button
          onClick={() => update({ provider: 'demo', configured: true })}
          data-testid="try-demo"
          className="mt-4 w-full rounded-xl border border-indigo-400/40 px-4 py-2.5 text-sm font-semibold text-indigo-300 transition hover:bg-indigo-500/10"
        >
          Try the demo — no key needed
        </button>
      </div>
    </div>
  )
}
