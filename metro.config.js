// Expo's own settings, and one thing left out of the web app: Supabase's live channel, 66 KB before the sign-in that nothing uses (PR #965). A phone app keeps it. Held by tests/no-live-channel.test.ts.
const { join } = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname), before = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => platform === 'web' && name === '@supabase/realtime-js'
  ? { type: 'sourceFile', filePath: join(__dirname, 'src/auth/noLiveChannel.ts') } : (before ?? context.resolveRequest)(context, name, platform);
module.exports = config;
