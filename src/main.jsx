import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { OverlayScrollbars } from 'overlayscrollbars'

import App from './App'
import { queryClient } from './lib/data'
import './styles/index.css'

// Phones and tablets already have slim scrollbars that hide themselves, so they keep them.
OverlayScrollbars.env().setDefaultInitialization({
  cancel: { nativeScrollbarsOverlaid: matchMedia('(pointer: coarse)').matches },
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
)
