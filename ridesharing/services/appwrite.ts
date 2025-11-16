import { Client, Account } from "appwrite";

const client = new Client();

client
    .setEndpoint("https://cloud.appwrite.io/v1") // or your Appwrite endpoint
    .setProject("69023c140029f483ae65");

export const account = new Account(client);
export { client };
