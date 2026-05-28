import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, BedDouble, Users, Building2 } from 'lucide-react';
import api from '../../services/api';

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [selectedHotel, setSelectedHotel] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [deleteModalId, setDeleteModalId] = useState(null);

  useEffect(() => {
    fetchHotels();
  }, []);

  useEffect(() => {
    if (hotels.length > 0) {
      fetchRooms(selectedHotel || hotels[0]._id);
    } else {
      setLoading(false);
    }
  }, [hotels, selectedHotel]);

  const getImageUrl = (image) => {
    if (!image) {
      return 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=400';
    }

    if (image.startsWith('http://') || image.startsWith('https://')) {
      return image;
    }

    return `http://localhost:5000${image}`;
  };

  const fetchHotels = async () => {
    try {
      const response = await api.get('/hotels');
      const hotelsData = response.data?.data?.hotels || [];
      setHotels(hotelsData);

      if (hotelsData.length > 0 && !selectedHotel) {
        setSelectedHotel(hotelsData[0]._id);
      }
    } catch (err) {
      console.error('Failed to fetch hotels:', err);
      setHotels([]);
      setLoading(false);
    }
  };

  const fetchRooms = async (hotelId) => {
    if (!hotelId) return;

    try {
      setLoading(true);
      const response = await api.get(`/rooms/hotel/${hotelId}`);
      setRooms(response.data?.data?.rooms || []);
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (roomId) => {
    try {
      await api.delete(`/rooms/${roomId}`);
      setRooms((prev) => prev.filter((room) => room._id !== roomId));
      setDeleteModalId(null);
    } catch (err) {
      console.error('Failed to delete room:', err);
      alert(err.response?.data?.message || 'Failed to delete room');
    }
  };

  const displayRooms = rooms.filter((room) => {
    const search = searchQuery.toLowerCase();
    return (
      room.name?.toLowerCase().includes(search) ||
      room.type?.toLowerCase().includes(search) ||
      room.beds?.toLowerCase().includes(search)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Rooms</h1>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedHotel}
            onChange={(e) => setSelectedHotel(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
          >
            {hotels.map((hotel) => (
              <option key={hotel._id} value={hotel._id}>
                {hotel.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setEditingRoom(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Add Room
          </button>
        </div>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search rooms..."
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
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Room</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Type</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Price</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Capacity</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Beds</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-600">Status</th>
                <th className="text-right px-6 py-4 text-sm font-medium text-slate-600">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {displayRooms.map((room) => (
                <tr key={room._id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={getImageUrl(room.images?.[0])}
                        alt={room.name}
                        className="w-12 h-12 rounded-lg object-cover"
                        onError={(e) => {
                          e.currentTarget.src =
                            'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=400';
                        }}
                      />
                      <div>
                        <p className="font-medium text-slate-900">{room.name}</p>
                        <p className="text-xs text-slate-500">{room.size || 0} m²</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 text-slate-600 capitalize">{room.type}</td>
                  <td className="px-6 py-4 text-slate-600">${room.price}</td>

                  <td className="px-6 py-4 text-slate-600">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {room.capacity}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    <div className="flex items-center gap-1">
                      <BedDouble className="h-4 w-4" />
                      {room.beds}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        room.status === 'available'
                          ? 'bg-green-100 text-green-700'
                          : room.status === 'maintenance'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {room.status}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingRoom(room);
                          setShowModal(true);
                        }}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => setDeleteModalId(room._id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {displayRooms.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-slate-500">
                    No rooms found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <RoomModal
          room={editingRoom}
          hotels={hotels}
          selectedHotel={selectedHotel}
          onClose={() => setShowModal(false)}
          onSave={() => fetchRooms(selectedHotel)}
        />
      )}

      {deleteModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete Room</h3>
            <p className="text-slate-600 mb-6">
              Are you sure you want to delete this room?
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

function RoomModal({ room, hotels, selectedHotel, onClose, onSave }) {
  const [formData, setFormData] = useState({
    hotelId: room?.hotel?._id || room?.hotel || selectedHotel || '',
    name: room?.name || '',
    type: room?.type || 'standard',
    description: room?.description || '',
    price: room?.price || '',
    capacity: room?.capacity || 1,
    beds: room?.beds || '',
    size: room?.size || '',
    amenities: room?.amenities?.length ? room.amenities.join(', ') : '',
    image: null,
    status: room?.status || 'available',
  });

  const [loading, setLoading] = useState(false);

const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);

  try {
    const payload = new FormData();

    payload.append('hotelId', formData.hotelId);
    payload.append('name', formData.name);
    payload.append('type', formData.type);
    payload.append('description', formData.description);
    payload.append('price', Number(formData.price));
    payload.append('capacity', Number(formData.capacity));
    payload.append('beds', formData.beds);
    payload.append('size', Number(formData.size || 0));
    payload.append('status', formData.status);
    payload.append('amenities', formData.amenities);

    if (formData.image) {
      payload.append('image', formData.image);
    }

    if (room) {
      await api.put(`/rooms/${room._id}`, payload);
    } else {
      await api.post('/rooms', payload);
    }

    onSave();
    onClose();
  } catch (err) {
    console.error('Failed to save room:', err);
    alert(err.response?.data?.message || 'Failed to save room');
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-bold text-slate-900">
            {room ? 'Edit Room' : 'Add New Room'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Hotel</label>
            <select
              value={formData.hotelId}
              onChange={(e) => setFormData((prev) => ({ ...prev, hotelId: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              required
            >
              <option value="">Select Hotel</option>
              {hotels.map((hotel) => (
                <option key={hotel._id} value={hotel._id}>
                  {hotel.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Room Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value }))}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                <option value="standard">Standard</option>
                <option value="deluxe">Deluxe</option>
                <option value="suite">Suite</option>
                <option value="presidential">Presidential</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Price</label>
              <input
                type="number"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Capacity</label>
              <input
                type="number"
                min="1"
                value={formData.capacity}
                onChange={(e) => setFormData((prev) => ({ ...prev, capacity: e.target.value }))}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Beds</label>
              <input
                type="text"
                value={formData.beds}
                onChange={(e) => setFormData((prev) => ({ ...prev, beds: e.target.value }))}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                placeholder="1 King Bed"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Size (m²)</label>
              <input
                type="number"
                min="0"
                value={formData.size}
                onChange={(e) => setFormData((prev) => ({ ...prev, size: e.target.value }))}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
  <label className="block text-sm font-medium text-slate-700 mb-2">
    Room Image
  </label>

  <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition">
    <div className="flex flex-col items-center justify-center">
      <p className="text-sm font-medium text-slate-700">
        Click to upload image
      </p>
      <p className="text-xs text-slate-500 mt-1">
        PNG, JPG, JPEG or WEBP
      </p>

      {formData.image && (
        <p className="mt-2 text-sm text-teal-600 font-medium">
          {formData.image.name}
        </p>
      )}
    </div>

    <input
      type="file"
      accept="image/*"
      className="hidden"
      onChange={(e) =>
        setFormData((prev) => ({
          ...prev,
          image: e.target.files[0],
        }))
      }
    />
  </label>
</div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Amenities (comma separated)
            </label>
            <input
              type="text"
              value={formData.amenities}
              onChange={(e) => setFormData((prev) => ({ ...prev, amenities: e.target.value }))}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              placeholder="wifi, ac, tv, minibar"
            />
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
              {loading ? 'Saving...' : room ? 'Update Room' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}