import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// `!` ist hier vertretbar: das Element steht fest in index.html.
const wurzel = document.getElementById('root')!

createRoot(wurzel).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
