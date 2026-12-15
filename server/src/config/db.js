import dns from 'dns';
import mongoose from 'mongoose';

const READY_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const PLACEHOLDER_TOKENS = ['<db_username>', '<db_password>', '<cluster-url>'];
const FALLBACK_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];

/**
 * Checks whether MONGO_URI is set and does not contain setup placeholders.
 */
export const isAtlasConfigured = () => {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) return false;
  return !PLACEHOLDER_TOKENS.some((token) => uri.includes(token));
};

const isLocalMongoUri = (uri) =>
  /^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(uri.trim());

const isSrvDnsError = (error) =>
  /querySrv\s+(ECONNREFUSED|ETIMEOUT|ENOTFOUND)/i.test(error?.message || '');

/**
 * Returns a safe, credential-free database status summary for /api/health.
 */
export const getDatabaseStatus = () => {
  if (!isAtlasConfigured()) {
    return {
      provider: 'MongoDB Atlas',
      configured: false,
      state: 'not_configured',
    };
  }

  return {
    provider: 'MongoDB Atlas',
    configured: true,
    state: READY_STATE_MAP[mongoose.connection.readyState] || 'unknown',
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
};

/**
 * Connects Express to MongoDB Atlas (local MongoDB URIs are rejected).
 */
export const connectDB = async () => {
  const uri = process.env.MONGO_URI?.trim();

  if (!isAtlasConfigured()) {
    const message =
      '[MongoDB Atlas] MONGO_URI is not configured yet. Replace the placeholder in server/.env with your Atlas connection string.';
    if (process.env.NODE_ENV === 'production') {
      console.error(message);
      process.exit(1);
    }
    console.warn(message);
    return null;
  }

  if (isLocalMongoUri(uri)) {
    console.error(
      '[MongoDB Atlas] Local MongoDB URIs (localhost / 127.0.0.1) are disallowed. Use a MongoDB Atlas mongodb+srv:// connection string.'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[MongoDB Atlas] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    // Some Windows/ISP DNS resolvers refuse SRV lookups; retry with public DNS.
    if (uri.startsWith('mongodb+srv://') && isSrvDnsError(error)) {
      console.warn(
        '[MongoDB Atlas] System DNS refused SRV lookup; retrying with public DNS (8.8.8.8, 1.1.1.1)...'
      );
      try {
        dns.setServers(FALLBACK_DNS_SERVERS);
        const conn = await mongoose.connect(uri);
        console.log(
          `[MongoDB Atlas] Connected: ${conn.connection.host}/${conn.connection.name}`
        );
        return conn;
      } catch (retryError) {
        console.error(`[MongoDB Atlas] Connection error: ${retryError.message}`);
        process.exit(1);
      }
    }

    console.error(`[MongoDB Atlas] Connection error: ${error.message}`);
    process.exit(1);
  }
};
