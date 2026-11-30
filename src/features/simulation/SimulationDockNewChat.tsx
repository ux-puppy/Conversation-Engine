import { OverlayScrollArea } from '../../components/ui/overlay-scroll-area'
import { SimulationNewChatPanel } from './simulationNewChat'

export function SimulationDockNewChat({ className }: { className?: string }) {
  return (
    <OverlayScrollArea className={className} viewportClassName="p-3">
      <SimulationNewChatPanel compact />
    </OverlayScrollArea>
  )
}