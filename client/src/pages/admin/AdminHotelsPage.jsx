import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, MapPin, Star } from 'lucide-react';
import api from '../../services/api';

export default function AdminHotelsPage() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);
  const [deleteModalId, setDeleteModalId] = useState(null);

  useEffect(() => {
    fetchHotels();
  }, []);

  const getImageUrl = (image) => {
  if (!image) {
    return 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=100';
  }

  // Si c'est déjà une URL complète
  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }

  // Si l'image vient du backend local
  return `http://localhost:5000${image}`;
  };

  const fetchHotels = async () => {
    try {
      setLoading(true);
      const response = await api.get('/hotels?limit=100&sort=-createdAt');
      setHotels(response.data.data.hotels || []);
    } catch (err) {
      console.error('Failed to fetch hotels:', err);
      setHotels([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (hotelId) => {
    try {
      await api.delete(`/hotels/${hotelId}`);
      setHotels((prev) => prev.filter((h) => h._id !== hotelId));
      setDeleteModalId(null);
    } catch (err) {
      console.error('Failed to delete hotel:', err);
      alert(err.response?.data?.message || 'Failed to delete hotel');
    }
  };

  const displayHotels = hotels.filter((h) =>
    h.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Hotels</h1>
        <button
          onClick={() => {
            setEditingHotel(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors"
        >
          <Plus className="h-5 w-5" />
          Add Hotel
        </button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search hotels..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Hotel</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Location</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Price</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Rating</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Rooms</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Status</th>
                <th className="text-right px-6 py-4 text-sm font-medium text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {displayHotels.map((hotel) => (
                <tr key={hotel._id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img
                      src={getImageUrl(hotel.images?.[0])}
                      alt={hotel.name}
                      className="w-12 h-12 rounded-lg object-cover"
                      onError={(e) => {
                        e.currentTarget.src = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=100';
                        }}
                        />
                      <span className="font-medium text-slate-900">{hotel.name}</span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-slate-600">
                      <MapPin className="h-4 w-4" />
                      {hotel.location || 'No location'}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    ${hotel.pricePerNight || 0}
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                      <span className="font-medium">{Number(hotel.rating || 0).toFixed(1)}</span>
                    </div>
                  </td>

                  <td className="px-6 py-4 text-slate-600">{hotel.totalRooms || 0}</td>

                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        hotel.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : hotel.status === 'maintenance'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {hotel.status}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingHotel(hotel);
                          setShowModal(true);
                        }}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteModalId(hotel._id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {displayHotels.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-slate-500">
                    No hotels found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <HotelModal
          hotel={editingHotel}
          onClose={() => setShowModal(false)}
          onSave={fetchHotels}
        />
      )}

      {deleteModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete Hotel</h3>
            <p className="text-slate-600 mb-6">
              Are you sure you want to delete this hotel?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteModalId(null)}
                className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteModalId)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HotelModal({ hotel, onClose, onSave }) {
  const [formData, setFormData] = useState({
  name: hotel?.name || '',
  description: hotel?.description || '',
  location: hotel?.location || '',
  address: hotel?.address || '',
  pricePerNight: hotel?.pricePerNight || '',
  status: hotel?.status || 'active',
  oldImages: hotel?.images || [],
  newImages: [null],
  amenities: hotel?.amenities?.length ? hotel.amenities.join(', ') : '',
});

  const [loading, setLoading] = useState(false);
  const getImageUrl = (image) => {
  if (!image) {
    return 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=100';
  }

  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }

  return `http://localhost:5000${image}`;
};
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = new FormData();
      payload.append('name', formData.name);
      payload.append('description', formData.description);
      payload.append('location', formData.location);
      payload.append('address', formData.address);
      payload.append('pricePerNight', Number(formData.pricePerNight));
      payload.append('status', formData.status);
      payload.append('amenities', formData.amenities);
      payload.append('oldImages', JSON.stringify(formData.oldImages));

formData.newImages
  .filter(Boolean)
  .forEach((image) => {
    payload.append('images', image);
  });

      if (hotel) {
        await api.put(`/hotels/${hotel._id}`, payload);
      } else {
        await api.post('/hotels', payload);
      }

      onSave();
      onClose();
    } catch (err) {
      console.error('Failed to save hotel:', err);
      alert(err.response?.data?.message || 'Failed to save hotel');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-bold text-slate-900">
            {hotel ? 'Edit Hotel' : 'Add New Hotel'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Hotel Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              rows={3}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg resize-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              placeholder="Tunis, Tunisia"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Price Per Night</label>
            <input
              type="number"
              value={formData.pricePerNight}
              onChange={(e) => setFormData((prev) => ({ ...prev, pricePerNight: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              required
              min="0"
            />
          </div>

        <div>
  <label className="block text-sm font-medium text-slate-700 mb-2">
    Hotel Images
  </label>

  {formData.oldImages.length > 0 && (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
      {formData.oldImages.map((image, index) => (
        <div key={index} className="relative group">
          <img
            src={getImageUrl(image)}
            alt={`Hotel image ${index + 1}`}
            className="w-full h-28 object-cover rounded-xl border border-slate-200"
          />

          <button
            type="button"
            onClick={() =>
              setFormData((prev) => ({
                ...prev,
                oldImages: prev.oldImages.filter((_, i) => i !== index),
              }))
            }
            className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )}

  <div className="space-y-3">
    {formData.newImages.map((image, index) => (
      <div key={index} className="flex items-center gap-3">
        <label className="flex-1 flex items-center justify-center h-24 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition">
          <div className="text-center">
            <p className="text-sm font-medium text-slate-700">
              {image ? image.name : `Click to upload new image ${index + 1}`}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              PNG, JPG, JPEG or WEBP
            </p>
          </div>

          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files[0];
              if (!file) return;

              setFormData((prev) => {
                const updatedImages = [...prev.newImages];
                updatedImages[index] = file;

                return {
                  ...prev,
                  newImages: updatedImages,
                };
              });
            }}
          />
        </label>

        {formData.newImages.length > 1 && (
          <button
            type="button"
            onClick={() =>
              setFormData((prev) => ({
                ...prev,
                newImages: prev.newImages.filter((_, i) => i !== index),
              }))
            }
            className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
          >
            Remove
          </button>
        )}
      </div>
    ))}

    <button
      type="button"
      onClick={() =>
        setFormData((prev) => ({
          ...prev,
          newImages: [...prev.newImages, null],
        }))
      }
      className="flex items-center justify-center gap-2 w-full py-3 border border-dashed border-teal-400 text-teal-600 rounded-xl hover:bg-teal-50"
    >
      <Plus className="h-5 w-5" />
      Add another image
    </button>
  </div>
</div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Amenities (comma separated)</label>
            <input
              type="text"
              value={formData.amenities}
              onChange={(e) => setFormData((prev) => ({ ...prev, amenities: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              placeholder="wifi, pool, parking"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
            >
              {loading ? 'Saving...' : hotel ? 'Update Hotel' : 'Create Hotel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}