import { databases, DATABASE_ID, COLLECTIONS, ID, Query } from './appwrite';
import { Rating, CreateRatingInput, UserRatingSummary } from '@/types/rating';

export const ratingsService = {
  // Create a new rating
  async createRating(
    raterId: string,
    raterName: string,
    ratingInput: CreateRatingInput
  ): Promise<Rating> {
    try {
      const rating = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.RATINGS,
        ID.unique(),
        {
          tripId: ratingInput.tripId,
          raterId,
          raterName,
          ratedUserId: ratingInput.ratedUserId,
          ratedUserName: ratingInput.ratedUserName,
          rating: ratingInput.rating,
          comment: ratingInput.comment || '',
          tripDate: ratingInput.tripDate,
        }
      );
      return rating as Rating;
    } catch (error) {
      console.error('Error creating rating:', error);
      throw error;
    }
  },

  // Get ratings for a specific user (received ratings)
  async getUserRatings(userId: string): Promise<UserRatingSummary> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.RATINGS,
        [Query.equal('ratedUserId', userId), Query.orderDesc('$createdAt')]
      );

      const ratings = response.documents as Rating[];

      if (ratings.length === 0) {
        return {
          userId,
          averageRating: 0,
          totalRatings: 0,
          ratings: [],
        };
      }

      const totalRating = ratings.reduce((sum, r) => sum + r.rating, 0);
      const averageRating = totalRating / ratings.length;

      return {
        userId,
        averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
        totalRatings: ratings.length,
        ratings,
      };
    } catch (error) {
      console.error('Error fetching user ratings:', error);
      throw error;
    }
  },

  // Check if user has already rated someone for a specific trip
  async hasUserRatedForTrip(
    raterId: string,
    tripId: string,
    ratedUserId: string
  ): Promise<boolean> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.RATINGS,
        [
          Query.equal('raterId', raterId),
          Query.equal('tripId', tripId),
          Query.equal('ratedUserId', ratedUserId),
        ]
      );
      return response.documents.length > 0;
    } catch (error) {
      console.error('Error checking existing rating:', error);
      return false;
    }
  },

  // Get all ratings given by a user
  async getRatingsGivenByUser(userId: string): Promise<Rating[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.RATINGS,
        [Query.equal('raterId', userId), Query.orderDesc('$createdAt')]
      );
      return response.documents as Rating[];
    } catch (error) {
      console.error('Error fetching ratings given by user:', error);
      throw error;
    }
  },

  // Get all ratings for a specific trip
  async getTripRatings(tripId: string): Promise<Rating[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.RATINGS,
        [Query.equal('tripId', tripId), Query.orderDesc('$createdAt')]
      );
      return response.documents as Rating[];
    } catch (error) {
      console.error('Error fetching trip ratings:', error);
      throw error;
    }
  },

  // Get users that can be rated for a completed trip
  async getRateableUsersForTrip(tripId: string, currentUserId: string): Promise<{
    userId: string;
    userName: string;
    userEmail: string;
    alreadyRated: boolean;
  }[]> {
    try {
      // This will be called with trip data from the trips service
      // Returns list of participants excluding the current user
      return [];
    } catch (error) {
      console.error('Error fetching rateable users:', error);
      throw error;
    }
  },
};
