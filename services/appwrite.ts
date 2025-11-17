import { Client, Account, Databases, ID, Query } from "appwrite";

const client = new Client();

client
    .setEndpoint("https://sgp.cloud.appwrite.io/v1") // Singapore region endpoint
    .setProject("691a4737001ed39932e6"); // Your Project ID

export const account = new Account(client);
export const databases = new Databases(client);

// Database and Collection IDs
// IMPORTANT: Replace DATABASE_ID with the actual Database ID from your Appwrite Console
// After creating the database in Appwrite, copy its ID and paste it below

export const DATABASE_ID = "691a4f4f000bb0a224b1"; // Your actual Database ID

export const COLLECTIONS = {
  TRIPS: "trips",           // Collection ID for trips
  USERS: "users",           // Collection ID for users
  COMPLAINTS: "complaints", // Collection ID for complaints
  RATINGS: "ratings",       // Collection ID for ratings
  MESSAGES: "messages",     // Collection ID for messages
};

export { client, ID, Query };
