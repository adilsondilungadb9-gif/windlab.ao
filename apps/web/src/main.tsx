import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './styles/main.css'
import './styles/workspace-redesign.css'
import './styles/feed-comments.css'
import './styles/member-directory.css'
import './styles/connections-layout.css'
import './styles/projects-layout.css'
import './styles/events-layout.css'
import './styles/responsive.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
