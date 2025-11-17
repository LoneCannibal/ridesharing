import { databases, DATABASE_ID, COLLECTIONS, ID } from './appwrite';
import { Trip, CreateTripInput } from '@/types/trip';

export const tripsService = {
  // Create a new trip
  async createTrip(tripData: CreateTripInput, userId: string, userName: string, userEmail: string): Promise<Trip> {
    try {
      const trip = {
        creatorId: userId,
        creatorName: userName,
        creatorEmail: userEmail,
        startLocation: tripData.startLocation,
        destination: tripData.destination,
        departureDateTime: tripData.departureDateTime,
        maxPassengers: tripData.maxPassengers,
        currentPassengers: 1, // Creator is the first passenger
        costPerPerson: tripData.costPerPerson,
        totalCost: tripData.costPerPerson * tripData.maxPassengers,
        status: 'open' as const,
        participants: JSON.stringify([{
          userId,
          userName,
          userEmail,
          joinedAt: new Date().toISOString(),
          status: 'accepted',
        }]),
        description: tripData.description || '',
      };

      const response = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.TRIPS,
        ID.unique(),
        trip
      );

      return {
        ...response,
        participants: JSON.parse(response.participants as string),
      } as Trip;
    } catch (error) {
      console.error('Error creating trip:', error);
      throw error;
    }
  },

  // Get all available trips
  async getAllTrips(): Promise<Trip[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.TRIPS
      );

      return response.documents.map(doc => ({
        ...doc,
        participants: JSON.parse(doc.participants as string),
      })) as Trip[];
    } catch (error) {
      console.error('Error fetching trips:', error);
      throw error;
    }
  },

  // Get trips created by a user
  async getUserTrips(userId: string): Promise<Trip[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.TRIPS,
        [
          // Add query filters here when needed
        ]
      );

      const userTrips = response.documents.filter(
        doc => doc.creatorId === userId
      );

      return userTrips.map(doc => ({
        ...doc,
        participants: JSON.parse(doc.participants as string),
      })) as Trip[];
    } catch (error) {
      console.error('Error fetching user trips:', error);
      throw error;
    }
  },

  // Get a single trip by ID
  async getTripById(tripId: string): Promise<Trip> {
    try {
      const response = await databases.getDocument(
        DATABASE_ID,
        COLLECTIONS.TRIPS,
        tripId
      );

      return {
        ...response,
        participants: JSON.parse(response.participants as string),
      } as Trip;
    } catch (error) {
      console.error('Error fetching trip:', error);
      throw error;
    }
  },

  // Update trip
  async updateTrip(tripId: string, updates: Partial<Trip>): Promise<Trip> {
    try {
      const updateData = { ...updates };

      if (updates.participants) {
        updateData.participants = JSON.stringify(updates.participants) as any;
      }

      const response = await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.TRIPS,
        tripId,
        updateData
      );

      return {
        ...response,
        participants: JSON.parse(response.participants as string),
      } as Trip;
    } catch (error) {
      console.error('Error updating trip:', error);
      throw error;
    }
  },

  // Delete trip
  async deleteTrip(tripId: string): Promise<void> {
    try {
      await databases.deleteDocument(
        DATABASE_ID,
        COLLECTIONS.TRIPS,
        tripId
      );
    } catch (error) {
      console.error('Error deleting trip:', error);
      throw error;
    }
  },

  // Request to join a trip
  async requestToJoinTrip(tripId: string, userId: string, userName: string, userEmail: string): Promise<Trip> {
    try {
      // Get the current trip
      const trip = await this.getTripById(tripId);

      // Check if user already requested or joined
      const alreadyParticipant = trip.participants.some(p => p.userId === userId);
      if (alreadyParticipant) {
        throw new Error('You have already requested to join this trip');
      }

      // Check if trip is full
      if (trip.currentPassengers >= trip.maxPassengers) {
        throw new Error('This trip is already full');
      }

      // Add new participant with pending status
      const newParticipant = {
        userId,
        userName,
        userEmail,
        joinedAt: new Date().toISOString(),
        status: 'pending' as const,
      };

      const updatedParticipants = [...trip.participants, newParticipant];

      // Update the trip
      return await this.updateTrip(tripId, {
        participants: updatedParticipants,
      });
    } catch (error) {
      console.error('Error requesting to join trip:', error);
      throw error;
    }
  },

  // Accept a join request
  async acceptJoinRequest(tripId: string, userId: string): Promise<Trip> {
    try {
      const trip = await this.getTripById(tripId);

      // Find the participant
      const participantIndex = trip.participants.findIndex(p => p.userId === userId);
      if (participantIndex === -1) {
        throw new Error('Participant not found');
      }

      // Update participant status
      trip.participants[participantIndex].status = 'accepted';

      // Increment current passengers
      const newPassengerCount = trip.currentPassengers + 1;

      // Auto-close trip if now full
      const newStatus = newPassengerCount >= trip.maxPassengers ? 'in-progress' : trip.status;

      const updatedTrip = await this.updateTrip(tripId, {
        participants: trip.participants,
        currentPassengers: newPassengerCount,
        status: newStatus,
      });

      return updatedTrip;
    } catch (error) {
      console.error('Error accepting join request:', error);
      throw error;
    }
  },

  // Reject a join request
  async rejectJoinRequest(tripId: string, userId: string): Promise<Trip> {
    try {
      const trip = await this.getTripById(tripId);

      // Remove the participant
      const updatedParticipants = trip.participants.filter(p => p.userId !== userId);

      return await this.updateTrip(tripId, {
        participants: updatedParticipants,
      });
    } catch (error) {
      console.error('Error rejecting join request:', error);
      throw error;
    }
  },

  // Get trips user has joined or requested to join
  async getJoinedTrips(userId: string): Promise<Trip[]> {
    try {
      const allTrips = await this.getAllTrips();

      // Filter trips where user is a participant
      return allTrips.filter(trip =>
        trip.participants.some(p => p.userId === userId)
      );
    } catch (error) {
      console.error('Error fetching joined trips:', error);
      throw error;
    }
  },

  // Start a trip (change status to in-progress)
  async startTrip(tripId: string): Promise<Trip> {
    try {
      const trip = await this.getTripById(tripId);

      if (trip.status !== 'open') {
        throw new Error('Only open trips can be started');
      }

      return await this.updateTrip(tripId, {
        status: 'in-progress',
      });
    } catch (error) {
      console.error('Error starting trip:', error);
      throw error;
    }
  },

  // Complete a trip
  async completeTrip(tripId: string): Promise<Trip> {
    try {
      const trip = await this.getTripById(tripId);

      if (trip.status !== 'in-progress') {
        throw new Error('Only in-progress trips can be completed');
      }

      return await this.updateTrip(tripId, {
        status: 'completed',
      });
    } catch (error) {
      console.error('Error completing trip:', error);
      throw error;
    }
  },

  // Cancel a trip
  async cancelTrip(tripId: string): Promise<Trip> {
    try {
      const trip = await this.getTripById(tripId);

      if (trip.status === 'completed') {
        throw new Error('Completed trips cannot be cancelled');
      }

      return await this.updateTrip(tripId, {
        status: 'cancelled',
      });
    } catch (error) {
      console.error('Error cancelling trip:', error);
      throw error;
    }
  },

  // Reopen a cancelled trip
  async reopenTrip(tripId: string): Promise<Trip> {
    try {
      const trip = await this.getTripById(tripId);

      if (trip.status !== 'cancelled') {
        throw new Error('Only cancelled trips can be reopened');
      }

      return await this.updateTrip(tripId, {
        status: 'open',
      });
    } catch (error) {
      console.error('Error reopening trip:', error);
      throw error;
    }
  },
};
