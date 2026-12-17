module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...config.plugins,
    [
      "expo-build-properties",
      {
        android: {
          buildArchs: ["arm64-v8a"],
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          useLegacyPackaging: true,
          enableBundleCompression: true,
        },
      },
    ],
  ],
});
