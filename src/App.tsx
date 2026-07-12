import ChatScreen from './components/ChatScreen'
import Onboarding from './components/Onboarding'
import { useSettings } from './state/settingsStore'

export default function App() {
  const configured = useSettings((s) => s.configured)
  return configured ? <ChatScreen /> : <Onboarding />
}
