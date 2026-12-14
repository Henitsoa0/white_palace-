import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useDroits } from '../admin/droits';

export function RouteProtegee({
  children,
  personnelSeulement = false,
  adminSeulement = false,
  clientSeulement = false,
  receptionSeulement = false,
  restaurantSeulement = false,
}) {
  const { utilisateur, chargement, estPersonnel } = useAuth();
  const droits = useDroits();
  const lieu = useLocation();

  if (chargement) {
    return <div className="pt-40 pb-20 text-center text-[#536E7B]">Chargement…</div>;
  }
  if (!utilisateur) {
    return <Navigate to="/connexion" replace state={{ retour: lieu.pathname }} />;
  }
  if (personnelSeulement && !estPersonnel) {
    return <Navigate to="/" replace />;
  }
  if (clientSeulement && estPersonnel) {
    return <Navigate to="/admin" replace />;
  }
  if (adminSeulement && !utilisateur?.roles?.includes('ROLE_ADMIN')) {
    return <Navigate to="/admin" replace />;
  }
  if (receptionSeulement && !droits.reception) {
    return <Navigate to={droits.restaurant ? '/admin/restaurant' : '/'} replace />;
  }
  if (restaurantSeulement && !droits.restaurant) {
    return <Navigate to={droits.reception ? '/admin/reservations' : '/'} replace />;
  }
  return children;
}