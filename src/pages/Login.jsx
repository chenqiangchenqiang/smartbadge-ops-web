import { useState } from 'react'
import { Card, Form, Input, Button, Typography, Space, message } from 'antd'
import { MobileOutlined, SafetyOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { sendSmsCode, login } from '../api/auth'
import { setAuth } from '../utils/auth'

export default function Login() {
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const [sending, setSending] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const handleSendCode = async () => {
    try {
      const phone = await form.validateFields(['phone'])
      setSending(true)
      await sendSmsCode(phone.phone)
      message.success('验证码已发送（白名单账号固定为 888）')
      let seconds = 60
      setCountdown(seconds)
      const timer = setInterval(() => {
        seconds -= 1
        setCountdown(seconds)
        if (seconds <= 0) clearInterval(timer)
      }, 1000)
    } catch (e) {
      if (e.errorFields) return
      message.error(e.message || '验证码发送失败')
    } finally {
      setSending(false)
    }
  }

  const handleLogin = async (values) => {
    try {
      setSubmitting(true)
      const data = await login(values.phone, values.code)
      const token = data?.token || ''
      if (!token) {
        message.error('登录响应缺少 token')
        return
      }
      if ((data?.user?.role ?? 0) < 90) {
        message.error('该账号不是运营方账号，无法登录运营后台')
        return
      }
      setAuth(token, values.phone)
      message.success('登录成功')
      navigate('/dashboard', { replace: true })
    } catch (e) {
      // 拦截器已弹出错误提示
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f9f0ff 0%, #efdbff 100%)',
      }}
    >
      <Card style={{ width: 380 }} variant="outlined">
        <Space direction="vertical" size={4} style={{ width: '100%', marginBottom: 24 }}>
          <Typography.Title level={4} style={{ margin: 0, textAlign: 'center' }}>
            智慧工牌 · 运营方后台
          </Typography.Title>
          <Typography.Text type="secondary" style={{ display: 'block', textAlign: 'center' }}>
            租户开通与设备交付（需运营方账号）
          </Typography.Text>
        </Space>
        <Form form={form} onFinish={handleLogin} size="large">
          <Form.Item
            name="phone"
            rules={[
              { required: true, message: '请输入手机号' },
              { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确' },
            ]}
          >
            <Input prefix={<MobileOutlined />} placeholder="手机号" maxLength={11} />
          </Form.Item>
          <Form.Item
            name="code"
            rules={[{ required: true, message: '请输入验证码' }]}
          >
            <Space.Compact style={{ width: '100%' }}>
              <Input
                prefix={<SafetyOutlined />}
                placeholder="短信验证码"
                maxLength={6}
                style={{ flex: 1 }}
              />
              <Button
                disabled={countdown > 0 || sending}
                onClick={handleSendCode}
                style={{ width: 120 }}
              >
                {countdown > 0 ? `${countdown}s 后重发` : sending ? '发送中' : '获取验证码'}
              </Button>
            </Space.Compact>
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block loading={submitting}>
              登 录
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}
