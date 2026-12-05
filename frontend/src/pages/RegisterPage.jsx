import AuthForm from '../components/AuthForm.jsx'

function RegisterPage({ onAuthenticated }) {
  return <AuthForm mode="register" onAuthenticated={onAuthenticated} />
}

export default RegisterPage
