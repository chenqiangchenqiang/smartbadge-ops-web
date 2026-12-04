import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { RouterProvider } from 'react-router-dom'
import router from './router'

dayjs.locale('zh-cn')

export default function App() {
  return (
    <ConfigProvider locale={zhCN} theme={{ token: { colorPrimary: '#722ed1' } }}>
      <RouterProvider router={router} />
    </ConfigProvider>
  )
}
