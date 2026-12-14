const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.resolver.blockList = [
  /[\\/]node_modules[\\/]\.expo-[^\\/]+[\\/]/,
  /[\\/]backend[\\/](?:\.venv|\.pytest_cache)(?:[\\/]|$)/,
];

module.exports = config;
