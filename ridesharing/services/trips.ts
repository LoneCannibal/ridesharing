// Shared Trip type and demo data + search functions
import { Query, Databases } from 'appwrite';
import { client } from './appwrite';

export interface Trip {
  id: string;
  datetime: string; // ISO string
  from: string;
  to: string;
  membersJoined: number;
  membersMax: number;
}

export function formatTripDate(dtISO: string) {
  const d = new Date(dtISO);
  const date = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return { date, time };
}

// Demo dataset (can be replaced by API data later)
export const demoTrips: Trip[] = [
  {
    id: 't1',
    datetime: new Date(Date.now() + 1000 * 60 * 90).toISOString(),
    from: 'Downtown',
    to: 'Airport',
    membersJoined: 1,
    membersMax: 3,
  },
  {
    id: 't2',
    datetime: new Date(Date.now() + 1000 * 60 * 60 * 5).toISOString(),
    from: 'City Center',
    to: 'University',
    membersJoined: 2,
    membersMax: 4,
  },
  {
    id: 't3',
    datetime: new Date(Date.now() + 1000 * 60 * 60 * 18).toISOString(),
    from: 'Mall',
    to: 'Stadium',
    membersJoined: 4,
    membersMax: 4,
  },
  {
    id: 't4',
    datetime: new Date(Date.now() + 1000 * 60 * 60 * 30).toISOString(),
    from: 'Old Town',
    to: 'Harbor',
    membersJoined: 3,
    membersMax: 5,
  },
  {
    id: 't5',
    datetime: new Date(Date.now() + 1000 * 60 * 45).toISOString(),
    from: 'Harbor',
    to: 'Downtown',
    membersJoined: 2,
    membersMax: 2,
  },
];

// Local in-memory search (case-insensitive, partial match)
export async function searchTripsLocal(from: string, to: string): Promise<Trip[]> {
  const f = (from || '').trim().toLowerCase();
  const t = (to || '').trim().toLowerCase();
  const filtered = demoTrips.filter((trip) => {
    const fromOk = f ? trip.from.toLowerCase().includes(f) : true;
    const toOk = t ? trip.to.toLowerCase().includes(t) : true;
    return fromOk && toOk;
  });
  // Sort by soonest first
  return filtered.sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
}

// Placeholder for future Appwrite-backed search
// Configure your DB and collection IDs and adjust field names to match your schema.
const databases = new Databases(client);
export async function searchTripsAppwrite(params: { from?: string; to?: string; databaseId: string; collectionId: string; }): Promise<Trip[]> {
  const { from, to, databaseId, collectionId } = params;
  // NOTE: Appwrite currently supports exact/startsWith via queries depending on indexing.
  // For partial, you may need to denormalize or use startsWith; here we try simple equal filters when provided.
  const queries: string[] = [];
  if (from && from.trim()) {
    // Replace 'from' with your field name; may use Query.search if available for your version
    queries.push(Query.search('from', from.trim()));
  }
  if (to && to.trim()) {
    queries.push(Query.search('to', to.trim()));
  }
  const res = await databases.listDocuments(databaseId, collectionId, queries);
  return res.documents.map((doc: any) => ({
    id: doc.$id,
    datetime: doc.datetime,
    from: doc.from,
    to: doc.to,
    membersJoined: doc.membersJoined,
    membersMax: doc.membersMax,
  }));
}
