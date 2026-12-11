import { render, screen } from '@testing-library/react'
import { test, expect } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import App from './App'

test('renders the Evently navigation', () => {
  render(
    <MemoryRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
  expect(screen.getAllByText('Evently').length).toBeGreaterThan(0)
})
