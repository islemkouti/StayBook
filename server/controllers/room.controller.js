import Room from '../models/Room.model.js';
import Hotel from '../models/Hotel.model.js';
import Booking from '../models/Booking.model.js';

// @desc    Get rooms by hotel
// @route   GET /api/rooms/hotel/:hotelId
// @access  Public
export const getRoomsByHotel = async (req, res) => {
  try {
    const { hotelId } = req.params;
    const { checkIn, checkOut, guests } = req.query;

    // TODO: Fetch rooms from database
     let query = Room.find({ hotel: hotelId });
    
     if (guests) {
       query = query.where('capacity').gte(guests);
     }

    // 2️⃣ Exécuter la query
     let rooms = await query;
    
    // TODO: Check availability for given dates
     if (checkIn && checkOut) {
       const start = new Date(checkIn);
       const end = new Date(checkOut);
       const roomIds = rooms.map(r => r._id);
       const bookings = await Booking.find({
        room: { $in: roomIds },
        status: { $ne: 'cancelled' },
        checkIn: { $lt: end },
        checkOut: { $gt: start },
      });
    //   // Filter out booked rooms
          const bookedRoomIds = bookings.map(b => b.room.toString());
          rooms = rooms.filter(r => !bookedRoomIds.includes(r._id.toString()));
    }

    res.json({
      success: true,
      data: { rooms },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching rooms',
      error: error.message,
    });
  }
};

// @desc    Get single room
// @route   GET /api/rooms/:id
// @access  Public
export const getRoom = async (req, res) => {
  try {
    const { id } = req.params;

    // TODO: Fetch room from database
     const room = await Room.findById(id).populate('hotel');
     if (!room) {
       return res.status(404).json({
         success: false,
         message: 'Room not found',
       });
     }

    res.json({
      success: true,
      data: { room },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching room',
      error: error.message,
    });
  }
};

// @desc    Check room availability
// @route   GET /api/rooms/:id/availability
// @access  Public
export const checkRoomAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    const { checkIn, checkOut } = req.query;

    if (!checkIn || !checkOut) {
      return res.status(400).json({
        success: false,
        message: 'Check-in and check-out dates are required',
      });
    }

    // TODO: Check bookings for this room in the date range
     const bookings = await Booking.find({
       room: id,
       status: { $ne: 'cancelled' },
       $or: [
         { checkIn: { $lt: new Date(checkOut), $gte: new Date(checkIn) } },
         { checkOut: { $gt: new Date(checkIn), $lte: new Date(checkOut) } },
         { checkIn: { $lte: new Date(checkIn) }, checkOut: { $gte: new Date(checkOut) } },
       ],
     });
     const isAvailable = bookings.length === 0;

    res.json({
      success: true,
      data: {
        roomId: id,
        checkIn,
        checkOut,
        available: isAvailable,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error checking availability',
      error: error.message,
    });
  }
};

// @desc    Create room (Admin only)
// @route   POST /api/rooms
// @access  Private/Admin
export const createRoom = async (req, res) => {
  try {
    const { hotelId, name, type, description, price, capacity, beds, size, amenities, images } = req.body;
    const imagePath = req.file ? `/images/${req.file.filename}` : null;

    // TODO: Verify hotel exists
     const hotel = await Hotel.findById(hotelId);
     if (!hotel) {
       return res.status(404).json({
         success: false,
         message: 'Hotel not found',
       });
     }

    // TODO: Create room in database
     const room = await Room.create({
       hotel: hotelId,
       name,
       type,
       description,
       price,
       capacity,
       beds,
       size,
       amenities,
       images: imagePath ? [imagePath] : [],
     });

    // TODO: Update hotel room count
     await Hotel.findByIdAndUpdate(hotelId, { $inc: { totalRooms: 1 } });

    res.status(201).json({
      success: true,
      message: 'Room created successfully',
      data: { room},
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating room',
      error: error.message,
    });
  }
};

// @desc    Update room (Admin only)
// @route   PUT /api/rooms/:id
// @access  Private/Admin
export const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;

const updateData = { ...req.body };

if (req.file) {
  updateData.images = [`/images/${req.file.filename}`];
}

if (updateData.amenities && typeof updateData.amenities === 'string') {
  updateData.amenities = updateData.amenities
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
}

    // TODO: Update room in database
     const room = await Room.findByIdAndUpdate(id, updateData, {
       new: true,
       runValidators: true,
     });
     if (!room) {
       return res.status(404).json({
         success: false,
         message: 'Room not found',
       });
     }

    res.json({
      success: true,
      message: 'Room updated successfully',
      data: { room },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating room',
      error: error.message,
    });
  }
};

// @desc    Delete room (Admin only)
// @route   DELETE /api/rooms/:id
// @access  Private/Admin
export const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;

    // TODO: Check for active bookings
     const activeBookings = await Booking.find({
       room: id,
       status: { $in: ['pending', 'confirmed'] },
       checkOut: { $gte: new Date() },
     });
     if (activeBookings.length > 0) {
       return res.status(400).json({
         success: false,
         message: 'Cannot delete room with active bookings',
       });
     }

    // TODO: Delete room from database
     const room = await Room.findByIdAndDelete(id);
     if (!room) {
       return res.status(404).json({
         success: false,
         message: 'Room not found',
       });
     }

    // TODO: Update hotel room count
     await Hotel.findByIdAndUpdate(room.hotel, { $inc: { totalRooms: -1 } });

    res.json({
      success: true,
      message: 'Room deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting room',
      error: error.message,
    });
  }
};
