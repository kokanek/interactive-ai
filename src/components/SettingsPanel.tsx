import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { stopStreaming } from '../lib/conversation'
import { playback } from '../lib/playback'
import { DEFAULT_MODELS, PROVIDER_LABELS, PROVIDERS, type Provider } from '../lib/providers'
import { SpeechQueue } from '../lib/speech'
import { useAvatar } from '../state/avatarStore'
import { useChat } from '../state/chatStore'
import { useSettings } from '../state/settingsStore'

export default function SettingsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed inset-y-0 right-0 z-50 w-[min(380px,92vw)] overflow-y-auto bg-slate-900 p-6 shadow-2xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            data-testid="settings-panel"
          >
            <SettingsForm onClose={onClose} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

export function SettingsForm({
  onClose,
  submitLabel = 'Save',
}: {
  onClose?: () => void
  submitLabel?: string
}) {
  const settings = useSettings()
  const [provider, setProvider] = useState<Provider>(settings.provider)
  const [apiKey, setApiKey] = useState(settings.apiKey)
  const [model, setModel] = useState(settings.model)
  const [voiceOn, setVoiceOn] = useState(settings.voiceOn)

  const needsKey = provider !== 'demo'
  const canSave = !needsKey || apiKey.trim().length > 0

  const save = () => {
    settings.update({ provider, apiKey: apiKey.trim(), model: model.trim(), voiceOn, configured: true })
    onClose?.()
  }

  const clearConversation = () => {
    stopStreaming()
    playback.interrupt()
    useChat.getState().clear()
    useAvatar.getState().reset()
  }

  return (
    <div className="flex flex-col gap-5 text-slate-200">
      <div>
        <h2 className="text-lg font-semibold">Settings</h2>
        <p className="mt-1 text-xs text-slate-400">
          Your key is stored only in this browser (localStorage) and is sent directly to the
          provider you pick — there is no backend.
        </p>
      </div>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Provider</span>
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value as Provider)}
          data-testid="provider-select"
          className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2.5 outline-none focus:border-indigo-400"
        >
          {PROVIDERS.map((p) => (
            <option key={p} value={p}>
              {PROVIDER_LABELS[p]}
            </option>
          ))}
        </select>
      </label>

      {needsKey && (
        <>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">API key</span>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'anthropic' ? 'sk-ant-…' : provider === 'openai' ? 'sk-…' : 'vck_…'}
              data-testid="api-key-input"
              autoComplete="off"
              className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2.5 font-mono text-[13px] outline-none focus:border-indigo-400"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Model</span>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={DEFAULT_MODELS[provider]}
              data-testid="model-input"
              className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2.5 font-mono text-[13px] outline-none focus:border-indigo-400"
            />
            <span className="text-xs text-slate-500">Leave empty for the default.</span>
          </label>
        </>
      )}

      <label className="flex items-center justify-between gap-3 text-sm">
        <span>
          <span className="font-medium">Voice</span>
          <span className="block text-xs text-slate-500">
            {SpeechQueue.supported
              ? 'Speak replies aloud with your browser voice.'
              : 'Not supported in this browser.'}
          </span>
        </span>
        <button
          role="switch"
          aria-checked={voiceOn}
          disabled={!SpeechQueue.supported}
          onClick={() => setVoiceOn((v) => !v)}
          data-testid="voice-toggle"
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${voiceOn ? 'bg-indigo-500' : 'bg-slate-700'} disabled:opacity-40`}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${voiceOn ? 'left-6' : 'left-1'}`}
          />
        </button>
      </label>

      <button
        onClick={save}
        disabled={!canSave}
        data-testid="save-settings"
        className="rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-40"
      >
        {submitLabel}
      </button>

      {onClose && (
        <button
          onClick={clearConversation}
          className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5"
        >
          Clear conversation
        </button>
      )}
    </div>
  )
}
