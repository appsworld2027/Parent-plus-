// The test app uses the packages of the root and the shared code of the Voice lab; it does not see the live app (src/).
const { join } = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const root = join(__dirname, '..'), config = getDefaultConfig(__dirname);
config.watchFolders = ['node_modules', 'supabase/functions', 'admin/voice-lab', 'config'].map(f => join(root, f));
// App.tsx joins its parts with require() inside try: a part another track still builds may be missing.
config.transformer.allowOptionalDependencies = true;
module.exports = config;
