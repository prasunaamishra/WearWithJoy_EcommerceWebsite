import AuthForm from '../components/AuthForm.jsx'

function LoginPage({ onAuthenticated }) {
  return <AuthForm mode="login" onAuthenticated={onAuthenticated} />
}

export default LoginPage
