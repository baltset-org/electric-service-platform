import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginModal from '@/components/auth/LoginModal';

const Login = () => {
  const navigate = useNavigate();

  const handleSuccess = () => {
    navigate('/home');
  };

  const handleClose = () => {
    navigate('/');
  };

  return (
    <LoginModal 
      open={true} 
      onClose={handleClose}
      onSuccess={handleSuccess}
    />
  );
};

export default Login;