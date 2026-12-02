import { SimulationNewChatPanel } from './simulationNewChat'

export function SimulationDockNewChat({ className }: { className?: string }) {
  return (
    <SimulationNewChatPanel compact className={className ?? 'min-h-0 flex-1'} />
  )
}