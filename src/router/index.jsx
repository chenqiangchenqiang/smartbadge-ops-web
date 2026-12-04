import { createHashRouter, Navigate } from 'react-router-dom'
import OpsLayout from '../layouts/OpsLayout'
import Login from '../pages/Login'
import Tenants from '../pages/tenants/Tenants'
import Devices from '../pages/devices/Devices'
import { isLoggedIn } from '../utils/auth'

function RequireAuth({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />
  }
  return children
}

const router = createHashRouter([
  { path: '/login', element: <Login /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <OpsLayout />
      </RequireAuth>
    ),
    children: [
      { path: 'tenants', element: <Tenants /> },
      { path: 'devices', element: <Devices /> },
    ],
  },
  { path: '*', element: <Navigate to="/tenants" replace /> },
])

export default router
