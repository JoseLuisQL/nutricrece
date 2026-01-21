// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add 'mjs' to source extensions to resolve known Expo issues
config.resolver.sourceExts.push('mjs');

// Fix for web bundling - prevents import.meta errors from native modules
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
