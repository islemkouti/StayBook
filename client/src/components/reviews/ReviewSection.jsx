import { useEffect, useMemo, useState } from 'react';
import { Star, ThumbsUp, MessageCircle } from 'lucide-react';
import useAuthStore from '../../stores/authStore';
import api from '../../services/api';
import { getImageUrl } from '../../utils/image';
export default function ReviewSection({ reviews = [], hotelId, onReviewAdded }) {
  const { isAuthenticated, user } = useAuthStore();

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [permissionLoading, setPermissionLoading] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [permissionMessage, setPermissionMessage] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    rating: 5,
    title: '',
    comment: '',
  });

  useEffect(() => {
    if (!isAuthenticated || !hotelId) {
      setCanReview(false);
      setPermissionMessage('');
      return;
    }

    checkCanReview();
  }, [isAuthenticated, hotelId, user?.role]);

  const checkCanReview = async () => {
    try {
      setPermissionLoading(true);
      const response = await api.get(`/reviews/can-review/${hotelId}`);
      setCanReview(response.data.data?.canReview || false);
      setPermissionMessage(response.data.data?.message || '');
    } catch (err) {
      setCanReview(false);
      setPermissionMessage(err.response?.data?.message || 'Unable to verify review access');
    } finally {
      setPermissionLoading(false);
    }
  };

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, review) => sum + review.rating, 0) /
          reviews.length
        ).toFixed(1)
      : null;

  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => ({
  rating,
  count: reviews.filter((r) => Math.round(r.rating) === rating).length,
  percentage:
    reviews.length > 0
      ? (reviews.filter((r) => Math.round(r.rating) === rating).length / reviews.length) * 100
      : 0,
}));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await api.post('/reviews', {
        hotelId,
        rating: formData.rating,
        title: formData.title,
        comment: formData.comment,
      });

      setFormData({ rating: 5, title: '', comment: '' });
      setShowForm(false);
      setMessage({ type: 'success', text: 'Review submitted successfully' });
      await checkCanReview();
      onReviewAdded?.();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to submit review',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleHelpful = async (reviewId) => {
    try {
      await api.post(`/reviews/${reviewId}/helpful`);
      onReviewAdded?.();
    } catch (err) {
      console.error('Failed to mark helpful:', err);
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h2 className="text-xl font-semibold text-slate-900">Guest Reviews</h2>

        {isAuthenticated && !isAdmin && canReview && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors font-medium"
          >
            Write a review
          </button>
        )}
      </div>

      {message.text && (
        <div
          className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
            message.type === 'success'
              ? 'border-green-200 bg-green-50 text-green-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {message.text}
        </div>
      )}

      {isAuthenticated && !permissionLoading && !canReview && permissionMessage && !isAdmin && (
        <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {permissionMessage}
        </div>
      )}

      {isAuthenticated && isAdmin && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Administrators cannot add reviews.
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="text-center md:text-left md:pr-8 md:border-r border-slate-200">
            <div className="text-5xl font-bold text-slate-900 mb-2">
              {averageRating || 'New'}
            </div>

            <div className="flex items-center justify-center md:justify-start gap-1 mb-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-5 w-5 ${
                    star <= Math.round(parseFloat(averageRating || 0))
                      ? 'text-amber-500 fill-amber-500'
                      : 'text-slate-300'
                  }`}
                />
              ))}
            </div>

            <p className="text-slate-500">{reviews.length} reviews</p>
          </div>

          <div className="flex-1 space-y-2">
            {ratingDistribution.map(({ rating, count, percentage }) => (
              <div key={rating} className="flex items-center gap-3">
                <span className="w-8 text-sm text-slate-600">{rating}</span>
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-8 text-sm text-slate-500">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
          <h3 className="font-semibold text-slate-900 mb-4">Share your experience</h3>

          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-2">Your rating</label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, rating: star }))}
                  className="p-1"
                >
                  <Star
                    className={`h-8 w-8 transition-colors ${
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
              placeholder="Summarize your experience"
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1">Your review</label>
            <textarea
              value={formData.comment}
              onChange={(e) => setFormData((prev) => ({ ...prev, comment: e.target.value }))}
              placeholder="Tell us about your stay..."
              rows={4}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 resize-none"
              required
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {reviews.length > 0 ? (
          reviews.map((review) => (
            <div key={review._id} className="bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-teal-100">
  {review.user?.avatar ? (
    <img
      src={getImageUrl(review.user.avatar)}
      alt={review.user.name}
      className="w-full h-full object-cover"
    />
  ) : (
    <div className="w-full h-full flex items-center justify-center">
      <span className="text-teal-700 font-semibold">
        {review.user?.name?.[0] || 'U'}
      </span>
    </div>
  )}
</div>
                  <div>
                    <p className="font-medium text-slate-900">{review.user?.name || 'User'}</p>
                    <p className="text-sm text-slate-500">
                      {new Date(review.createdAt).toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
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

              {review.title && (
                <h3 className="font-medium text-slate-900 mb-2">{review.title}</h3>
              )}

              <p className="text-slate-600 mb-4">{review.comment}</p>

              <div className="flex items-center gap-4 text-sm">
                <button
                  onClick={() => handleHelpful(review._id)}
                  className="flex items-center gap-1.5 text-slate-500 hover:text-teal-600 transition-colors"
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span>Helpful ({review.helpfulBy?.length || 0})</span>
                </button>

                <button className="flex items-center gap-1.5 text-slate-500 cursor-default">
                  <MessageCircle className="h-4 w-4" />
                  <span>Reply</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-500">
            No reviews found
          </div>
        )}
      </div>
    </div>
  );
}