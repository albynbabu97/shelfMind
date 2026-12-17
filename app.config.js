// Only the dedicated EAS profile restricts device compatibility.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...config.plugins,
    [
      "expo-build-properties",
      {
        android: {
          buildArchs: process.env.SHELFMIND_ABI === "arm64"
            ? ["arm64-v8a"]
            : ["armeabi-v7a", "arm64-v8a", "x86", "x86_64"],
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          useLegacyPackaging: true,
          enableBundleCompression: true,
        },
      },
    ],
  ],
});
