import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Edit2,
  Trash2,
  MessageCircle,
  AlertCircle,
  Check,
} from 'lucide-react';
import api from '../../services/api';

const statusColors = {
  approved: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  flagged: 'bg-red-100 text-red-700',
  rejected: 'bg-slate-100 text-slate-600',
};

export default function UserReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingReview, setEditingReview] = useState(null);
  const [deleteModalId, setDeleteModalId] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const response = await api.get('/reviews/my-reviews');
      setReviews(response.data.data.reviews || []);
    } catch (err) {
      setReviews([]);
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load reviews',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await api.delete(`/reviews/${reviewId}`);
      setReviews((prev) => prev.filter((review) => review._id !== reviewId));
      setDeleteModalId(null);
      setMessage({ type: 'success', text: 'Review deleted successfully!' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete review',
      });
      setDeleteModalId(null);
    }
  };

  const handleUpdate = async (reviewId, data) => {
    try {
      const response = await api.put(`/reviews/${reviewId}`, data);
      const updatedReview = response.data.data.review;

      setReviews((prev) =>
        prev.map((review) => (review._id === reviewId ? updatedReview : review))
      );

      setEditingReview(null);
      setMessage({
        type: 'success',
        text: 'Review updated successfully! Your review is now visible again.',
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update review',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">My Reviews</h1>
        <p className="text-slate-500">
          {reviews.length} review{reviews.length !== 1 ? 's' : ''}
        </p>
      </div>

      {message.text && (
        <div
          className={`mb-6 p-4 rounded-lg flex items-start gap-3 ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.type === 'success' ? (
            <Check className="h-5 w-5 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          )}
          {message.text}
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <MessageCircle className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No reviews yet</h3>
          <p className="text-slate-500 mb-4">Share your experience after your completed stays.</p>
          <Link
            to="/dashboard/bookings"
            className="inline-flex px-6 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors"
          >
            View Bookings
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              {editingReview === review._id ? (
                <EditReviewForm
                  review={review}
                  onSave={(data) => handleUpdate(review._id, data)}
                  onCancel={() => setEditingReview(null)}
                />
              ) : (
                <div className="flex flex-col md:flex-row">
                  <Link to={`/hotels/${review.hotel?._id}`} className="md:w-40 h-32 md:h-auto">
                    <img
                      src={
                        review.hotel?.images?.[0]
                          ? review.hotel.images[0].startsWith('http')
                            ? review.hotel.images[0]
                            : `http://localhost:5000${review.hotel.images[0]}`
                          : 'https://via.placeholder.com/200x150?text=Hotel'
                      }
                      alt={review.hotel?.name || 'Hotel'}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 p-5">
                    <div className="flex items-start justify-between mb-2 gap-4 flex-wrap">
                      <div>
                        <Link
                          to={`/hotels/${review.hotel?._id}`}
                          className="font-semibold text-slate-900 hover:text-teal-600 transition-colors"
                        >
                          {review.hotel?.name || 'Hotel'}
                        </Link>

                        <p className="text-sm text-slate-500">
                          Reviewed on{' '}
                          {new Date(review.createdAt).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${
                            statusColors[review.status]
                          }`}
                        >
                          {review.status}
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= review.rating
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {review.status === 'flagged' && (
                      <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                        Your review has been flagged by the administrator and is currently hidden
                        from the public view. You can edit it and submit it again.
                      </div>
                    )}

                    {review.status === 'rejected' && (
                      <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        Your review has been rejected by the administrator and is hidden from the
                        public view. You can edit it and submit a corrected version.
                      </div>
                    )}

                    {review.title && (
                      <h3 className="font-medium text-slate-900 mb-2">{review.title}</h3>
                    )}

                    <p className="text-slate-600 mb-4">{review.comment}</p>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-200 flex-wrap gap-3">
                      <span className="text-sm text-slate-500">
                        {(review.helpfulBy?.length || 0)} people found this helpful
                      </span>

                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingReview(review._id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors text-sm"
                        >
                          <Edit2 className="h-4 w-4" />
                          Edit
                        </button>

                        <button
                          onClick={() => setDeleteModalId(review._id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {deleteModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete Review</h3>
            <p className="text-slate-600 mb-6">
              Are you sure you want to delete this review? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteModalId(null)}
                className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>

              <button
                onClick={() => handleDelete(deleteModalId)}
                className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors"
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

function EditReviewForm({ review, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    rating: review.rating || 1,
    title: review.title || '',
    comment: review.comment || '',
  });

  return (
    <div className="p-5">
      <h3 className="font-semibold text-slate-900 mb-4">
        Edit Review for {review.hotel?.name || 'Hotel'}
      </h3>

      <div className="mb-4">
        <label className="block text-sm font-medium text-slate-700 mb-2">Rating</label>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setFormData((prev) => ({ ...prev, rating: star }))}
            >
              <Star
                className={`h-8 w-8 ${
                  star <= formData.rating
                    ? 'text-amber-500 fill-amber-500'
                    : 'text-slate-300 hover:text-amber-300'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
          className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
        />
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-slate-700 mb-1">Review</label>
        <textarea
          value={formData.comment}
          onChange={(e) => setFormData((prev) => ({ ...prev, comment: e.target.value }))}
          rows={4}
          className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 resize-none"
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
        >
          Cancel
        </button>

        <button
          onClick={() => onSave(formData)}
          className="px-6 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}