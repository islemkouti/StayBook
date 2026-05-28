import gemini from '../config/gemini.js';
import Hotel from '../models/Hotel.model.js';
import Room from '../models/Room.model.js';
import Review from '../models/Review.model.js';

const MODEL = 'gemini-2.5-flash';

const directHelpReplies = {
  booking_help:
    'Pour réserver, cherche un hôtel, ouvre sa page, choisis une chambre puis clique sur "Book Now".',
  cancellation_help:
    'Pour annuler une réservation, va dans Dashboard > My Bookings, ouvre la réservation puis clique sur Cancel si elle est encore annulable.',
  modification_help:
    'Pour modifier une réservation, va dans Dashboard > My Bookings, choisis la réservation puis clique sur Modify/Edit.',
  payment_help:
    'Le paiement se fait pendant la réservation. Tu peux payer par carte si le paiement en ligne est activé.',
  add_review_help:
    'Pour ajouter un avis, tu dois avoir une réservation terminée. Ensuite va dans Dashboard > My Reviews ou dans la page de l’hôtel.',
  update_review_help:
    'Pour modifier ton avis, va dans Dashboard > My Reviews, choisis l’avis puis clique sur Edit.',
  delete_review_help:
    'Pour supprimer ton avis, va dans Dashboard > My Reviews, choisis l’avis puis clique sur Delete/Supprimer.',
  profile_help:
    'Pour modifier ton profil, va dans Dashboard > Profile.',
  favorites_help:
    'Pour gérer tes favoris, clique sur l’icône cœur d’un hôtel ou va dans Dashboard > Favorites.',
};

const helpIntents = Object.keys(directHelpReplies);

const safeJsonParse = (text) => {
  try {
    const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
};

const normalizeRegex = (value = '') =>
  value.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const detectIntentWithoutGemini = (message = '') => {
  const txt = message.toLowerCase();

  if (['bonjour', 'salut', 'hello', 'hi'].some((w) => txt.includes(w))) {
    return { intent: 'greeting', language: txt.includes('hello') || txt.includes('hi') ? 'en' : 'fr' };
  }

  if (['supprimer mon avis', 'delete my review', 'supprimer avis', 'delete review'].some((w) => txt.includes(w))) {
    return { intent: 'delete_review_help', language: 'fr' };
  }

  if (['modifier mon avis', 'edit review', 'update review', 'modifier avis'].some((w) => txt.includes(w))) {
    return { intent: 'update_review_help', language: 'fr' };
  }

  if (['ajouter un avis', 'add review', 'write review', 'donner avis'].some((w) => txt.includes(w))) {
    return { intent: 'add_review_help', language: 'fr' };
  }

  if (['annuler', 'cancel', 'cancellation'].some((w) => txt.includes(w))) {
    return { intent: 'cancellation_help', language: 'fr' };
  }

  if (['modifier réservation', 'modifier ma réservation', 'change booking', 'modify booking'].some((w) => txt.includes(w))) {
    return { intent: 'modification_help', language: 'fr' };
  }

  if (['paiement', 'payer', 'payment', 'pay', 'carte'].some((w) => txt.includes(w))) {
    return { intent: 'payment_help', language: 'fr' };
  }

  if (['réserver', 'reservation', 'réservation', 'book now', 'booking'].some((w) => txt.includes(w))) {
    return { intent: 'booking_help', language: 'fr' };
  }

  if (['profil', 'profile', 'avatar', 'password', 'mot de passe'].some((w) => txt.includes(w))) {
    return { intent: 'profile_help', language: 'fr' };
  }

  if (['favoris', 'favorite', 'favorites'].some((w) => txt.includes(w))) {
    return { intent: 'favorites_help', language: 'fr' };
  }

  return null;
};

const formatHistory = (history = []) =>
  history
    .slice(-8)
    .map((msg) => `${msg.role === 'assistant' ? 'Assistant' : 'User'}: ${msg.content}`)
    .join('\n');

const extractAssistantIntent = async (message, history = []) => {
  const direct = detectIntentWithoutGemini(message);
  if (direct) {
    return {
      ...direct,
      location: '',
      hotelName: '',
      checkIn: '',
      checkOut: '',
      guests: null,
      rooms: null,
      minPrice: null,
      maxPrice: null,
      amenities: [],
    };
  }

  const prompt = `
Return ONLY valid JSON. No markdown.

You are an intent extractor for StayEase, a MERN hotel booking chatbot.

Possible intents:
- search_hotels
- compare_hotels
- recommend_hotel
- recommend_room
- hotel_reviews
- booking_help
- cancellation_help
- modification_help
- payment_help
- add_review_help
- update_review_help
- delete_review_help
- profile_help
- favorites_help
- greeting
- fallback

Return:
{
  "intent": "",
  "language": "fr",
  "location": "",
  "hotelName": "",
  "checkIn": "",
  "checkOut": "",
  "guests": null,
  "rooms": null,
  "minPrice": null,
  "maxPrice": null,
  "amenities": []
}

Rules:
- If user asks hotel names in a city, intent = search_hotels.
- If user asks to compare hotels, intent = compare_hotels.
- If user asks best hotel or recommendation, intent = recommend_hotel.
- If user asks best room, intent = recommend_room.
- If user asks reviews/avis/comments/opinions/ratings about a hotel, intent = hotel_reviews.
- Extract hotelName if a specific hotel is mentioned.
- Extract location if a city/destination is mentioned.
- Dates must be YYYY-MM-DD when possible.
- If year is missing, use 2026.

Conversation history:
${formatHistory(history)}

User message:
${message}
`;

  const result = await gemini.models.generateContent({
    model: MODEL,
    contents: prompt,
  });

  return safeJsonParse(result.text);
};

const buildHotelFilter = (data) => {
  const filter = { status: 'active' };

  if (data.location) {
    filter.location = { $regex: normalizeRegex(data.location), $options: 'i' };
  }

  if (data.minPrice || data.maxPrice) {
    filter.pricePerNight = {};
    if (data.minPrice) filter.pricePerNight.$gte = Number(data.minPrice);
    if (data.maxPrice) filter.pricePerNight.$lte = Number(data.maxPrice);
  }

  if (data.amenities?.length) {
    filter.amenities = {
      $all: data.amenities.map((item) => new RegExp(normalizeRegex(item), 'i')),
    };
  }

  return filter;
};

const findHotelByNameOrLocation = async ({ hotelName, location }) => {
  const conditions = [];

  if (hotelName) {
    conditions.push({ name: { $regex: normalizeRegex(hotelName), $options: 'i' } });
  }

  if (location) {
    conditions.push({ location: { $regex: normalizeRegex(location), $options: 'i' } });
  }

  if (!conditions.length) return null;

  return Hotel.findOne({
    status: 'active',
    $or: conditions,
  }).lean();
};

const formatHotelsText = (hotels = []) =>
  hotels
    .map(
      (hotel, index) =>
        `${index + 1}. ${hotel.name}
📍 ${hotel.location}
💰 ${hotel.pricePerNight}$ / nuit
⭐ ${hotel.rating || 0}/5
📝 ${hotel.totalReviews || 0} avis
🏷️ ${(hotel.amenities || []).slice(0, 5).join(', ') || 'N/A'}`
    )
    .join('\n\n');

const formatRoomsText = (rooms = []) =>
  rooms
    .map(
      (room, index) =>
        `${index + 1}. ${room.name}
Type: ${room.type}
Capacité: ${room.capacity}
Prix: ${room.price}$ / nuit
Lits: ${room.beds}
Équipements: ${(room.amenities || []).slice(0, 5).join(', ') || 'N/A'}`
    )
    .join('\n\n');

const formatReviewsText = (reviews = []) =>
  reviews
    .map(
      (review, index) =>
        `${index + 1}. ⭐ ${review.rating}/5
${review.title ? `Titre: ${review.title}\n` : ''}${review.comment || ''}`
    )
    .join('\n\n');

export const chatWithAssistant = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message is required',
      });
    }

    const extracted = await extractAssistantIntent(message, history);

    if (!extracted) {
      return res.status(200).json({
        success: true,
        data: {
          reply:
            "Désolé, je n'ai pas bien compris. Je peux t'aider à chercher un hôtel, comparer, réserver, annuler, modifier une réservation ou gérer les avis.",
          actions: [
            { label: 'Chercher un hôtel', path: '/search' },
            { label: 'Mes réservations', path: '/dashboard/bookings' },
          ],
        },
      });
    }

    const lang = extracted.language === 'en' ? 'en' : 'fr';

    if (extracted.intent === 'greeting') {
      return res.status(200).json({
        success: true,
        data: {
          reply:
            lang === 'fr'
              ? "Bonjour 👋 Je suis l'assistant StayEase. Je peux t'aider à chercher un hôtel, comparer, consulter les avis, réserver, annuler, modifier une réservation et gérer tes avis."
              : 'Hello 👋 I can help you search hotels, compare hotels, check reviews, book, cancel, modify bookings and manage reviews.',
          actions: [
            { label: lang === 'fr' ? 'Chercher un hôtel' : 'Search hotels', path: '/search' },
            { label: lang === 'fr' ? 'Mes réservations' : 'My bookings', path: '/dashboard/bookings' },
          ],
        },
      });
    }

    if (helpIntents.includes(extracted.intent)) {
      const actions = [];

      if (['booking_help', 'payment_help'].includes(extracted.intent)) {
        actions.push({ label: 'Chercher un hôtel', path: '/search' });
      }

      if (['cancellation_help', 'modification_help'].includes(extracted.intent)) {
        actions.push({ label: 'Mes réservations', path: '/dashboard/bookings' });
      }

      if (['add_review_help', 'update_review_help', 'delete_review_help'].includes(extracted.intent)) {
        actions.push({ label: 'Mes avis', path: '/dashboard/reviews' });
      }

      if (extracted.intent === 'profile_help') {
        actions.push({ label: 'Mon profil', path: '/dashboard/profile' });
      }

      if (extracted.intent === 'favorites_help') {
        actions.push({ label: 'Mes favoris', path: '/dashboard/favorites' });
      }

      return res.status(200).json({
        success: true,
        data: {
          reply: directHelpReplies[extracted.intent],
          actions,
        },
      });
    }

    if (extracted.intent === 'hotel_reviews') {
      const hotel = await findHotelByNameOrLocation({
        hotelName: extracted.hotelName,
        location: extracted.location,
      });

      if (!hotel) {
        return res.status(200).json({
          success: true,
          data: {
            reply:
              "Je n'ai pas trouvé cet hôtel dans la base de données. Essaie d'écrire le nom exact de l'hôtel.",
            actions: [{ label: 'Chercher un hôtel', path: '/search' }],
          },
        });
      }

      const reviews = await Review.find({
        hotel: hotel._id,
        status: 'approved',
      })
        .sort({ createdAt: -1 })
        .limit(8)
        .lean();

      if (!reviews.length) {
        return res.status(200).json({
          success: true,
          data: {
            reply: `${hotel.name} a une note de ${hotel.rating || 0}/5, mais aucun avis détaillé approuvé n'est disponible pour le moment.`,
            actions: [{ label: hotel.name, path: `/hotels/${hotel._id}` }],
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          reply: `Voici les avis disponibles sur ${hotel.name} :\n\n${formatReviewsText(reviews)}`,
          actions: [{ label: hotel.name, path: `/hotels/${hotel._id}` }],
        },
      });
    }

    if (
      ['search_hotels', 'compare_hotels', 'recommend_hotel', 'recommend_room'].includes(
        extracted.intent
      )
    ) {
      if (!extracted.location && !extracted.hotelName) {
        return res.status(200).json({
          success: true,
          data: {
            reply: 'Pour quelle ville, destination ou hôtel veux-tu chercher ?',
            actions: [{ label: 'Ouvrir la recherche', path: '/search' }],
          },
        });
      }

      let hotels = [];

      if (extracted.hotelName) {
        const hotel = await findHotelByNameOrLocation({
          hotelName: extracted.hotelName,
          location: extracted.location,
        });

        hotels = hotel ? [hotel] : [];
      }

      if (!hotels.length) {
        const filter = buildHotelFilter(extracted);

        hotels = await Hotel.find(filter)
          .sort({ rating: -1, totalReviews: -1, pricePerNight: 1 })
          .limit(6)
          .lean();
      }

      if (!hotels.length) {
        return res.status(200).json({
          success: true,
          data: {
            reply:
              'Je n’ai trouvé aucun hôtel correspondant à ces critères. Vérifie que la ville existe dans MongoDB ou essaie avec une autre destination.',
            actions: [{ label: 'Ouvrir la recherche', path: '/search' }],
          },
        });
      }

      if (extracted.intent === 'recommend_room') {
        const selectedHotel = hotels[0];

        const roomFilter = {
          hotel: selectedHotel._id,
          status: 'available',
          available: true,
        };

        if (extracted.guests) {
          roomFilter.capacity = { $gte: Number(extracted.guests) };
        }

        const rooms = await Room.find(roomFilter)
          .sort({ price: 1, capacity: 1 })
          .limit(6)
          .lean();

        if (!rooms.length) {
          return res.status(200).json({
            success: true,
            data: {
              reply: `J'ai trouvé ${selectedHotel.name}, mais aucune chambre disponible ne correspond aux critères.`,
              actions: [{ label: selectedHotel.name, path: `/hotels/${selectedHotel._id}` }],
            },
          });
        }

        return res.status(200).json({
          success: true,
          data: {
            reply: `Voici les chambres recommandées pour ${selectedHotel.name} :\n\n${formatRoomsText(
              rooms
            )}`,
            actions: [
              { label: selectedHotel.name, path: `/hotels/${selectedHotel._id}` },
              { label: 'Mes réservations', path: '/dashboard/bookings' },
            ],
          },
        });
      }

      let title = 'Voici les hôtels trouvés :';

      if (extracted.intent === 'compare_hotels') {
        title = 'Voici une comparaison des hôtels trouvés :';
      }

      if (extracted.intent === 'recommend_hotel') {
        title = 'Voici les hôtels recommandés selon tes critères :';
      }

      return res.status(200).json({
        success: true,
        data: {
          reply: `${title}\n\n${formatHotelsText(hotels)}`,
          actions: [
            ...hotels.slice(0, 3).map((hotel) => ({
              label: hotel.name,
              path: `/hotels/${hotel._id}`,
            })),
            {
              label: 'Voir tous les résultats',
              path: `/search?location=${encodeURIComponent(extracted.location || '')}`,
            },
          ],
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        reply:
          "Je peux t'aider à chercher un hôtel, comparer les hôtels, recommander une chambre, consulter les avis, réserver, annuler/modifier une réservation et gérer tes avis.",
        actions: [
          { label: 'Chercher un hôtel', path: '/search' },
          { label: 'Mes réservations', path: '/dashboard/bookings' },
        ],
      },
    });
  } catch (error) {
    console.error('GEMINI CHATBOT ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Chatbot error',
      error: error.message,
    });
  }
};