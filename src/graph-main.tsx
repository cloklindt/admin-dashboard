import React from 'react'
import ReactDOM from 'react-dom/client'
import SkillGraphPage from './pages/SkillGraphPage'
import './index.css'
import './graph-host.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <div className="app-layout graph-host-shell">
      <header className="graph-host-header">
        <p>Repository catalog <span>· Live telemetry unavailable</span></p>
        <a href="/login">Admin sign-in</a>
      </header>
      <main className="graph-host-content">
        <SkillGraphPage showUsage={false} />
      </main>
    </div>
  </React.StrictMode>,
)
