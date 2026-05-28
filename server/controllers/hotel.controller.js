import Hotel from '../models/Hotel.model.js';
import Booking from '../models/Booking.model.js';
import Room from '../models/Room.model.js';
import Review from '../models/Review.model.js';
import mongoose from 'mongoose';
// @desc    Get all hotels with search and filters
// @route   GET /api/hotels
// @access  Public
export const getHotels = async (req, res) => {
  try {
    const {
      location,
      checkIn,
      checkOut,
      guests,
      rooms,
      minPrice,
      maxPrice,
      rating,
      amenities,
      page = 1,
      limit = 10,
      sort = '-rating',
    } = req.query;

    // Fetch hotels from database with filters
     let query = Hotel.find();
    
     if (location) {
       const searchRegex = new RegExp(location.trim().split(/\s+/).join('|'),'i');
       query = query.where('location').regex(searchRegex);
     }
     if (minPrice) {
       query = query.where('pricePerNight').gte(minPrice);
     }
     if (maxPrice) {
       query = query.where('pricePerNight').lte(maxPrice);
     }
     if (rating) {
       query = query.where('rating').gte(rating);
     }
      if (amenities) {
       const amenitiesArray = amenities.split(',').map(a => new RegExp(a, 'i'));
       query = query.where('amenities').all(amenitiesArray);}
     //if (guests) {
       //query = query.where('maxGuests').gte(Number(guests));}

     if (rooms) {
       query = query.where('totalRooms').gte(Number(rooms));}
      
      // Filtrage disponibilité réelle
if (checkIn && checkOut) {
  const startDate = new Date(checkIn);
  const endDate = new Date(checkOut);

  const overlappingBookings = await Booking.find({
    status: { $ne: 'cancelled' },
    checkIn: { $lt: endDate },
    checkOut: { $gt: startDate },
  }).select('room');

  const bookedRoomIds = overlappingBookings.map((b) => b.room);

  const availableRooms = await Room.find({
    _id: { $nin: bookedRoomIds },
  }).select('hotel');

  const availableHotelIds = [
    ...new Set(availableRooms.map((r) => r.hotel.toString())),
  ];

  if (availableHotelIds.length > 0) {
    query = query.where('_id').in(availableHotelIds);
  }
}


    // Pagination
     const skip = (Number(page - 1)) * Number(limit);
    
     const hotels = await query
    .sort(sort)
    .skip(skip)
    .limit(Number(limit));

    const total = await Hotel.countDocuments(query.getQuery());
    
    res.json({
      success: true,
      data: {
        hotels,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching hotels',
      error: error.message,
    });
  }
};

// @desc    Get featured hotels
// @route   GET /api/hotels/featured
// @access  Public
export const getFeaturedHotels = async (req, res) => {
  try {
    // Fetch featured hotels from database
    const featuredHotels = await Hotel.find({ featured: true }).limit(6);

    res.json({
      success: true,
      data: { hotels: featuredHotels },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching featured hotels',
      error: error.message,
    });
  }
};

// @desc    Get single hotel by ID
// @route   GET /api/hotels/:id
// @access  Public
export const getHotel = async (req, res) => {
  try {
    const { id } = req.params;
    // Fetch hotel from database with rooms and reviews
     const hotel = await Hotel.findById(id)
       .populate('rooms')
       .populate({
         path: 'reviews',
         populate: { path: 'user', select: 'name' }
       });
     if (!hotel) {
       return res.status(404).json({
         success: false,
         message: 'Hotel not found',
       });
     }

    res.json({
      success: true,
      data: { hotel },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching hotel',
      error: error.message,
    });
  }
};

// @desc    Create new hotel (Admin only)
// @route   POST /api/hotels
// @access  Private/Admin
export const createHotel = async (req, res) => {
  try {
    const { name, description, location, address, images, pricePerNight, amenities } = req.body;
    const imagePaths = req.files?.map((file) => `/images/${file.filename}`) || [];

    // Create hotel in database
     const hotel = await Hotel.create({
      name,
      description,
      location,
      address,
      images: imagePaths,
      pricePerNight,
      amenities: Array.isArray(amenities)
      ? amenities
      : amenities
      ? amenities.split(',').map((a) => a.trim()).filter(Boolean)
      : [],
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Hotel created successfully',
      data: { hotel },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating hotel',
      error: error.message,
    });
  }
};

// @desc    Update hotel (Admin only)
// @route   PUT /api/hotels/:id
// @access  Private/Admin
export const updateHotel = async (req, res) => {
  try {
    const { id } = req.params;

    const updateData = { ...req.body };
    let oldImages = [];

if (req.body.oldImages) {
  try {
    oldImages = JSON.parse(req.body.oldImages);
  } catch {
    oldImages = [];
  }
}

const newImages = req.files?.map((file) => `/images/${file.filename}`) || [];

updateData.images = [...oldImages, ...newImages];

delete updateData.oldImages;
    if (updateData.amenities && typeof updateData.amenities === 'string') {
      updateData.amenities = updateData.amenities
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    }


    //  Update hotel in database
     const hotel = await Hotel.findByIdAndUpdate(id, updateData, {
       new: true,
       runValidators: true,
     });
     if (!hotel) {
       return res.status(404).json({
         success: false,
         message: 'Hotel not found',
       });
     }

     res.json({
  success: true,
  message: 'Hotel updated successfully',
  data: { hotel },
});
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating hotel',
      error: error.message,
    });
  }
};

// @desc    Delete hotel (Admin only)
// @route   DELETE /api/hotels/:id
// @access  Private/Admin
export const deleteHotel = async (req, res) => {
  try {
    const { id } = req.params;

    //  Delete hotel from database
     const hotel = await Hotel.findByIdAndDelete(id);
     if (!hotel) {
       return res.status(404).json({
         success: false,
         message: 'Hotel not found',
       });
     }

    //  Also delete associated rooms and bookings
     await Room.deleteMany({ hotel: id });
     await Booking.deleteMany({ hotel: id });

    res.json({
      success: true,
      message: 'Hotel deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting hotel',
      error: error.message,
    });
  }
};

// @desc    Get hotel availability calendar
// @route   GET /api/hotels/:id/availability
// @access  Public
export const getHotelAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    const { month, year } = req.query;

    //  Fetch bookings for the hotel and calculate availability
     const startDate = new Date(year, month - 1, 1);
     const endDate = new Date(year, month, 0);
     const bookings = await Booking.find({
       hotel: id,
       checkIn: { $lte: endDate },
       checkOut: { $gte: startDate },
     });

    // Build availability array
      const totalDays = endDate.getDate();
      const availability = Array.from({ length: totalDays }, (_, i) => {
      const date = new Date(year, month - 1, i + 1);

      const isBooked = bookings.some(
        (b) =>
          b.checkIn <= date &&
          b.checkOut >= date
      );

      return {
        date: i + 1,
        available: !isBooked,
        minPrice: 150 + Math.floor(Math.random() * 100), // or hotel.pricePerNight
      };
    });

    res.json({
      success: true,
      data: {
        availability: {
          hotelId: id,
          month: Number(month),
          year: Number(year),
          dates: availability,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching availability',
      error: error.message,
    });
  }
};

export const getPopularDestinations = async (req, res) => {
  try {
    const destinations = await Hotel.aggregate([
      {
        $match: {
          location: { $exists: true, $ne: '' },
        },
      },
      {
        $group: {
          _id: '$location',
          count: { $sum: 1 },
          image: { $first: { $arrayElemAt: ['$images', 0] } },
        },
      },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 8 },
      {
        $project: {
          _id: 0,
          name: '$_id',
          count: 1,
          image: 1,
        },
      },
    ]);

    res.json({
      success: true,
      data: { destinations },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching destinations',
      error: error.message,
    });
  }
};
