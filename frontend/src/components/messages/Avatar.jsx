import { API_URL } from '../../config';

function Avatar({ user, size = 'md' }) {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base' };
  if (user?.photo_profil) {
    return (
      <img
        src={`${API_URL}/uploads/profiles/${user.photo_profil}`}
        alt={user.prenom}
        className={`${sizes[size]} rounded-full object-cover flex-shrink-0`}
      />
    );
  }
  return (
    <div className={`${sizes[size]} rounded-full bg-[#00B894] flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {user?.prenom?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

export default Avatar;
