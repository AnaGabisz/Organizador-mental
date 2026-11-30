import { Navigate, Route, Routes } from 'react-router-dom'
import { BottomNav, ErrorBar } from './components/ui'
import { useAuth } from './lib/auth'
import Login from './pages/Login'
import Home from './pages/Home'
import Temas from './pages/Temas'
import Agenda from './pages/Agenda'
import EmBreve from './pages/EmBreve'
import Cardapio from './pages/comida/Cardapio'
import Receitas from './pages/comida/Receitas'
import ReceitaDetalhe from './pages/comida/ReceitaDetalhe'
import Preparo from './pages/comida/Preparo'
import Mercado from './pages/comida/Mercado'
import PerfilAlimentar from './pages/comida/PerfilAlimentar'

export default function App() {
  const { ready, userId } = useAuth()
  if (!ready) return <div className="center-screen"><p className="muted">Carregando…</p></div>
  if (!userId) return <Login />
  return (
    <div className="app">
      <ErrorBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/temas" element={<Temas />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/comida" element={<Cardapio />} />
        <Route path="/comida/receitas" element={<Receitas />} />
        <Route path="/comida/receitas/:id" element={<ReceitaDetalhe />} />
        <Route path="/comida/preparo" element={<Preparo />} />
        <Route path="/comida/mercado" element={<Mercado />} />
        <Route path="/comida/perfil" element={<PerfilAlimentar />} />
        <Route path="/treino" element={<EmBreve nome="Treino" />} />
        <Route path="/estudos" element={<EmBreve nome="Estudos e trabalho" />} />
        <Route path="/financas" element={<EmBreve nome="Finanças" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </div>
  )
}
