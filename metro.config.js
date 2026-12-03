const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Some libraries (e.g. react-native-svg's web build) ship a broken "exports" map that
// crashes Metro's newer package-exports resolution on web. Falling back to main/module
// fields avoids it without affecting native (Android/iOS) resolution.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
