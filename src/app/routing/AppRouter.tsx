import App from '../../App';
import { MobileAuthBridgeView } from '../../components/MobileAuthBridgeView';
import { MOBILE_AUTH_ROUTE_PATH } from '../../utils/mobileAuthHandoff';
import { StartupScreen } from '../startup/StartupScreen';

export function AppRouter() {
  if (
    typeof window !== 'undefined' &&
    window.location.pathname === MOBILE_AUTH_ROUTE_PATH
  ) {
    return <MobileAuthBridgeView />;
  }

  return (
    <StartupScreen>
      <App />
    </StartupScreen>
  );
}
