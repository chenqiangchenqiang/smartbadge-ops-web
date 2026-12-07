import { createHashRouter, Navigate } from 'react-router-dom'
import OpsLayout from '../layouts/OpsLayout'
import Login from '../pages/Login'
import Dashboard from '../pages/dashboard/Dashboard'
import Tenants from '../pages/tenants/Tenants'
import Services from '../pages/services/Services'
import Assets from '../pages/assets/Assets'
import Jobs from '../pages/jobs/Jobs'
import Releases from '../pages/releases/Releases'
import Usage from '../pages/usage/Usage'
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
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'tenants', element: <Tenants /> },
      { path: 'services', element: <Services /> },
      { path: 'assets', element: <Assets /> },
      { path: 'jobs', element: <Jobs /> },
      { path: 'releases', element: <Releases /> },
      { path: 'usage', element: <Usage /> },
      { path: 'devices', element: <Devices /> },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
])

export default router
