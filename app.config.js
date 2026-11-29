module.exports = ({ config }) => {
  if (process.env.PARENTPLUS_BUILD_VARIANT !== 'preview') return config;
  return {
    ...config,
    name: 'Coach Plus Preview',
    android: { ...config.android, package: 'com.parentplus.coach.preview' },
  };
};
