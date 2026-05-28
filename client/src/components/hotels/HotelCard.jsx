import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Star, MapPin } from 'lucide-react';
import useAuthStore from '../../stores/authStore';
import toast from 'react-hot-toast';
import api from '../../services/api';

function HotelCard({ hotel, onFavoriteToggle }) {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const [isFavorite, setIsFavorite] = useState(hotel.isFavorite || false);
  const [imageError, setImageError] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const getImageSrc = () => {
    const image = hotel.images?.[0];
    if (!image || imageError) return '/placeholder-hotel.jpg';
    if (image.startsWith('http')) return image;
    return `http://localhost:5000${image}`;
  };

  const handleFavoriteClick = async (e) => {
    e.stopPropagation();

    if (isAdmin) {
      toast.error('Favorites are only available for clients');
      return;
    }

    if (!isAuthenticated) {
      toast.error('Please log in to save favorites');
      navigate('/login');
      return;
    }

    if (favoriteLoading) return;

    try {
      setFavoriteLoading(true);

      if (isFavorite) {
        await api.delete(`/users/favorites/${hotel._id}`);
        setIsFavorite(false);
        toast.success('Removed from favorites');
        onFavoriteToggle?.(hotel._id, false);
      } else {
        await api.post(`/users/favorites/${hotel._id}`);
        setIsFavorite(true);
        toast.success('Added to favorites');
        onFavoriteToggle?.(hotel._id, true);
      }
    } catch (error) {
      console.error('Favorite toggle failed:', error);
      toast.error(error.response?.data?.message || 'Failed to update favorites');
    } finally {
      setFavoriteLoading(false);
    }
  };

  const handleClick = () => {
    navigate(`/hotels/${hotel._id}`);
  };

  return (
    <div onClick={handleClick} className="group cursor-pointer">
      <div className="relative aspect-[4/3] rounded-xl overflow-hidden mb-3">
        <img
          src={getImageSrc()}
          alt={hotel.name}
          onError={() => setImageError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {!isAdmin && (
          <button
          onClick={handleFavoriteClick}
          disabled={favoriteLoading}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white transition-colors shadow-sm disabled:opacity-50"
          >
            <Heart
            className={`w-5 h-5 ${
              isFavorite ? 'fill-brand text-brand' : 'text-gray-600'
            }`}
            />
            </button>
          )}
      </div>

      <div>
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-semibold text-gray-900 group-hover:text-brand transition-colors line-clamp-1">
            {hotel.name}
          </h3>

          <div className="flex items-center gap-1 flex-shrink-0">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span className="text-sm font-medium text-gray-900">
              {hotel.rating > 0 ? hotel.rating.toFixed(1) : 'New'}
            </span>
            {(hotel.totalReviews || hotel.reviewCount) ? (
  <span className="text-sm text-gray-500">
    ({hotel.totalReviews || hotel.reviewCount})
  </span>
) : null}
          </div>
        </div>

        <div className="flex items-center gap-1 text-gray-500 mb-2">
          <MapPin className="w-4 h-4" />
          <span className="text-sm">{hotel.location}</span>
        </div>

        <p className="text-gray-900">
          <span className="font-semibold">${hotel.pricePerNight}</span>
          <span className="text-gray-500"> / night</span>
        </p>
      </div>
    </div>
  );
}

export default HotelCard;