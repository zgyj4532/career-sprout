import { useNavigate } from 'react-router-dom'
import DiscoveryModal from '../components/DiscoveryModal'

export default function DiscoveryPage() {
  const navigate = useNavigate()
  return <DiscoveryModal open standalone onClose={() => navigate('/')} />
}
