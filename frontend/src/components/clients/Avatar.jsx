import { API_URL } from '../../config';

function Avatar({ user, size = 'md' }) {
  const cls = size === 'sm' ? 'w-9 h-9 text-sm' : 'w-11 h-11 text-base';
  if (user?.photo_profil) {
    return <img src={`${API_URL}/uploads/profiles/${user.photo_profil}`} alt={user.prenom} className={`${cls} rounded-full object-cover flex-shrink-0`} />;
  }
  return (
    <div className={`${cls} rounded-full bg-[#1A2E4A] flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {user?.prenom?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

export default Avatar;
